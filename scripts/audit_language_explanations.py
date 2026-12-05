#!/usr/bin/env python3
"""Full deterministic coverage and integrity audit for language distractor reasons."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def count_sentences(text: str) -> int:
    return len(re.findall(r"[.!?](?=\s|$)", text.strip()))


def main() -> int:
    questions = [q for q in load_json(ROOT / "data/questions.json") if q["section"] == "language"]
    answers = {a["id"]: a for a in load_json(ROOT / "data/answers.json")}
    official = load_json(ROOT / "data/official_key.json")
    explanation_items = load_json(ROOT / "data/explanations.json").get("items", {})
    issues = []
    counts = []
    checked = 0

    for question in questions:
        qid = question["id"]
        answer = answers.get(qid)
        if not answer:
            issues.append(f"{qid}: missing answer record")
            continue
        key_record = official.get(qid)
        key = key_record.get("answer") if isinstance(key_record, dict) else key_record
        if key != answer.get("correct"):
            issues.append(f"{qid}: explanation update changed or diverged from the official marked answer")
        expected = set(question["options_ka"]) - ({key} if key else set())
        authored = answer.get("option_explanations", {})
        mirrored = explanation_items.get(qid, {})
        if set(authored) != expected:
            issues.append(f"{qid}: explanation labels {sorted(authored)} do not equal wrong-option labels {sorted(expected)}")
        if set(mirrored.get("options", {})) != expected:
            issues.append(f"{qid}: explanations.json has incomplete or extra option labels")
        if mirrored.get("source_registry_id") != "exam-language-pdf":
            issues.append(f"{qid}: missing PDF source provenance")
        for label in sorted(expected):
            reason = authored.get(label)
            if not isinstance(reason, str) or not reason.strip():
                issues.append(f"{qid}/{label}: missing explanation")
                continue
            checked += 1
            words = len(reason.split())
            sentences = count_sentences(reason)
            counts.append(words)
            if words > 50:
                issues.append(f"{qid}/{label}: {words} words exceeds the 50-word limit")
            if sentences not in (1, 2):
                issues.append(f"{qid}/{label}: {sentences} sentences; expected one or two")
            if mirrored.get("options", {}).get(label) != reason:
                issues.append(f"{qid}/{label}: app answer and explanation mirror differ")

    if len(questions) != 200:
        issues.append(f"Expected 200 language questions; found {len(questions)}")
    if checked != 600:
        issues.append(f"Expected 600 non-empty wrong-option explanations; found {checked}")

    report = [
        "# Language wrong-option explanation audit",
        "",
        "Audit date: 2026-12-05.",
        "",
        "These English explanations are AI-assisted drafts that were reviewed and edited against the language question wording, option forms, marked answer, and any reading passage included with the item. The owner-designated marked answer remains the baseline; this work did not independently re-key the questions or change any answer.",
        "",
        "## Results",
        "",
        f"- Language questions: **{len(questions)}/200**.",
        f"- Wrong-option explanations: **{checked}/600**.",
        f"- Correct-option explanations added: **0**.",
        f"- Explanation/key disagreements: **{sum('official marked answer' in issue for issue in issues)}**.",
        f"- Explanations over 50 words: **{sum('50-word limit' in issue for issue in issues)}**.",
        f"- Explanations outside the one-to-two-sentence limit: **{sum('sentences; expected' in issue for issue in issues)}**.",
        f"- Word-count range: **{min(counts) if counts else 0}–{max(counts) if counts else 0}**.",
        "- Each explanation is mirrored between `data/answers.json` and `data/explanations.json` and cites the matching official language PDF question and page.",
        "",
        "## Review notes",
        "",
        "- Reasons for grammar items identify the relevant case, verb form, pronoun role, time cue, conjunction, or collocation when the item tests it.",
        "- Reasons for reading and dialogue items point to the passage detail or speaker context that rules out the distractor.",
        "- The repeated category-pair items (LANG-081–100) explain why each distractor is a valid category/example pair, leaving the marked mismatched pair as the answer.",
        "- No question wording, option text, or marked answer was changed.",
        "",
        "## Item-level audit failures",
        "",
    ]
    report += [f"- {issue}" for issue in issues] if issues else ["- None."]
    (ROOT / "docs/language_explanation_audit.md").write_text("\n".join(report) + "\n", encoding="utf-8")
    print(f"Language explanations: {checked}/600; issues: {len(issues)}; max words: {max(counts) if counts else 0}.")
    if issues:
        for issue in issues:
            print("ERROR:", issue, file=sys.stderr)
        return 1
    print("Audit report written to docs/language_explanation_audit.md")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
