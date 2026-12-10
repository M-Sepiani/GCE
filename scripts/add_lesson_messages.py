#!/usr/bin/env python3
"""Add lesson prose and dictionary glosses to the English i18n source resource."""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESOURCE = ROOT / "data/i18n/messages.en.json"
LESSONS = ROOT / "content/lessons.json"
SOURCES = ROOT / "data/source_registry.json"
TIPS = ROOT / "src/tips.ts"

extra_ui = [
    "Unanswered", "Ungraded", "Not answered", "Correct", "Incorrect", "Exam results", "Practice results",
    "PASS", "FAIL", "RESULT PENDING", "REAL EXAM", "PRACTICE",
    "Answers and explanations appear after the exam is complete.",
    "Wrong choices show their reason immediately.", "Study the fact and source below.",
    "No source-backed explanation is available for this choice yet.",
    "Reset all local study progress?", "Local progress reset.",
    "Leaving this {mode} will end it. Continue?", "Leaving this {mode} session? Your progress is saved.", "Bookmark {id}", "{count} sourced lesson", "{count} sourced lessons",
    "SOURCED LESSON", "SOURCED LESSONS", "BANK DRILL", "dark", "light",
    "All questions", "Unseen", "Missed", "Bookmarked", "Undetermined", "Review due now",
    "No answer", "Next question", "Continue section", "real exam", "practice session",
    "Progress exported.", "Progress imported.",
    "That file is not a valid progress export. Your current progress was kept.",
    "date unavailable", "Next review {date}",
    "Hide translation", "Translate", "Translation is disabled during the timed exam.",
    "Translation unavailable.", "Translation aid", "Explanation translation",
]

def key(text):
    return "m_" + hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]

def add(messages, text):
    if isinstance(text, str) and re.search(r"[A-Za-z]{2}", text):
        messages[key(text)] = text

def main():
    resource = json.loads(RESOURCE.read_text(encoding="utf-8"))
    messages = resource["messages"]
    lessons = json.loads(LESSONS.read_text(encoding="utf-8"))["lessons"]
    for lesson in lessons:
        for field in ("title", "intro"):
            add(messages, lesson.get(field))
        for text in lesson.get("learning_goals", []):
            add(messages, text)
        for word in lesson.get("vocabulary", []):
            add(messages, word.get("english_gloss"))
        for fact in lesson.get("facts", []):
            add(messages, fact.get("text"))
            add(messages, fact.get("status"))
    for text in re.findall(r"english_gloss:\s*'([^']+)'", TIPS.read_text(encoding="utf-8-sig")):
        add(messages, text)
    for source in json.loads(SOURCES.read_text(encoding="utf-8"))["sources"]:
        add(messages, source.get("title"))
    for text in ("stem group", "stem groups"):
        add(messages, text)
    for text in extra_ui:
        add(messages, text.replace("\\-", "-"))
    resource["messages"] = dict(sorted(messages.items()))
    RESOURCE.write_text(json.dumps(resource, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Added/confirmed {len(messages)} English i18n entries, including lesson content and dynamic UI labels.")

if __name__ == "__main__":
    main()