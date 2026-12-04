#!/usr/bin/env python3
"""Parse the three official Markdown banks and map each item to PDF pages."""
from __future__ import annotations
import hashlib, json, re
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
SECTIONS = ["history", "language", "law"]
FILES = {s: (ROOT / f"questions/markdown files/Georgian_{s.title()}.md", ROOT / f"questions/pdf files/Georgian_{s.title()}.pdf") for s in SECTIONS}
Q_PATTERNS = {
    "history": re.compile(r"^### (\d+)\. (.+)$", re.M),
    "law": re.compile(r"^## (\d+)\. (.+)$", re.M),
    "language": re.compile(r"^\*\*([IVX]+\.\d+\.\d+)\.\*\* (.+)$", re.M),
}
OPT = re.compile(r"^\s*(?:-\s*)?([აბგდ])\)\s*(.+?)\s*;?\s*$", re.M)

def norm(s: str) -> str:
    return re.sub(r"\s+", "", s).replace(";", "").replace(".", "").replace(",", "")

def main() -> None:
    manifest, dataset, keys, diffs = [], [], {}, []
    for section in SECTIONS:
        md, pdf = FILES[section]
        raw = md.read_bytes(); text = raw.decode("utf-8")
        doc = pymupdf.open(pdf)
        pages = [p.get_text() for p in doc]
        manifest += [f"| {section} | `{pdf.name}` | {len(doc)} | {hashlib.sha256(pdf.read_bytes()).hexdigest()} |", f"| {section} | `{md.name}` | {text.count(chr(10))+1} | {hashlib.sha256(raw).hexdigest()} |"]
        matches = list(Q_PATTERNS[section].finditer(text))
        for i, m in enumerate(matches):
            end = matches[i+1].start() if i+1 < len(matches) else len(text)
            block = text[m.start():end]
            num = m.group(1)
            option_start = re.search(r"(?m)^\s*(?:-\s*)?[აბგდ]\)", block)
            prompt = block[:option_start.start()] if option_start else block
            prompt_lines = prompt.splitlines()
            qtext = "\n".join(prompt_lines[1:]).strip() if len(prompt_lines) > 1 else m.group(2).strip()
            options = {label: val.strip() for label, val in OPT.findall(block)}
            # Official answer marker format varies by section; preserve only the marked letter.
            marker = None
            if section == "language":
                am = re.search(rf"(?m)^\*\*{re.escape(num)}\.?\s*-\s*([აბგდ])\)\*\*", block)
                marker = am.group(1) if am else None
            elif section == "history":
                am = re.search(r"(?m)^\*\*სწორი პასუხი(?:ა)?:\*\*\s*([აბგდ])\)", block)
                marker = am.group(1) if am else None
            else:
                am = re.search(r"(?m)^\*\*სწორი პასუხი:\s*([აბგდ])\*\*", block)
                marker = am.group(1) if am else None
            # Find a PDF page by exact question identifier, then record match quality.
            if section == "language":
                id_pattern = re.compile(rf"(?m)^\s*{re.escape(num)}\.?\s+")
            else:
                id_pattern = re.compile(rf"(?m)^\s*{re.escape(num)}\.\s+")
            page_hits = [j+1 for j, p in enumerate(pages) if id_pattern.search(p)]
            page = page_hits[0] if page_hits else None
            pdf_block = pages[page-1] if page else ""
            expected = norm(m.group(2))[:14]
            if not page or expected not in norm(pdf_block):
                diffs.append(f"{section.upper()} {num}: PDF page/question text match needs visual review (candidate page {page}).")
            dataset.append({"id": f"{ {'history':'HIST','language':'LANG','law':'LAW'}[section]}-{len([x for x in dataset if x['section']==section])+1:03}", "section": section, "number_in_source": num, "question_ka": qtext, "options_ka": options, "source_pdf": pdf.name, "source_markdown": md.name, "source_page": page, "extraction_status": "clean" if len(options) >= 2 and page else "needs_check"})
            if marker:
                keys[dataset[-1]["id"]] = {"answer": marker, "source_file": pdf.name, "source_page": page}
    (ROOT/"data").mkdir(exist_ok=True)
    (ROOT/"data/questions.json").write_text(json.dumps(dataset, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    (ROOT/"data/official_key.json").write_text(json.dumps(keys, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    (ROOT/"docs").mkdir(exist_ok=True)
    (ROOT/"docs/bank_manifest.md").write_text("# Bank manifest\n\nSHA-256 recorded from current source files.\n\n| Section | File | Pages (PDF) / lines (Markdown) | SHA-256 |\n|---|---|---:|---|\n"+"\n".join(manifest)+"\n", encoding="utf-8")
    (ROOT/"docs/markdown_vs_pdf_diff.md").write_text("# Markdown vs PDF review\n\nQuestion identifiers were searched in extracted PDF text and candidate pages recorded in `data/questions.json`. Items below require visual comparison; this automated pass does not certify verbatim equality.\n\n"+"\n".join(f"- {d}" for d in diffs)+"\n", encoding="utf-8")
    print(f"Parsed {len(dataset)} questions; official keyed answers {len(keys)}; review flags {len(diffs)}")

if __name__ == "__main__": main()
