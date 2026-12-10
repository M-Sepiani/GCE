# Georgian Citizenship Study

An unofficial, local-first study aid for the Georgian citizenship exam. The official files in `questions/` remain the question source. History, law, and language answers are taken from the answer markings in those supplied files; the owner confirmed that all three include answers. The app preserves the answer markings from those files as its answer baseline.

## Run locally

Requirements: Node.js 20+ and Python 3 with PyMuPDF installed.

```sh
npm install
npm run dev
```

`npm run validate:data` validates the question bank and answer provenance, regenerates the explanation coverage and language explanation audit, and enforces the 50-word language limit. `npm run validate:translations` checks all generated language resources, source hashes, option keys, numbers, placeholders, length ratios, and possible answer cues. `npm run build` runs those checks before TypeScript compilation and the Vite build. `npm test` runs the exam-core unit tests. `npm run analyze:bank` regenerates the descriptive analysis report.

## Answer handling

The app preserves the answer letters from the supplied official bank and identifies their source. It does not silently alter a file key. Questions retain the answer marking provided in the source files. If an answer is undetermined, the question remains visible in every mode, shows “The answer to this question has not been determined yet.”, and is counted as ungraded. Results use pass, fail, or pending based on the 7/10 threshold per section.

The supplied bank and SDA rules take precedence. This project is an unofficial study aid, not an official exam service. Georgian source text is kept verbatim in `data/questions.json`. English explanations and transliterations are learning aids only.

## Available study tools

The app includes the dashboard, question bank, short bank-only section drills, measured answer-position summaries, a Leitner-scheduled mistake notebook, progress backup/import, untimed practice sets of 10, 20, or all 200 questions, and the timed Real Exam simulator. Practice and exam runs use a seeded sample; the seed is shown on the results screen. Question-bank, notebook, and final-review lists show at most 10 questions per page. Practice and the live exam show one question at a time.

The Course screen contains two source-backed Georgian-language lessons (alphabet/romanization and common question words), one source-backed History lesson about Dmanisi, and one source-backed LAW-001 fact lesson. Romanization and dictionary glosses are labelled learning aids. Each lesson knowledge check contains at most 10 linked bank questions. The Tips screen shows measured answer positions plus common question-word templates and frequent language words. Position counts are descriptive, not a guessing strategy. All 600 wrong-option explanations for the language section are present; they are AI-assisted learning aids based on the question wording, options, marked answer, and passage context, and each is limited to 50 words. Their explanations are not an official grammar key and retain residual risk. See `docs/language_explanation_audit.md` and `docs/explanation_coverage.md`; history and law explanation coverage is still incomplete. Topic quizzes, optional practice timers, option shuffling, and a complete A2 curriculum remain unfinished.

## Exam rules

The real exam mode samples 10 questions from each section, in language, history, law order, with no repeats. It uses 20 minutes per section (60 minutes total) and requires 7/10 in each section. Study and practice modes are untimed.

## Data and reports

- `data/questions.json`: parsed question text and options.
- `data/official_key.json`: marked answers and PDF provenance.
- `data/answers.json`: answer letters from the supplied files with PDF provenance and `official_baseline` status.
- `data/explanations.json`: wrong-option explanations and their source locators; language coverage and limits are in `docs/language_explanation_audit.md`, and remaining gaps are in `docs/explanation_coverage.md`.
- `data/source_registry.json`: the exam bank and authoritative sources used by answer records and explanations.
- `docs/`: source manifest, answer format, and validation/verification reports.
- `analysis/findings.md`: reproducible counts from `scripts/analyze_bank.py`; literal substring and surface-form counts are not semantic or grammatical classifications.

The supplied answer markings are the baseline and are preserved verbatim. Missing explanations are left visibly unavailable rather than filled with guesses. Language explanations are AI-assisted, reviewed against the bank item, and may still contain errors; the owner-provided marked answer remains the baseline. Laws and legal explanations use current consolidated Matsne texts with retrieval dates.

## Hosting

The Vite build is static and can be hosted on GitHub Pages or another static host. `.github/workflows/pages.yml` validates and builds the app with the repository path, then deploys only the `dist/` output after pushes to `main` or a manual workflow run. GitHub Pages is not enabled for this repository yet. A repository admin must set the Pages publishing source to **GitHub Actions** before deployment can succeed. The repository is currently private; GitHub Pages availability for private repositories depends on the account or organization plan, and a published Pages site is public on the internet. Repository settings and visibility have not been changed. See [GitHub's Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). GitHub Actions also runs data validation, unit tests, and the production build on pushes and pull requests.

## Persian and question translations

English and Persian question glosses are separate from the official Georgian bank. Persian interface and lesson content use right-to-left layout, Vazirmatn, and Latin digits. Translation generation runs offline from scripts with keys read only from the process environment; the app makes no Gemini calls. See [the translation workflow](docs/translation-workflow.md) and [the quality report](docs/translation-quality-report.md).
