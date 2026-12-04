#!/usr/bin/env python3
"""Structural audit for the three official Georgian citizenship Markdown banks.

This checks source structure only; it does not repair or normalize source text.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "history": ROOT / "questions/markdown files/Georgian_History.md",
    "language": ROOT / "questions/markdown files/Georgian_Language.md",
    "law": ROOT / "questions/markdown files/Georgian_Law.md",
}
GEORGIAN = r"[\u10A0-\u10FF]"
HISTORY_Q = re.compile(r"^###\s+(\d+)\.\s+(.+)$", re.M)
LAW_Q = re.compile(r"^##\s+(\d+)\.\s+(.+)$", re.M)
LANG_Q = re.compile(r"^\*\*([IVX]+\.\d+\.\d+)\.\*\*\s*(.+)$", re.M)
OPTION = re.compile(rf"^\s*(?:-\s*)?({GEORGIAN})\)\s+(.+?)\s*;?\s*$", re.M)
ANSWER = re.compile(rf"^\*\*[^*]*პასუხია:\*\*\s*({GEORGIAN})\)", re.M)
HISTORY_ANSWER_ALT = re.compile(rf"^\*\*[^*]*პასუხი:\*\*\s*({GEORGIAN})\)", re.M)
LAW_ANSWER = re.compile(rf"^\*\*[^*]*პასუხი:\s*({GEORGIAN})\*\*\s*$", re.M)
LANG_ANSWER = re.compile(rf"^\*\*([IVX]+\.\d+\.\d+)\.?\s*-\s*({GEORGIAN})\)\*\*\s*$", re.M)

def inspect(section: str, path: Path) -> tuple[int, list[str]]:
    if not path.is_file():
        return 0, [f"{path.relative_to(ROOT)}: missing file"]
    text = path.read_text(encoding="utf-8")
    q_re = {"history": HISTORY_Q, "language": LANG_Q, "law": LAW_Q}[section]
    matches = list(q_re.finditer(text))
    errors: list[str] = []
    if len(matches) != 200:
        errors.append(f"{section}: found {len(matches)} questions; expected 200")
    for i, match in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        block = text[match.start():end]
        opts = OPTION.findall(block)
        labels = [x[0] for x in opts]
        if len(opts) < 2 or len(set(labels)) != len(labels):
            errors.append(f"{section} {match.group(1)}: missing or duplicate option labels")
        if section == "language":
            answers = [m for m in LANG_ANSWER.finditer(block) if m.group(1) == match.group(1)]
            if len(answers) != 1:
                errors.append(f"language {match.group(1)}: expected one keyed marker, found {len(answers)}")
            elif answers[0].group(2) not in labels:
                errors.append(f"language {match.group(1)}: key has no matching option")
        else:
            answers = (ANSWER.findall(block) + HISTORY_ANSWER_ALT.findall(block)) if section == "history" else LAW_ANSWER.findall(block)
            if len(answers) != 1:
                errors.append(f"{section} {match.group(1)}: expected one answer marker, found {len(answers)}")
            elif answers[0] not in labels:
                errors.append(f"{section} {match.group(1)}: key has no matching option")
    return len(matches), errors

def main() -> int:
    counts = {}
    errors = []
    for section, path in SOURCES.items():
        counts[section], issues = inspect(section, path)
        errors.extend(issues)
    print("Question counts:", ", ".join(f"{k}={v}" for k, v in counts.items()))
    if errors:
        print("Structural issues:\n" + "\n".join(f"- {e}" for e in errors))
        return 1
    print("All Markdown banks have 200 structurally valid questions and explicit answers.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
