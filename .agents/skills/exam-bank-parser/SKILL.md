---
name: exam-bank-parser
description: Extract or audit questions from the official Georgian citizenship exam PDFs and Markdown conversions without changing source text.
---
# Exam Bank Parser

Use the official PDFs as the source of truth and the existing Markdown as a comparison target. Never generate missing content or silently repair text.

- Preserve Georgian Unicode verbatim, numbering, option order, punctuation, and explicit answer markers.
- Track the PDF page for every extracted question and compare each conversion against its PDF page.
- Require exactly 200 questions per section only when the source document confirms that count; report discrepancies instead of forcing the expected count.
- Treat uncertain OCR, merged lines, missing options, and unclear answer markers as review items.
- Do not edit the existing PDFs or Markdown files. Store derived data and reports in new files.
