#!/usr/bin/env python3
"""Offline, resumable Georgian question-bank translation through Gemini REST."""
from __future__ import annotations

import argparse
import hashlib
import http.client
import json
import os
import random
import re
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/questions.json"
PROMPT_VERSION = "literal-gloss-v2"
GEORGIAN = re.compile(r"[\u10A0-\u10FF]")
NUMBER = re.compile(r"\d+(?:[.,:/-]\d+)*|(?<![A-Za-z])[IVXLCDM]{2,}(?![A-Za-z])")
LANGUAGES = {
    "en": {"name": "English", "dir": "ltr", "prompt_version": "literal-gloss-v2"},
    "fa": {"name": "Persian (Farsi)", "dir": "rtl", "prompt_version": "literal-gloss-fa-v3"},
}
SCHEMA = {
    "type": "ARRAY",
    "items": {
        "type": "OBJECT",
        "properties": {
            "id": {"type": "STRING"},
            "question": {"type": "STRING"},
            "options": {
                "type": "OBJECT",
                "properties": {letter: {"type": "STRING"} for letter in ("ა", "ბ", "გ", "დ")},
                "required": ["ა", "ბ", "გ", "დ"],
            },
        },
        "required": ["id", "question", "options"],
    },
}

EXAMPLES = """Examples of style (do not copy unless input matches):
Georgian: საქართველოს ტერიტორიაზე სად აღმოაჩინეს ჰომო გეორგიკუსი?
Preferred English: On Georgia's territory, where did they discover Homo Georgicus?
Georgian: რომელი ქართველი მეფის დროს მიიღეს ქრისტიანობა ქართლში?
Preferred English: During which Georgian king's reign was Christianity accepted in Kartli?
Georgian: რა ასაკის პირს აქვს უფლება არჩეულ იქნეს საქართველოს პრეზიდენტად?
Preferred English: What age must a person be to have the right to be elected Georgia's president?
Make the gloss readable as short, grammatical English while keeping Georgian word order and sentence parts as close as English permits. Do not copy Georgian syntax when it makes the English confusing. Prefer ordinary English prepositions and possessives over invented hyphenated forms (write 'on the territory of Georgia', not 'Of-Georgia on-territory'). Use a hyphen only when a brief grammatical gloss genuinely improves clarity, and use it consistently. Translate every content word and grammatical relationship; do not omit material. Keep names and transliteration consistent. Translate only the supplied question and options. Never infer or mention a correct answer, explanation, or status."""


def canonical_source(q: dict[str, Any]) -> str:
    return json.dumps({"question": q["question_ka"], "options": q["options_ka"]}, ensure_ascii=False, sort_keys=True)


def digest(q: dict[str, Any]) -> str:
    return hashlib.sha256(canonical_source(q).encode()).hexdigest()


def normalized_numbers(text: str) -> list[str]:
    def roman_value(value: str) -> int:
        values = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
        total = 0
        for index, char in enumerate(value):
            amount = values[char]
            total += -amount if index + 1 < len(value) and amount < values[value[index + 1]] else amount
        return total

    found = NUMBER.findall(text)
    return sorted(str(roman_value(item)) if re.fullmatch(r"[IVXLCDM]{2,}", item) else re.sub(r"\D+$", "", item) for item in found)


def latinize_digits(text: str) -> str:
    return text.translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789"))


def load_json(path: Path, default: Any) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def validate(q: dict[str, Any], value: dict[str, Any]) -> list[str]:
    problems = []
    if not value.get("question", "").strip():
        problems.append("empty question gloss")
    if set(value.get("options", {})) != set(q["options_ka"]):
        problems.append("option keys differ from source")
    strings = [value.get("question", ""), *value.get("options", {}).values()]
    for text in strings:
        if not isinstance(text, str) or not text.strip():
            problems.append("empty option gloss")
            continue
        if GEORGIAN.search(text):
            problems.append("leftover Georgian script")
        if NUMBER.findall(text) != NUMBER.findall(q["question_ka"] + " " + " ".join(q["options_ka"].values())):
            # Per-string number matching is done below; this catches only gross source loss.
            pass
        if len(text) > 0 and len(text) > max(300, len(canonical_source(q)) * 4):
            problems.append("suspiciously long output")
    source_numbers = normalized_numbers(q["question_ka"] + " " + " ".join(q["options_ka"].values()))
    output_numbers = normalized_numbers(" ".join(strings))
    if source_numbers != output_numbers:
        problems.append("numbers or dates changed or missing")
    return problems


def request_batch(batch: list[dict[str, Any]], args: argparse.Namespace, key: str) -> list[dict[str, Any]]:
    endpoint = args.endpoint.rstrip("/")
    if "{model}" in endpoint:
        url = endpoint.format(model=args.model)
    else:
        url = f"{endpoint}/models/{args.model}:generateContent"
    language = LANGUAGES[args.language]
    glossary_path = ROOT / f"data/translations/glossary.{args.language}.json"
    glossary = load_json(glossary_path, {})
    if args.language == "en":
        task = "Translate Georgian examination questions and every option into literal, order-preserving English glosses."
        rules = ["Keep Georgian order and sentence parts as close as grammatical, readable English permits.", "Produce short, grammatical English, not a word-by-word string of fragments.", "Avoid unnecessary hyphens; use readable English prepositions and possessives.", "Do not add explanations, answers, hints, or answer-status information.", "Preserve all numbers, dates, and names.", "Use consistent glosses for repeated words and grammatical forms.", "Return translations only."]
        examples = EXAMPLES
    else:
        task = "Translate each Georgian examination question and every option directly into Persian (Farsi), as a literal, order-preserving gloss. Do not translate through English."
        rules = ["Write grammatical, readable, standard modern Persian.", "Keep Georgian word order as close as Persian permits while preserving clear Persian grammar.", "Avoid unnecessary hyphens; prefer ordinary Persian phrasing.", "Do not turn the gloss into awkward fragments or add commentary.", "Translate all content and grammatical markers; only proper names may be transliterated consistently.", "Preserve every number, date, and name. Use Latin digits in output.", "For each option, translate only the source text under that exact same Georgian letter. Never move, reorder, swap, or infer option text across letters. Preserve all four supplied option keys exactly.", "Do not add explanations, answers, hints, or answer-status information.", "Use the supplied Persian glossary consistently.", "Return translations only."]
        examples = "Translate directly from Georgian into grammatical, readable standard Persian. Keep Georgian word order as close as Persian permits, and avoid unnecessary hyphens. Use Latin numerals. For example, option key ა must contain only a translation of the input option labeled ა; the same applies independently to ბ, გ, and დ."
    prompt = {
        "task": task,
        "target_language": language["name"],
        "rules": rules,
        "glossary": glossary,
        "examples": examples,
        "items": [{"id": q["id"], "question_ka": q["question_ka"], "options_ka": q["options_ka"]} for q in batch],
    }
    body = json.dumps({"contents": [{"parts": [{"text": json.dumps(prompt, ensure_ascii=False)}]}], "generationConfig": {"temperature": args.temperature, "responseMimeType": "application/json", "responseSchema": SCHEMA}}, ensure_ascii=False).encode()
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json", "x-goog-api-key": key}, method="POST")
    for attempt in range(args.retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=args.timeout) as response:
                payload = json.loads(response.read())
            text = payload["candidates"][0]["content"]["parts"][0]["text"]
            result = json.loads(text)
            if not isinstance(result, list):
                raise ValueError("Gemini response was not a JSON array")
            return result
        except (urllib.error.HTTPError, urllib.error.URLError, http.client.HTTPException, TimeoutError, ValueError, KeyError, IndexError) as error:
            if attempt >= args.retries:
                details = ""
                if isinstance(error, urllib.error.HTTPError):
                    # The error response is safe to inspect: the API key is only in
                    # the request header and is never echoed into this message.
                    details = error.read(1200).decode("utf-8", errors="replace")
                raise RuntimeError(f"Gemini request failed after retries: {type(error).__name__}: {details}") from error
            time.sleep(min(60, args.backoff * (2**attempt)) + random.random())
    raise AssertionError("unreachable")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--language", choices=LANGUAGES, default="en")
    parser.add_argument("--pilot", action="store_true", help="select about 20 questions across sections")
    parser.add_argument("--limit", type=int)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--model", default=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"))
    parser.add_argument("--endpoint", default=os.getenv("GEMINI_API_ENDPOINT", "https://generativelanguage.googleapis.com/v1beta"))
    parser.add_argument("--batch-size", type=int, default=int(os.getenv("GEMINI_BATCH_SIZE", "5")))
    parser.add_argument("--requests-per-minute", type=float, default=float(os.getenv("GEMINI_RPM", "10")))
    parser.add_argument("--temperature", type=float, default=0.1)
    parser.add_argument("--retries", type=int, default=4)
    parser.add_argument("--backoff", type=float, default=2.0)
    parser.add_argument("--timeout", type=int, default=90)
    args = parser.parse_args()
    target = LANGUAGES[args.language]
    prompt_version = target["prompt_version"]
    questions = json.loads(SOURCE.read_text(encoding="utf-8"))
    if args.pilot:
        selected = []
        groups: dict[str, list[dict[str, Any]]] = {}
        for q in questions:
            groups.setdefault(q["section"], []).append(q)
        for group in groups.values():
            selected.extend(group[::max(1, len(group)//7)][:7])
        questions = selected[:20]
    if args.limit:
        questions = questions[:args.limit]
    output_dir = ROOT / "data/translations"
    out_path = output_dir / f"{args.language}.json"
    report_path = output_dir / f"{args.language}.review.json"
    data = load_json(out_path, {"language": args.language, "metadata": {}, "translations": {}})
    reviews = load_json(report_path, {"failures": []})
    if not isinstance(reviews, dict) or not isinstance(reviews.get("failures"), list):
        reviews = {"failures": []}
    cache_is_current = data.get("metadata", {}).get("prompt_version") == prompt_version and data.get("metadata", {}).get("model") == args.model
    todo = [q for q in questions if not cache_is_current or data["translations"].get(q["id"], {}).get("source_hash") != digest(q)]
    print(f"selected={len(questions)} pending={len(todo)} model={args.model} dry_run={args.dry_run}")
    if args.dry_run:
        return 0
    key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not key:
        raise SystemExit("Set GEMINI_API_KEY or GOOGLE_API_KEY in the process environment.")
    output_dir.mkdir(parents=True, exist_ok=True)
    for start in range(0, len(todo), args.batch_size):
        batch = todo[start:start + args.batch_size]
        result = request_batch(batch, args, key)
        by_id = {item.get("id"): item for item in result if isinstance(item, dict)}
        for q in batch:
            item = by_id.get(q["id"])
            if not item:
                reviews["failures"].append({"id": q["id"], "issues": ["missing response ID"]})
                continue
            issues = validate(q, item)
            if issues:
                reviews["failures"].append({"id": q["id"], "issues": issues})
            question_translation = latinize_digits(item["question"]) if args.language == "fa" else item["question"]
            option_translations = {key: latinize_digits(value) if args.language == "fa" else value for key, value in item["options"].items()}
            data["translations"][q["id"]] = {"question": question_translation, "options": option_translations, "source_hash": digest(q)}
        data["metadata"] = {"model": args.model, "generated_at": datetime.now(timezone.utc).isoformat(), "prompt_version": prompt_version, "source_file": "data/questions.json", "language_name": target["name"], "direction": target["dir"]}
        out_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        report_path.write_text(json.dumps(reviews, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if start + args.batch_size < len(todo):
            time.sleep(60 / max(args.requests_per_minute, 0.1))
    print(f"written={out_path.relative_to(ROOT)} flagged={len(reviews['failures'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
