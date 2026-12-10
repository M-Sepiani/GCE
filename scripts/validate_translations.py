#!/usr/bin/env python3
"""Validate complete generated translation resources without network access."""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
QUESTION_SOURCE = ROOT / "data/questions.json"
EXPLANATION_SOURCE = ROOT / "data/explanations.json"
NUMBER = re.compile(r"\d+(?:[.,:/-]\d+)*|(?<![A-Za-z])[IVXLCDM]{2,}(?![A-Za-z])")
GEORGIAN_WORD = re.compile(r"[\u10A0-\u10FF]+")
ANSWER_CUES = re.compile(
    r"\b(?:the\s+)?(?:correct answer|official answer|answer key)\s+(?:is|:)|"
    r"(?:کلید پاسخ|پاسخ درست|پاسخ صحیح)\s*[:：]",
    re.IGNORECASE,
)
NON_LATIN_DIGIT = re.compile(r"[۰-۹٠-٩]")


def digest(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def question_hash(question: dict[str, Any]) -> str:
    source = json.dumps(
        {"question": question["question_ka"], "options": question["options_ka"]},
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(source.encode("utf-8")).hexdigest()


def normalized_numbers(text: str) -> list[str]:
    def roman_value(value: str) -> int:
        values = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
        total = 0
        for index, char in enumerate(value):
            amount = values[char]
            total += -amount if index + 1 < len(value) and amount < values[value[index + 1]] else amount
        return total

    values = NUMBER.findall(text)
    return sorted(str(roman_value(value)) if re.fullmatch(r"[IVXLCDM]{2,}", value) else value for value in values)


def add_issue(report: dict[str, list[dict[str, Any]]], key: str, issues: list[str], structural: list[str], message: str) -> None:
    issues.append(message)
    structural.append(message)


def ratio_issue(source: str, translated: str, low: float = 0.25, high: float = 4.0) -> bool:
    source_words = len(source.split())
    translated_words = len(translated.split())
    if not source_words:
        return bool(translated_words)
    if source_words < 4:
        return translated_words > max(12, source_words * 8)
    ratio = translated_words / source_words
    return ratio < low or ratio > high


def validate_question_bank(language: str, questions: list[dict[str, Any]], structural: list[str]) -> dict[str, Any]:
    source_by_id = {question["id"]: question for question in questions}
    path = ROOT / f"data/translations/{language}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    translations = data.get("translations", {})
    report: dict[str, list[dict[str, Any]]] = {"failures": []}
    for question_id, question in source_by_id.items():
        issues: list[str] = []
        record = translations.get(question_id)
        if not isinstance(record, dict):
            add_issue(report, question_id, issues, structural, "missing question record")
            report["failures"].append({"id": question_id, "issues": issues})
            continue
        if record.get("source_hash") != question_hash(question):
            add_issue(report, question_id, issues, structural, "source hash mismatch")
        source_options = question.get("options_ka", {})
        options = record.get("options", {})
        if set(options) != set(source_options):
            add_issue(report, question_id, issues, structural, "option keys differ from source")
        original_texts = [question.get("question_ka", ""), *source_options.values()]
        translated_texts = [record.get("question", ""), *(options.get(letter, "") for letter in source_options)]
        original_all = " ".join(original_texts)
        source_georgian = set(GEORGIAN_WORD.findall(original_all))
        if not isinstance(record.get("question"), str) or not record.get("question", "").strip():
            add_issue(report, question_id, issues, structural, "empty question gloss")
        for letter in source_options:
            translated = options.get(letter)
            if not isinstance(translated, str) or not translated.strip():
                add_issue(report, question_id, issues, structural, f"empty option gloss: {letter}")
                continue
            original = source_options[letter]
            if ratio_issue(original, translated):
                issues.append(f"suspicious length ratio: option {letter}")
            if any(word not in source_georgian for word in GEORGIAN_WORD.findall(translated)):
                issues.append(f"unmatched Georgian script: option {letter}")
        question_gloss = record.get("question", "")
        if isinstance(question_gloss, str):
            if ratio_issue(question["question_ka"], question_gloss):
                issues.append("suspicious length ratio: question")
            if any(word not in source_georgian for word in GEORGIAN_WORD.findall(question_gloss)):
                issues.append("unmatched Georgian script: question")
        if normalized_numbers(original_all) != normalized_numbers(" ".join(str(text) for text in translated_texts)):
            issues.append("numbers or dates changed or missing")
        if any(ANSWER_CUES.search(text) for text in translated_texts if isinstance(text, str)):
            issues.append("possible added answer cue")
        if language == "fa" and any(NON_LATIN_DIGIT.search(text) for text in translated_texts if isinstance(text, str)):
            issues.append("non-Latin digits")
        if issues:
            report["failures"].append({"id": question_id, "issues": sorted(set(issues))})
    extras = sorted(set(translations) - set(source_by_id))
    for question_id in extras:
        add_issue(report, question_id, [], structural, "orphan question translation")
        report["failures"].append({"id": question_id, "issues": ["orphan question translation"]})
    (ROOT / f"data/translations/{language}.review.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return {"language": language, "records": len(translations), "flags": len(report["failures"])}


def validate_explanations(source: dict[str, Any], structural: list[str]) -> dict[str, Any]:
    path = ROOT / "data/translations/fa.explanations.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    translations = data.get("items", {})
    report: dict[str, list[dict[str, Any]]] = {"failures": []}
    expected: set[tuple[str, str]] = set()
    for question_id, record in source.items():
        for option, original in record.get("options", {}).items():
            expected.add((question_id, option))
            issues: list[str] = []
            translated = translations.get(question_id, {}).get(option, {})
            text = translated.get("translation", "") if isinstance(translated, dict) else ""
            if not text.strip():
                add_issue(report, question_id, issues, structural, f"empty explanation translation: {option}")
            if translated and translated.get("source_hash") != digest(original):
                add_issue(report, question_id, issues, structural, f"explanation source hash mismatch: {option}")
            if text:
                if normalized_numbers(original) != normalized_numbers(text):
                    issues.append(f"number/date differs: {option}")
                if ratio_issue(original, text, 0.2, 5.0):
                    issues.append(f"suspicious length ratio: {option}")
                source_terms = set(GEORGIAN_WORD.findall(original))
                if any(word not in source_terms for word in GEORGIAN_WORD.findall(text)):
                    issues.append(f"unmatched Georgian script: {option}")
            if issues:
                report["failures"].append({"id": question_id, "option": option, "issues": sorted(set(issues))})
    actual = {(question_id, option) for question_id, options in translations.items() for option in options}
    for question_id, option in sorted(actual - expected):
        add_issue(report, question_id, [], structural, f"orphan explanation translation: {option}")
        report["failures"].append({"id": question_id, "option": option, "issues": ["orphan explanation translation"]})
    (ROOT / "data/translations/fa.explanations.review.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return {"language": "fa explanations", "records": len(actual), "flags": len(report["failures"])}


def validate_messages(structural: list[str]) -> dict[str, Any]:
    en = json.loads((ROOT / "data/i18n/messages.en.json").read_text(encoding="utf-8"))["messages"]
    fa = json.loads((ROOT / "data/i18n/messages.fa.json").read_text(encoding="utf-8"))["messages"]
    report: dict[str, list[dict[str, Any]]] = {"failures": []}
    for key, original in en.items():
        translated = fa.get(key, {}).get("translation", "")
        issues = []
        if not translated.strip():
            issues.append("missing or empty translation")
            structural.append(f"Persian UI message missing: {key}")
        if sorted(re.findall(r"\{[^}]+\}", original)) != sorted(re.findall(r"\{[^}]+\}", translated)):
            issues.append("placeholder changed")
            structural.append(f"Persian UI placeholder changed: {key}")
        if sorted(re.findall(r"\d+", original)) != sorted(re.findall(r"\d+", translated)):
            issues.append("number/citation changed")
        if issues:
            report["failures"].append({"id": key, "issues": issues})
    extras = sorted(set(fa) - set(en))
    if extras:
        structural.append(f"Persian UI resource has {len(extras)} orphan keys")
    (ROOT / "data/i18n/messages.fa.review.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return {"language": "fa UI/content", "records": len(fa), "flags": len(report["failures"])}


def main() -> int:
    questions = json.loads(QUESTION_SOURCE.read_text(encoding="utf-8"))
    explanations = json.loads(EXPLANATION_SOURCE.read_text(encoding="utf-8"))["items"]
    structural: list[str] = []
    summaries = [validate_question_bank(lang, questions, structural) for lang in ("en", "fa")]
    summaries.append(validate_explanations(explanations, structural))
    summaries.append(validate_messages(structural))
    for summary in summaries:
        print(f"{summary['language']}: records={summary['records']} review_flags={summary['flags']}")
    if structural:
        print(f"Structural validation failures: {len(structural)}", file=sys.stderr)
        for item in structural[:20]:
            print(f"- {item}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())