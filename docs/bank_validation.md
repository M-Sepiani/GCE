# Bank validation

Validation date: 2026-12-04. Sources are the current files listed in `bank_manifest.md`.

- Markdown structural parser: **passed**; History 200, Language 200, Law 200.
- Parsed question dataset: **600** entries; 200 per section.
- Parsed options: four per question in all sections (A-D represented by Georgian labels ა-დ).
- Parsed official keys: 600 total after the project owner's correction that the Language PDF and Markdown also contain answers.
- Page mapping: every parsed item has a candidate PDF page, selected by complete question identifier at the start of an extracted text line.
- Text comparison: deterministic validation compared all four options for all 600 questions against the matching PDF question block and passed. Question headings and candidate page mappings were found for every record. This checks extracted PDF text; it does not certify every glyph or layout visually.
- Rendered PDF spot check: seed `42`, one selected question per section. The selected identifiers and candidate pages were visually inspected: `HIST-164` (PDF page 43), `LANG-029` (PDF page 6), and `LAW-007` (PDF page 3). The question text and visible answer marking were consistent in the inspected regions. The Law sample question continues past the bottom of its candidate page, so its options/answer appear on the following page; page mapping records the start page.
- Deterministic validation (`scripts/validate_bank.py`): passed JSON syntax, section counts, unique IDs, four non-empty options, source references, complete key coverage, answer-option references, answer provenance, PDF key markers, and all option strings against PDF question blocks. Exact complete-question duplicates are checked as prompt plus ordered options.

## Repeated-stem audit follow-up

`analysis/findings.md` reports **225 exact stem pairs** with different option sets: Language has one repeated stem across 20 items (190 pairs), History has one pair, and Law has five repeated-stem groups containing 19 items (34 pairs). Seven additional pairs match after normalizing punctuation and spacing. The Language examples LANG-081/082/083 were checked against both the page 16 PDF text and the matching Markdown blocks; the stem is identical and the options differ. The project owner confirmed that repeated stems are permitted when options differ. The validator therefore rejects duplicate complete questions (stem plus ordered options), while the repeated-stem counts remain an audit finding. The question source text has not been changed.
