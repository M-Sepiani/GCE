# Project Instructions

## Accuracy and source integrity
- Never invent, paraphrase, normalize, or silently repair official questions, options, or answers.
- Treat the original examination PDFs as the primary source; the Markdown files are conversions that must be checked against them.
- Preserve existing files under `questions/` byte-for-byte. Add supporting files there only when needed; never edit existing PDFs or Markdown.
- Keep Georgian text in UTF-8 and retain original numbering, punctuation, and option order.
- Record traceable source references and answer provenance. Use `null` when an answer is undetermined; never silently resolve conflicts.
- Prefer official examination documents, then official government/legal sources, then academic sources. Record version and retrieval date for changing law.

## Data and exam rules
- Validate question counts, IDs, options, answer references, provenance, and source references deterministically before relying on structured datasets.
- Do not infer the official answer key from an unverified conversion. A parser must report ambiguous or missing markers for review.
- Exam behavior must be independently checked against the specification: 10 questions per section, 20-minute section timers, and a 7/10 threshold.
- Keep random selection reproducible when a seed is supplied and prevent duplicate questions within an exam.

## Git safety
- Never force-push or delete branches you did not create.
- Do not merge Phase 2 answer verification without explicit owner approval.
- Preserve unrelated working-tree changes; inspect `git status` before and after edits.

## Testing
- Run deterministic data validation before builds and unit tests before commits.
- Run browser tests for UI changes, including Georgian rendering, keyboard access, mobile layout, timer submission, scoring, and undetermined answers.
