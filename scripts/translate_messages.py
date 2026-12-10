#!/usr/bin/env python3
"""Translate extracted English UI/content messages into Persian offline."""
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

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/i18n/messages.en.json"
OUTPUT = ROOT / "data/i18n/messages.fa.json"
REPORT = ROOT / "data/i18n/messages.fa.review.json"
VERSION = "fa-messages-v1"
SCHEMA = {
    "type": "ARRAY",
    "items": {
        "type": "OBJECT",
        "properties": {"id": {"type": "STRING"}, "translation": {"type": "STRING"}},
        "required": ["id", "translation"],
    },
}
DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def digest(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"))
    parser.add_argument("--endpoint", default=os.getenv("GEMINI_API_ENDPOINT", "https://generativelanguage.googleapis.com/v1beta"))
    parser.add_argument("--batch-size", type=int, default=int(os.getenv("GEMINI_BATCH_SIZE", "20")))
    parser.add_argument("--rpm", type=float, default=float(os.getenv("GEMINI_RPM", "10")))
    parser.add_argument("--limit", type=int)
    parser.add_argument("--retries", type=int, default=6)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    if args.batch_size < 1 or args.rpm <= 0 or args.retries < 0:
        parser.error("batch-size and rpm must be positive; retries must be nonnegative")

    source = json.loads(SOURCE.read_text(encoding="utf-8"))["messages"]
    old = json.loads(OUTPUT.read_text(encoding="utf-8")) if OUTPUT.exists() else {"metadata": {}, "messages": {}}
    report = {"failures": []}
    current = old.get("metadata", {}).get("model") == args.model and old.get("metadata", {}).get("prompt_version") == VERSION
    todo = [
        {"id": key, "text": text}
        for key, text in source.items()
        if not current or old.get("messages", {}).get(key, {}).get("source_hash") != digest(text)
    ]
    if args.limit is not None:
        todo = todo[:max(0, args.limit)]
    print(f"messages={len(source)} pending={len(todo)} model={args.model} dry_run={args.dry_run}")
    if args.dry_run or not todo:
        return 0

    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise SystemExit("Set GEMINI_API_KEY or GOOGLE_API_KEY in the process environment.")

    for start in range(0, len(todo), args.batch_size):
        batch = todo[start:start + args.batch_size]
        prompt = {
            "task": "Translate app interface messages and short educational copy from English into Persian.",
            "rules": [
                "Use grammatical, concise, readable standard modern Persian.",
                "Preserve meaning, names, facts, citations, placeholders, and numbers; use Latin digits.",
                "Keep Georgian terms embedded in Georgian script and add a short Persian gloss in parentheses when useful.",
                "Use the glossary consistently: citizenship شهروندی; exam آزمون; section بخش; pass قبولی; practice تمرین.",
                "Keep UI labels natural and concise; do not add or remove information.",
                "Return only a JSON array with the exact IDs and Persian translations.",
            ],
            "items": batch,
        }
        body = json.dumps({
            "contents": [{"parts": [{"text": json.dumps(prompt, ensure_ascii=False)}]}],
            "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json", "responseSchema": SCHEMA},
        }, ensure_ascii=False).encode()
        request = urllib.request.Request(
            f"{args.endpoint.rstrip('/')}/models/{args.model}:generateContent",
            data=body,
            headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
            method="POST",
        )
        for attempt in range(args.retries + 1):
            try:
                with urllib.request.urlopen(request, timeout=90) as response:
                    payload = json.loads(response.read())
                rows = json.loads(payload["candidates"][0]["content"]["parts"][0]["text"])
                break
            except (urllib.error.HTTPError, urllib.error.URLError, http.client.HTTPException, TimeoutError, ValueError, KeyError, IndexError) as error:
                if attempt == args.retries:
                    detail = error.read(800).decode("utf-8", "replace") if isinstance(error, urllib.error.HTTPError) else ""
                    raise RuntimeError(f"Gemini request failed: {type(error).__name__} {detail}") from error
                time.sleep(min(60, 2**attempt) + random.random())

        expected = {item["id"]: item["text"] for item in batch}
        for row in rows:
            key = row.get("id")
            original = expected.pop(key, None)
            translation = row.get("translation", "").strip().translate(DIGITS)
            if original is None:
                report["failures"].append({"id": key, "issues": ["unknown response ID"]})
                continue
            issues = []
            if not translation:
                issues.append("empty translation")
            if sorted(re.findall(r"\d+", original)) != sorted(re.findall(r"\d+", translation)):
                issues.append("numbers/citations need review")
            if sorted(re.findall(r"\{[^}]+\}", original)) != sorted(re.findall(r"\{[^}]+\}", translation)):
                issues.append("placeholder changed")
            old.setdefault("messages", {})[key] = {"translation": translation, "source_hash": digest(original)}
            if issues:
                report["failures"].append({"id": key, "issues": issues})
        for key in expected:
            report["failures"].append({"id": key, "issues": ["missing response ID"]})

        old["metadata"] = {
            "language": "fa", "direction": "rtl", "digits": "Latin", "model": args.model,
            "prompt_version": VERSION, "generated_at": datetime.now(timezone.utc).isoformat(),
            "source_file": "data/i18n/messages.en.json",
        }
        OUTPUT.write_text(json.dumps(old, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if start + args.batch_size < len(todo):
            time.sleep(60 / args.rpm)
    print(f"written={OUTPUT.relative_to(ROOT)} flags={len(report['failures'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())