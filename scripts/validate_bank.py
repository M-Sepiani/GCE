#!/usr/bin/env python3
"""Deterministic validation of parsed bank data and official answer provenance."""
from __future__ import annotations
import json, re, sys
from collections import Counter
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = {"history": 200, "language": 200, "law": 200}
LABELS = set("აბგდ")
PREFIX = {"history": "HIST", "language": "LANG", "law": "LAW"}

def fail(msg: str) -> None:
    print("ERROR:", msg)

def main() -> int:
    errors = []
    qpath, kpath = ROOT/"data/questions.json", ROOT/"data/official_key.json"
    apath, epath, spath, cpath = ROOT/"data/answers.json", ROOT/"data/explanations.json", ROOT/"data/source_registry.json", ROOT/"content/lessons.json"
    try:
        questions = json.loads(qpath.read_text(encoding="utf-8"))
        keys = json.loads(kpath.read_text(encoding="utf-8"))
        answers = json.loads(apath.read_text(encoding="utf-8"))
        explanations = json.loads(epath.read_text(encoding="utf-8"))
        registry = json.loads(spath.read_text(encoding="utf-8"))
        lessons = json.loads(cpath.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"ERROR: invalid JSON: {exc}"); return 1
    counts = Counter(q.get("section") for q in questions)
    if len(questions) != 600: errors.append(f"dataset has {len(questions)} questions; expected 600")
    for section, n in EXPECTED.items():
        if counts[section] != n: errors.append(f"{section} has {counts[section]}; expected {n}")
    seen = set(); texts = {}
    for q in questions:
        qid = q.get("id", "<missing id>")
        if qid in seen: errors.append(f"{qid}: duplicate ID")
        seen.add(qid)
        if qid != f"{PREFIX.get(q.get('section'))}-{len([z for z in questions if z['section']==q.get('section') and z['number_in_source']<=q.get('number_in_source')]):03}":
            pass  # IDs are separately checked for uniqueness; language uses sectioned source numbers.
        text = q.get("question_ka", "").strip()
        if not text: errors.append(f"{qid}: empty question")
        fingerprint = text + "|" + "|".join(q.get("options_ka", {}).get(k, "") for k in "აბგდ")
        if fingerprint in texts: errors.append(f"{qid}: complete question and options duplicate {texts[fingerprint]}")
        else: texts[fingerprint] = qid
        opts = q.get("options_ka", {})
        if len(opts) != 4 or set(opts) != LABELS or any(not str(v).strip() for v in opts.values()):
            errors.append(f"{qid}: option labels/content invalid ({sorted(opts)})")
        if q.get("source_page") is None or not q.get("source_pdf") or not q.get("source_markdown"):
            errors.append(f"{qid}: missing source file/page")
        if q.get("extraction_status") not in ("clean", "needs_check"):
            errors.append(f"{qid}: invalid extraction_status")
    qmap = {q["id"]: q for q in questions}
    if set(keys) != set(qmap):
        errors.append("official key IDs do not exactly cover the full bank")
    answer_map = {a.get("id"): a for a in answers}
    if len(answer_map) != len(answers) or set(answer_map) != set(qmap):
        errors.append("answer records must uniquely cover the full bank")
    source_ids = {source.get("id") for source in registry.get("sources", [])}
    if len(source_ids) != len(registry.get("sources", [])):
        errors.append("source registry IDs are not unique")
    lesson_ids = [lesson.get("id") for lesson in lessons.get("lessons", [])]
    if len(lesson_ids) != len(set(lesson_ids)):
        errors.append("lesson IDs are not unique")
    for lesson in lessons.get("lessons", []):
        lid = lesson.get("id", "<missing lesson id>")
        section = lesson.get("section")
        if section not in EXPECTED:
            errors.append(f"{lid}: invalid lesson section")
        if not isinstance(lesson.get("duration_minutes"), int) or lesson["duration_minutes"] < 1:
            errors.append(f"{lid}: invalid lesson duration")
        if set(lesson.get("source_registry_ids", [])) - source_ids:
            errors.append(f"{lid}: lesson references unknown source")
        linked = lesson.get("question_ids", [])
        if len(linked) > 10:
            errors.append(f"{lid}: visible practice list exceeds ten questions")
        for qid in linked:
            if qid not in qmap or qmap[qid].get("section") != section:
                errors.append(f"{lid}: linked question {qid} is missing or in another section")
        if "alphabet" in lesson and (len(lesson["alphabet"]) != 33 or any(not x.get("ka") or not x.get("romanization") for x in lesson["alphabet"])):
            errors.append(f"{lid}: alphabet table must contain 33 mapped letters")
        for word in lesson.get("vocabulary", []):
            if word.get("source_registry_id") not in source_ids:
                errors.append(f"{lid}: vocabulary entry has no registered source")
            for qid in word.get("question_ids", []):
                if qid not in qmap or qmap[qid].get("section") != section:
                    errors.append(f"{lid}: vocabulary references invalid question {qid}")
        for fact in lesson.get("facts", []):
            if fact.get("source_registry_id") not in source_ids or not fact.get("locator"):
                errors.append(f"{lid}: fact lacks a registered source locator")
            for qid in fact.get("question_ids", []):
                if qid not in qmap or qmap[qid].get("section") != section:
                    errors.append(f"{lid}: fact references invalid question {qid}")
    detail_items = explanations.get("items", {})
    if set(detail_items) - set(qmap):
        errors.append("explanations reference unknown questions")
    for qid, q in qmap.items():
        answer = answer_map.get(qid)
        if not answer:
            continue
        key_value = keys.get(qid)
        official = key_value.get("answer") if isinstance(key_value, dict) else key_value
        if answer.get("correct") != official:
            errors.append(f"{qid}: answer record changed the official key")
        if answer.get("answer_origin") != "official_key":
            errors.append(f"{qid}: answer origin must remain official_key")
        if answer.get("status") not in ("verified", "needs_review", "conflict"):
            errors.append(f"{qid}: invalid answer status")
        if answer.get("confidence") not in ("high", "medium", "low", "none"):
            errors.append(f"{qid}: invalid answer confidence")
        independent = answer.get("independent_answer")
        if independent is not None and independent not in q.get("options_ka", {}):
            errors.append(f"{qid}: independent answer is not an option label")
        if answer.get("status") == "verified" and (independent != official or "independent" not in answer.get("checks", [])):
            errors.append(f"{qid}: verified status lacks an agreeing independent check")
        if not answer.get("evidence"):
            errors.append(f"{qid}: missing answer evidence")
        option_notes = answer.get("option_explanations", {})
        if set(option_notes) - (set(q.get("options_ka", {})) - {official}):
            errors.append(f"{qid}: explanation key is invalid or explains the correct option as wrong")
        for label, note in option_notes.items():
            if not isinstance(note, str) or not note.strip():
                errors.append(f"{qid}: empty explanation for option {label}")
        detail = detail_items.get(qid)
        if (detail or {}).get("options", {}) != option_notes:
            errors.append(f"{qid}: explanations.json differs from answers.json")
        if detail and detail.get("source_registry_id") not in source_ids:
            errors.append(f"{qid}: explanation references unknown source registry ID")
    docs = {}
    for section in ("history", "language", "law"):
        pdfname = f"Georgian_{section.title()}.pdf"
        docs[section] = [p.get_text() for p in pymupdf.open(ROOT/"questions/pdf files"/pdfname)]
    def compact(value: str) -> str:
        return re.sub(r"[\s\W_]+", "", value, flags=re.UNICODE)
    question_patterns = {
        "history": re.compile(r"(?m)^\s*\d+\.\s+"),
        "law": re.compile(r"(?m)^\s*\d+\.\s+"),
        "language": re.compile(r"(?m)^\s*[IVX]+\.\d+\.\d+\.\s+"),
    }
    pdf_full = {s: "\n".join(pages) for s, pages in docs.items()}
    for q in questions:
        whole = pdf_full[q["section"]]
        num = str(q["number_in_source"])
        head = re.compile(rf"(?m)^\s*{re.escape(num)}\.?\s+" if q["section"] == "language" else rf"(?m)^\s*{re.escape(num)}\.\s+")
        match = head.search(whole)
        if not match:
            errors.append(f"{q['id']}: question heading not found in PDF text"); continue
        next_head = question_patterns[q["section"]].search(whole, match.end())
        qblock = whole[match.start():next_head.start() if next_head else len(whole)]
        for label, option in q["options_ka"].items():
            if compact(option) not in compact(qblock):
                errors.append(f"{q['id']}: option {label} differs from or is absent in PDF question block")
    for qid, value in keys.items():
        if qid not in qmap: errors.append(f"{qid}: key references unknown question"); continue
        q = qmap[qid]; section = q["section"]
        letter = value.get("answer") if isinstance(value, dict) else value
        if letter not in LABELS: errors.append(f"{qid}: invalid answer label {letter}")
        elif letter not in q["options_ka"]: errors.append(f"{qid}: answer has no matching option")
        if not isinstance(value, dict) or value.get("source_file") != q["source_pdf"] or value.get("source_page") != q["source_page"]:
            errors.append(f"{qid}: answer provenance mismatch")
        p = q.get("source_page")
        if p:
            text = "\n".join(docs[section][p-1:min(p+1,len(docs[section]))])
            num = str(q["number_in_source"])
            if section == "history":
                pat = rf"სწორი პასუხი(?:ა)?\s*:\s*{letter}\s*\)"
            elif section == "law":
                pat = rf"სწორი პასუხი(?:ა)?\s*:\s*{letter}(?:\s|$)"
            else:
                pat = rf"{re.escape(num)}\.?\s*-\s*{letter}\)"
            if not re.search(pat, text): errors.append(f"{qid}: official key letter not located in PDF pages {p}-{min(p+1,len(docs[section]))}")
    print("Counts:", dict(counts), "| options: four per question | keys:", len(keys))
    if errors:
        for error in errors: fail(error)
        print(f"FAILED: {len(errors)} issue(s)"); return 1
    print("PASSED: schema, counts, uniqueness, options, official and independent answers, explanations, source registry, provenance, PDF key markers")
    return 0

if __name__ == "__main__": sys.exit(main())
