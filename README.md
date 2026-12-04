# Georgian Citizenship Study

An unofficial, local-first study aid for the Georgian citizenship exam. The official files in `questions/` remain the question source. History, law, and language answers are taken from the answer markings in those supplied files; the owner confirmed that all three include answers. Answer markings are the app baseline. Independent correctness review is incomplete, and records without an independent check are labeled accordingly.

## Run locally

Requirements: Node.js 20+ and Python 3 with PyMuPDF installed.

```sh
npm install
npm run dev
```

`npm run build` runs the deterministic bank validator before TypeScript compilation and the Vite build. `npm test` runs the exam-core unit tests.

## Answer handling

The app preserves the answer letters from the supplied official bank and identifies their source. It does not silently alter a file key. Keys with no independent factual review are labeled **answer under review**. If an answer is undetermined, the question remains visible in every mode, shows “The answer to this question has not been determined yet.”, and is counted as ungraded. Results use pass, fail, or pending based on the 7/10 threshold per section.

The supplied bank and SDA rules take precedence. This project is an unofficial study aid, not an official exam service. Georgian source text is kept verbatim in `data/questions.json`; English explanations and transliterations, when added, are learning aids only.

## Exam rules

The real exam mode samples 10 questions from each section, in language, history, law order, with no repeats. It uses 20 minutes per section (60 minutes total) and requires 7/10 in each section. Study and practice modes are untimed.

## Data and reports

- `data/questions.json`: parsed question text and options.
- `data/official_key.json`: marked answers and PDF provenance.
- `data/answers.json`: answer origin, status, confidence, and review notes.
- `docs/`: source manifest, answer format, and validation/verification reports.
- `analysis/findings.md`: measured first-pass bank counts.

Resolve review items by consulting the cited PDF and authoritative sources. Preserve the official key and record disagreements as conflicts. Laws and legal explanations must use current consolidated Matsne texts with retrieval dates.

## Hosting

The Vite build is static and can be hosted on GitHub Pages or another static host. GitHub Pages deployment is not configured yet. No repository settings have been changed.
