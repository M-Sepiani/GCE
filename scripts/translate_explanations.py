#!/usr/bin/env python3
"""Translate wrong-option explanations to Persian without editing source data."""
from __future__ import annotations

import argparse
import hashlib
import http.client
import json
import os
import random
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/explanations.json"
OUT = ROOT / "data/translations/fa.explanations.json"
REPORT = ROOT / "data/translations/fa.explanations.review.json"
PROMPT_VERSION = "persian-explanation-v1"
SCHEMA = {
    "type": "ARRAY",
    "items": {
        "type": "OBJECT",
        "properties": {"id": {"type": "STRING"}, "option": {"type": "STRING"}, "translation": {"type": "STRING"}},
        "required": ["id", "option", "translation"],
    },
}


def sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def retained_georgian_terms(text: str) -> str:
    # Ignore one-character option labels, and join adjacent runs so a model's
    # different punctuation spacing does not flag an intact Georgian phrase.
    return "".join(token for token in __import__("re").findall(r"[\u10A0-\u10FF]+", text) if len(token) > 1)


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--pilot", action="store_true", help="translate 40 language wrong-option explanations")
    p.add_argument("--all-sections", action="store_true", help="include every existing English explanation, not only language explanations")
    p.add_argument("--limit", type=int)
    p.add_argument("--batch-size", type=int, default=int(os.getenv("GEMINI_BATCH_SIZE", "10")))
    p.add_argument("--rpm", type=float, default=float(os.getenv("GEMINI_RPM", "10")))
    p.add_argument("--model", default=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"))
    p.add_argument("--endpoint", default=os.getenv("GEMINI_API_ENDPOINT", "https://generativelanguage.googleapis.com/v1beta"))
    p.add_argument("--retries", type=int, default=5)
    p.add_argument("--dry-run", action="store_true")
    a = p.parse_args()
    source = json.loads(SOURCE.read_text(encoding="utf-8"))["items"]
    rows = [{"id": qid, "option": letter, "source": text} for qid, record in source.items() if a.all_sections or qid.startswith("LANG-") for letter, text in record.get("options", {}).items()]
    if a.pilot:
        rows = rows[:40]
    if a.limit:
        rows = rows[:a.limit]
    data = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"metadata": {}, "items": {}}
    report = json.loads(REPORT.read_text(encoding="utf-8")) if REPORT.exists() else {"failures": []}
    if not isinstance(report, dict) or not isinstance(report.get("failures"), list):
        report = {"failures": []}
    current = data.get("metadata", {}).get("prompt_version") == PROMPT_VERSION and data.get("metadata", {}).get("model") == a.model
    pending = [x for x in rows if not current or data.get("items", {}).get(x["id"], {}).get(x["option"], {}).get("source_hash") != sha(x["source"])]
    print(f"selected={len(rows)} pending={len(pending)} model={a.model}")
    if a.dry_run:
        return 0
    key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not key:
        raise SystemExit("Set GEMINI_API_KEY or GOOGLE_API_KEY in the process environment.")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    for pos in range(0, len(pending), a.batch_size):
        batch = pending[pos:pos + a.batch_size]
        prompt = {
            "task": "Translate the provided English explanations of incorrect exam answer options into Persian.",
            "rules": [
                "Write grammatical, readable, standard modern Persian.",
                "Keep facts, reasoning, and terminology faithful. Do not add a new claim, hint, answer, or explanation.",
                "Keep Georgian words quoted in the source in Georgian script and add a short Persian gloss in parentheses when useful.",
                "Preserve option letters, names, numbers, dates, and quoted terms. Use Latin digits.",
                "Return one translation for every exact id and option pair; do not merge or reassign records.",
                "Return JSON only.",
            ],
            "glossary": json.loads((ROOT / "data/translations/glossary.fa.json").read_text(encoding="utf-8")),
            "items": batch,
        }
        body = json.dumps({"contents": [{"parts": [{"text": json.dumps(prompt, ensure_ascii=False)}]}], "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json", "responseSchema": SCHEMA}}, ensure_ascii=False).encode()
        url = f"{a.endpoint.rstrip('/')}/models/{a.model}:generateContent"
        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json", "x-goog-api-key": key}, method="POST")
        for attempt in range(a.retries + 1):
            try:
                with urllib.request.urlopen(req, timeout=90) as response:
                    result = json.loads(response.read())
                outputs = json.loads(result["candidates"][0]["content"]["parts"][0]["text"])
                break
            except (urllib.error.HTTPError, urllib.error.URLError, http.client.HTTPException, TimeoutError, ValueError, KeyError, IndexError) as error:
                if attempt == a.retries:
                    detail = error.read(800).decode("utf-8", "replace") if isinstance(error, urllib.error.HTTPError) else ""
                    raise RuntimeError(f"Gemini request failed: {type(error).__name__} {detail}") from error
                time.sleep(min(60, 2 ** attempt) + random.random())
        expected = {(x["id"], x["option"]): x for x in batch}
        for item in outputs:
            key_pair = (item.get("id"), item.get("option"))
            original = expected.pop(key_pair, None)
            text = item.get("translation", "").strip()
            issues = []
            if not text:
                issues.append("empty translation")
            if original and retained_georgian_terms(original["source"]) != retained_georgian_terms(text):
                issues.append("quoted Georgian terms differ from source; review")
            if original and sorted(__import__("re").findall(r"\d+", original["source"])) != sorted(__import__("re").findall(r"\d+", text)):
                issues.append("number/date differs; review")
            data.setdefault("items", {}).setdefault(item["id"], {})[item["option"]] = {"translation": text, "source_hash": sha(original["source"]) if original else ""}
            if issues:
                report["failures"].append({"id": item.get("id"), "option": item.get("option"), "issues": issues})
        for (qid, option), _ in expected.items():
            report["failures"].append({"id": qid, "option": option, "issues": ["missing response row"]})
        data["metadata"] = {"model": a.model, "prompt_version": PROMPT_VERSION, "generated_at": datetime.now(timezone.utc).isoformat(), "source_file": "data/explanations.json", "language": "fa"}
        OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if pos + a.batch_size < len(pending):
            time.sleep(60 / max(a.rpm, 0.1))
    if a.all_sections and not a.pilot and a.limit is None:
        valid = {qid: set(record.get("options", {})) for qid, record in source.items()}
        for qid in list(data.get("items", {})):
            if qid not in valid:
                del data["items"][qid]
            else:
                for option in list(data["items"][qid]):
                    if option not in valid[qid]:
                        del data["items"][qid][option]
                if not data["items"][qid]:
                    del data["items"][qid]
        report["failures"] = [row for row in report.get("failures", []) if row.get("id") in valid and row.get("option") in valid[row["id"]]]
        OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"written={OUT.relative_to(ROOT)} flags={len(report['failures'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
