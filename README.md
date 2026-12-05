# Georgian Citizenship Test Study App

An unofficial, browser-based study aid for the Georgian citizenship test. It is designed to help one learner prepare efficiently using the supplied examination question bank. The app is static: it has no account, server-side profile, or tracking. Study progress is saved in the current browser on the current device.

## Open the web app

Open the published GitHub Pages site:

**[https://m-sepiani.github.io/Georgian-Citizenship-Test/](https://m-sepiani.github.io/Georgian-Citizenship-Test/)**

No installation or account is needed. The site opens in a desktop or mobile browser. Progress is stored locally in that browser, so it does not automatically sync to another browser or device. Use the app's export/import controls to transfer a progress backup.

## Run the app locally

The runnable frontend and its npm scripts are currently on the `app/exam-simulator` branch. The default `main` branch contains the question-bank and project records, so clone the app branch for the steps below.

### Requirements

- Git
- Node.js 22 (the version used by the GitHub Actions workflow)
- Python 3.12

### Windows PowerShell

1. Open PowerShell and clone the app branch:

   ```powershell
   git clone --branch app/exam-simulator --single-branch https://github.com/M-Sepiani/Georgian-Citizenship-Test.git
   Set-Location Georgian-Citizenship-Test
   ```

2. Create and activate a Python environment, then install the PDF dependency used by data validation:

   ```powershell
   py -3.12 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   python -m pip install PyMuPDF
   ```

3. Install the JavaScript dependencies from the lockfile:

   ```powershell
   npm ci
   ```

4. Start the development server:

   ```powershell
   npm run dev
   ```

5. Open the local address printed by Vite. It is normally **http://localhost:5173/**.

6. To stop the server, return to PowerShell and press **Ctrl+C**.

For macOS or Linux, use the same steps with `git clone` and `npm ci`; create and activate the Python environment with:

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install PyMuPDF
```

Run the app from the repository directory using `npm run dev`, then open the local address Vite prints.

## Exam format used by the app

The owner-confirmed exam format has three sections: Georgian language, history of Georgia, and fundamentals of law. The supplied bank contains 600 multiple-choice questions, 200 in each section, with four options per question. The real exam simulator samples 10 questions from each section (30 total), in language, history, law order. It allows 20 minutes per section (60 minutes total); the learner must score at least 7 of 10 in every section to pass. Study and Practice are untimed by default.

## Study features

- Dashboard with section progress and an undetermined-answer counter.
- Paginated Study bank, with up to 10 questions per page and filters for unseen, missed, bookmarked, and undetermined questions.
- Short Course lessons, Tips and Tricks, and a mistake notebook.
- Untimed Practice sets and a Real Exam simulator with the section timers and pass threshold above.
- Result reviews that show all options and identify the learner's choice and the correct answer when determined.
- Local progress export and import.
- Light and dark themes; Georgian type is bundled with the app.

Questions shown by the app come from the supplied bank. The Georgian question and option text is kept as provided; English glosses and transliteration are learning aids and do not replace the official text.

## Answers, explanations, and uncertainty

The owner confirmed that all three supplied question banks contain marked answers and designated those markings as the app's answer baseline. History and law answers follow the marked answers in the provided official files. Georgian-language marked answers also follow the supplied files; their transcription was checked against the bank PDFs, but that does not mean every answer has received an independent linguistic review. No key is silently changed.

English reasons for incorrect Georgian-language options are AI-assisted learning explanations based on the question text, its options, the marked answer, and relevant passage context. They are not an official answer explanation key and may still contain errors. Treat them as study aids, not as a substitute for the Georgian source text or a qualified teacher's guidance.

Questions whose answer is undetermined remain in every mode, including the Real Exam. The app displays **“The answer to this question has not been determined yet.”**, does not reveal a correct answer or wrong-option explanation for that question, and counts it as ungraded. A section result can be pending when ungraded questions could affect whether the 7/10 threshold is met.

This project is an unofficial study aid. The official SDA question bank and current exam rules take precedence. Review records that need attention in `docs/needs_review.md` and `docs/answer_conflicts.md`; preserve the supplied answer baseline unless the project owner decides otherwise. See `docs/verification_report.md` for the scope and limits of answer checks.

## Data and reports

- `questions/`: the original examination PDFs and Markdown conversions. Do not edit these source files.
- `data/questions.json`: parsed question text and options.
- `data/official_key.json` and `data/answers.json`: answer letters and their source provenance.
- `data/explanations.json`: wrong-option explanations and their evidence references.
- `data/source_registry.json`: sources used by answer records, explanations, and lessons.
- `docs/`: exam facts, source manifest, answer format, differences, validation, verification, conflicts, and review records.
- `analysis/findings.md`: measured question-bank patterns and examples.
- `content/lessons.json`: short lessons linked to question IDs.

## Validate, test, and build

Run these commands from the app branch and repository root. Activate the Python environment first so that the `python` command can find PyMuPDF.

```sh
npm run validate:data
npm test
npm run build
```

`npm run build` validates the data before TypeScript compilation and the Vite production build. To regenerate the descriptive bank analysis, run:

```sh
npm run analyze:bank
```

GitHub Actions runs data validation, tests, and a production build. The Pages workflow builds the app with the repository's project path and deploys the static `dist/` output. The current published site is the URL shown at the top of this README.
