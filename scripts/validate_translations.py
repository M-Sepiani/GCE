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


DIGIT_MAP = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
ROMAN_VALUES = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}


def roman_value(value: str) -> int:
    total = 0
    for index, char in enumerate(value):
        amount = ROMAN_VALUES[char]
        total += -amount if index + 1 < len(value) and amount < ROMAN_VALUES[value[index + 1]] else amount
    return total


def canonical_roman(value: str) -> bool:
    number = roman_value(value)
    if number < 1 or number > 3999:
        return False
    numerals = ((1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"), (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I"))
    rest = number
    canonical = ""
    for amount, symbol in numerals:
        count, rest = divmod(rest, amount)
        canonical += symbol * count
    return canonical == value


def normalized_numbers(text: str) -> list[str]:
    text = text.translate(DIGIT_MAP)
    # Treat a space/comma between a 1–3 digit group and a three-digit group as
    # a thousands separator (Georgian source uses 422 000; Persian may use 422000).
    text = re.sub(r"(?<=\d)[ ,](?=\d{3}(?:\D|$))", "", text)
    values = re.findall(r"\d+", text)
    for match in re.finditer(r"\b[IVXLCDM]+\b", text):
        token = match.group(0)
        before = text[max(0, match.start() - 24):match.start()]
        after = text[match.end():match.end() + 32]
        # Roman numerals are compared when they explicitly denote a century;
        # elsewhere they are usually part of proper names and may be rendered
        # as words in English or Persian.
        century_marker = r"(?:century|საუკუნ[\u10A0-\u10FF]*|قرن[^\s]{0,5}|سده(?:[‌ ]ی|[‌ ]?های)?)"
        is_century = bool(
            re.match(rf"\s+{century_marker}", after, re.IGNORECASE)
            or re.match(rf"[-–—]\s*[IVXLCDM]+\s+{century_marker}", after, re.IGNORECASE)
            or re.search(rf"{century_marker}\s*$", before, re.IGNORECASE)
            or re.search(rf"{century_marker}\s+[IVXLCDM]+[-–—]\s*$", before, re.IGNORECASE)
            or re.search(rf"{century_marker}\s+[IVXLCDM]+\s+(?:to|تا)\s*$", before, re.IGNORECASE)
        )
        if is_century and canonical_roman(token):
            values.append(str(roman_value(token)))
    return sorted(values)


def spelled_numbers(text: str) -> list[str]:
    """Return common written cardinal/ordinal equivalents for fallback comparison."""
    values: list[str] = []
    ordinal_groups = [
        (1, r"\bfirst\b|(?<![\u0600-\u06FF])(?:اول(?:ین)?|نخست(?:ین)?)(?![\u0600-\u06FF])|პირველ[\u10A0-\u10FF]*"),
        (2, r"\bsecond\b|(?<![\u0600-\u06FF])دوم(?![\u0600-\u06FF])|მეორე[\u10A0-\u10FF]*"),
        (3, r"\bthird\b|(?<![\u0600-\u06FF])سوم(?![\u0600-\u06FF])|\bმესამე(?:ს|ის|ში|მა|ზე)?"),
        (4, r"\bfourth\b|(?<![\u0600-\u06FF])چهارم(?![\u0600-\u06FF])|\bმეოთხე(?:ს|ის|ში|მა|ზე)?"),
        (5, r"\bfifth\b|(?<![\u0600-\u06FF])پنجم(?![\u0600-\u06FF])|\bმეხუთე(?:ს|ის|ში|მა|ზე)?"),
        (6, r"\bsixth\b|(?<![\u0600-\u06FF])ششم(?![\u0600-\u06FF])|\bმეექვსე(?:ს|ის|ში|მა|ზე)?"),
        (7, r"\bseventh\b|(?<![\u0600-\u06FF])هفتم(?![\u0600-\u06FF])|\bმეშვიდე(?:ს|ის|ში|მა|ზე)?"),
        (8, r"\beighth\b|(?<![\u0600-\u06FF])هشتم(?![\u0600-\u06FF])|\bმერვე(?:ს|ის|ში|მა|ზე)?"),
        (9, r"\bninth\b|(?<![\u0600-\u06FF])نهم(?![\u0600-\u06FF])|\bმეცხრე(?:ს|ის|ში|მა|ზე)?"),
        (10, r"\btenth\b|(?<![\u0600-\u06FF])دهم(?![\u0600-\u06FF])|\bმეათე(?:ს|ის|ში|მა|ზე)?"),
        (11, r"\beleventh\b|(?<![\u0600-\u06FF])یازدهم(?![\u0600-\u06FF])|\bმეთერთმეტე(?:ს|ის|ში|მა|ზე)?"),
        (12, r"\btwelfth\b|(?<![\u0600-\u06FF])دوازدهم(?![\u0600-\u06FF])|\bმეთორმეტე(?:ს|ის|ში|მა|ზე)?"),
        (13, r"\bthirteenth\b|(?<![\u0600-\u06FF])سیزدهم(?![\u0600-\u06FF])"),
        (14, r"\bfourteenth\b|(?<![\u0600-\u06FF])چهاردهم(?![\u0600-\u06FF])"),
        (15, r"\bfifteenth\b|(?<![\u0600-\u06FF])پانزدهم(?![\u0600-\u06FF])"),
        (16, r"\bsixteenth\b|(?<![\u0600-\u06FF])شانزدهم(?![\u0600-\u06FF])"),
        (17, r"\bseventeenth\b|(?<![\u0600-\u06FF])هفدهم(?![\u0600-\u06FF])"),
        (18, r"\beighteenth\b|(?<![\u0600-\u06FF])هجدهم(?![\u0600-\u06FF])"),
        (19, r"\bnineteenth\b|(?<![\u0600-\u06FF])نوزدهم(?:ی|های)?(?![\u0600-\u06FF])"),
        (20, r"\btwentieth\b|(?<![\u0600-\u06FF])بیستم(?![\u0600-\u06FF])"),
    ]
    cardinal_groups = [
        (1, r"\bone\b|(?<![\u0600-\u06FF])یک(?![\u0600-\u06FF])|\bერთი(?:ს|ის|ში|მა|ზე)?|\bერთ-[ეი]რი"),
        (2, r"\btwo\b|(?<![\u0600-\u06FF])دو(?![\u0600-\u06FF])|\bორი(?:ს|ის|ში|მა|ზე)?"),
        (3, r"\bthree\b|(?<![\u0600-\u06FF])سه(?![\u0600-\u06FF])|\bსამი(?:ს|ის|ში|მა|ზე)?"),
        (4, r"\bfour\b|(?<![\u0600-\u06FF])چهار(?![\u0600-\u06FF])|\bოთხი(?:ს|ის|ში|მა|ზე)?"),
        (5, r"\bfive\b|(?<![\u0600-\u06FF])پنج(?![\u0600-\u06FF])|\bხუთი(?:ს|ის|ში|მა|ზე)?"),
        (6, r"\bsix\b|(?<![\u0600-\u06FF])شش(?![\u0600-\u06FF])|\bექვსი(?:ს|ის|ში|მა|ზე)?"),
        (7, r"\bseven\b|(?<![\u0600-\u06FF])هفت(?![\u0600-\u06FF])|\bშვიდი(?:ს|ის|ში|მა|ზე)?"),
        (8, r"\beight\b|(?<![\u0600-\u06FF])هشت(?![\u0600-\u06FF])|\bრვა(?:ს|ში|ზე)?"),
        (9, r"\bnine\b|(?<![\u0600-\u06FF])نه(?![\u0600-\u06FF])|\bცხრა(?:ს|ში|ზე)?"),
        (10, r"\bten\b|(?<![\u0600-\u06FF])ده(?![\u0600-\u06FF])|\bათი(?:ს|ში|ზე)?"),
    ]
    for number, pattern in [*ordinal_groups, *cardinal_groups]:
        values.extend([str(number)] * len(re.findall(pattern, text, re.IGNORECASE)))
    return sorted(values)


def numbers_match(source: str, translated: str) -> bool:
    source_explicit = normalized_numbers(source)
    translated_explicit = normalized_numbers(translated)
    if source_explicit == translated_explicit:
        return True
    # Word-form comparison is only meaningful when a numeric token anchors the
    # record (e.g. Roman regnal numerals rendered as Persian ordinal words).
    if not source_explicit and not translated_explicit:
        return True
    def combine(explicit: list[str], words: list[str]) -> list[str]:
        explicit_counts = {value: explicit.count(value) for value in set(explicit)}
        word_counts = {value: words.count(value) for value in set(words)}
        # A written-out equivalent replaces a numeral; it does not add a
        # second occurrence when both forms appear together in one text.
        return sorted(
            value
            for number, count in (explicit_counts | word_counts).items()
            for value in [number] * max(explicit_counts.get(number, 0), word_counts.get(number, 0))
        )

    source_all = combine(source_explicit, spelled_numbers(source))
    translated_all = combine(translated_explicit, spelled_numbers(translated))
    # Compare the represented values here, not repetitions: the same date can
    # appear once as a digit and again as a written ordinal in some languages.
    return set(source_all) == set(translated_all)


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
    overrides_path = ROOT / f"data/translations/manual-overrides.{language}.json"
    overrides = json.loads(overrides_path.read_text(encoding="utf-8")).get("translations", {})
    translations = {**translations}
    for question_id, override in overrides.items():
        current = translations.get(question_id, {"question": "", "options": {}})
        translations[question_id] = {
            **current,
            **({"question": override["question"]} if "question" in override else {}),
            "options": {**current.get("options", {}), **override.get("options", {})},
        }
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
        if not numbers_match(original_all, " ".join(str(text) for text in translated_texts)):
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
    overrides_path = ROOT / "data/translations/manual-overrides.fa.explanations.json"
    overrides = json.loads(overrides_path.read_text(encoding="utf-8")).get("items", {})
    translations = {**translations}
    for question_id, options in overrides.items():
        translations[question_id] = {**translations.get(question_id, {}), **options}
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
                if not numbers_match(original, text):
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
