#!/usr/bin/env python3
"""Draft source-grounded distractor explanations into a review-only JSON file.

This utility never writes questions, official keys, or the app's approved
explanation file. It requires a registered source excerpt and a Gemini API key
in GEMINI_API_KEY. The resulting batch must still be checked against its source
before it is promoted to data/explanations.json.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MODEL = "gemini-3.5-flash-lite"
API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models"
MAX_QUESTIONS = 5


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def load_batch(args: argparse.Namespace) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    questions = {q["id"]: q for q in load_json(ROOT / "data/questions.json")}
    official = load_json(ROOT / "data/official_key.json")
    answers = {a["id"]: a for a in load_json(ROOT / "data/answers.json")}
    sources = {s["id"]: s for s in load_json(ROOT / "data/source_registry.json")["sources"]}
    if args.source_id not in sources:
        raise ValueError(f"Unknown source registry ID: {args.source_id}")
    source = sources[args.source_id]
    excerpt_path = args.excerpt.resolve()
    excerpt = excerpt_path.read_text(encoding="utf-8").strip()
    if not excerpt:
        raise ValueError("The source excerpt is empty")
    if not args.locator.strip():
        raise ValueError("A source locator is required")
    if not args.question_id or len(args.question_id) > MAX_QUESTIONS:
        raise ValueError(f"Supply between 1 and {MAX_QUESTIONS} question IDs")
    if len(set(args.question_id)) != len(args.question_id):
        raise ValueError("Question IDs must be unique")

    records: list[dict[str, Any]] = []
    for qid in args.question_id:
        question = questions.get(qid)
        answer = answers.get(qid)
        key_record = official.get(qid)
        key = key_record.get("answer") if isinstance(key_record, dict) else key_record
        if not question or not answer or not key_record:
            raise ValueError(f"Unknown question or missing answer/key record: {qid}")
        if answer.get("correct") != key:
            raise ValueError(f"{qid}: app answer differs from the immutable official key")
        if answer.get("correct") is None:
            raise ValueError(f"{qid}: undetermined questions do not get distractor reasons")
        records.append({
            "id": qid,
            "section": question["section"],
            "question_ka": question["question_ka"],
            "options_ka": question["options_ka"],
            "official_answer": key,
            "wrong_options": [label for label in question["options_ka"] if label != key],
        })

    batch = {
        "source_registry_id": args.source_id,
        "source_title": source["title"],
        "source_url": source.get("url"),
        "retrieved": source.get("retrieval_date") or date.today().isoformat(),
        "locator": args.locator.strip(),
        "excerpt": excerpt,
        "items": records,
    }
    return batch, records


def sentence_count(text: str) -> int:
    return len(re.findall(r"[.!?](?=\s|$)", text.strip()))


def validate_response(raw: str, records: list[dict[str, Any]]) -> dict[str, dict[str, str | None]]:
    try:
        response = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Model did not return JSON: {exc}") from exc
    if not isinstance(response, dict) or set(response) != {"items"} or not isinstance(response["items"], list):
        raise ValueError("Expected a JSON object with an items array")
    expected_ids = {record["id"] for record in records}
    if {item.get("id") for item in response["items"] if isinstance(item, dict)} != expected_ids:
        raise ValueError("Generated question IDs do not exactly match the requested batch")

    normalized: dict[str, dict[str, str | None]] = {}
    for record in records:
        item = next(item for item in response["items"] if item["id"] == record["id"])
        options = item.get("options")
        if not isinstance(options, dict) or set(options) != set(record["wrong_options"]):
            raise ValueError(f"{record['id']}: output must contain every wrong option and no correct option")
        clean: dict[str, str | None] = {}
        for label in record["wrong_options"]:
            reason = options[label]
            if reason is None:
                clean[label] = None
                continue
            if not isinstance(reason, str) or not reason.strip():
                raise ValueError(f"{record['id']} option {label}: reason must be text or null")
            if sentence_count(reason) not in (1, 2):
                raise ValueError(f"{record['id']} option {label}: reason must be one or two sentences")
            if len(reason.split()) > 50:
                raise ValueError(f"{record['id']} option {label}: reason must be 50 words or fewer")
            clean[label] = reason.strip()
        normalized[record["id"]] = clean
    return normalized


def call_model(prompt: str, model: str, api_key: str) -> str:
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
    }
    request = urllib.request.Request(
        f"{API_ROOT}/{model}:generateContent",
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Gemini API returned HTTP {exc.code}: {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Gemini API request failed: {exc.reason}") from exc
    try:
        return "".join(part["text"] for part in payload["candidates"][0]["content"]["parts"] if "text" in part)
    except (KeyError, IndexError, TypeError) as exc:
        raise RuntimeError("Gemini API response had no text candidate") from exc


def build_prompt(batch: dict[str, Any]) -> str:
    source_context = {
        "id": batch["source_registry_id"],
        "title": batch["source_title"],
        "url": batch["source_url"],
        "retrieved": batch["retrieved"],
        "locator": batch["locator"],
        "excerpt": batch["excerpt"],
    }
    return (
        "Draft distractor explanations for the questions below. The marked official answer is immutable; "
        "do not reconsider or change it. Use only the quoted source excerpt for factual claims. "
        "Write one or two short plain-English sentences per incorrect option, at most 50 words total. "
        "For Georgian-language items, name the specific grammatical contrast (such as case, verb form, "
        "tense, agreement, pronoun, conjunction, or word order) only when supported by the question text. "
        "For each wrong choice, identify its actual form and the grammatical role or time/meaning cue it "
        "fails in this sentence. Do not use vague statements like 'does not fit the clause structure' or "
        "'has the wrong case' without naming the required role and the relevant verb or phrase. For "
        "reading-comprehension items, name the passage detail that contradicts or excludes the distractor. "
        "Name the specific distractor and why it does not fit. Do not write a generic sentence saying only "
        "that another answer is correct. If the excerpt cannot establish a specific reason, return null. "
        "Return JSON exactly as {\"items\":[{\"id\":\"...\","
        "\"options\":{\"wrong Georgian option label\":\"reason or null\"}}]}. Include every requested ID "
        "and every listed wrong option, with no correct options.\n\nSOURCE:\n"
        + json.dumps(source_context, ensure_ascii=False)
        + "\n\nQUESTIONS:\n"
        + json.dumps(batch["items"], ensure_ascii=False)
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-id", required=True, help="Registered source ID for the supplied excerpt")
    parser.add_argument("--excerpt", required=True, type=Path, help="UTF-8 text excerpt from that source")
    parser.add_argument("--locator", required=True, help="Precise source locator for the excerpt")
    parser.add_argument("--question-id", action="append", required=True, help="Question ID (repeat up to five times)")
    parser.add_argument("--output", required=True, type=Path, help="Review-draft JSON output path")
    parser.add_argument("--model", default=DEFAULT_MODEL)
    args = parser.parse_args()
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        parser.error("GEMINI_API_KEY is not set; the key is never read from a file or printed")
    try:
        batch, records = load_batch(args)
        raw = call_model(build_prompt(batch), args.model, api_key)
        generated = validate_response(raw, records)
        draft = {
            "schema_version": 1,
            "review_status": "draft",
            "model": args.model,
            "source_registry_id": batch["source_registry_id"],
            "retrieved": batch["retrieved"],
            "locator": batch["locator"],
            "items": {qid: {"options": options} for qid, options in generated.items()},
        }
        output_path = args.output.resolve()
        draft_root = (ROOT / "data/explanation_drafts").resolve()
        if not output_path.is_relative_to(draft_root):
            raise ValueError(f"Draft output must stay under {draft_root}")
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(json.dumps(draft, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    print(f"Drafted {sum(len(x['wrong_options']) for x in records)} option slots for {len(records)} questions.")
    print(f"Unresolved options: {sum(reason is None for item in generated.values() for reason in item.values())}.")
    print(f"Review-only output: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
