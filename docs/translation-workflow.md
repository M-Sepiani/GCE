# Translation workflow

The production app is local-first. All translations are bundled as JSON resources; the browser never calls Gemini or any translation service. Georgian question text, option text, official answers, and `data/explanations.json` remain source data and are not rewritten by these scripts.

## Resource layout

- `data/translations/en.json` and `fa.json` contain per-question glosses, keyed by question ID and option letter. Each record stores a source hash; file metadata records the model, generation date, prompt version, source, and text direction.
- `data/translations/fa.explanations.json` holds Persian versions of existing wrong-option explanations. It is separate from `data/explanations.json`.
- `data/translations/manual-overrides.en.json` and `manual-overrides.fa.json` are optional human-reviewed question overrides. Put only corrected fields in `translations[QUESTION_ID]`; an override for a question or option takes precedence over its generated value. Keep the generated files untouched.
- `data/translations/manual-overrides.fa.explanations.json` contains human-reviewed Persian explanation corrections keyed by question ID and option. It takes precedence over `fa.explanations.json`; both remain separate from `data/explanations.json`.
- `data/i18n/messages.en.json` and `messages.fa.json` hold translated interface, lesson, glossary, and source-title strings. `messages.fa.review.json` records automated checks.
- `data/translations/glossary.en.json` and `glossary.fa.json` are the shared terminology lists. Question glosses use literal, readable Georgian-order phrasing; Persian UI and teaching prose use natural standard Persian and Latin digits.

## Run offline generation

Set `GEMINI_API_KEY` or `GOOGLE_API_KEY` in the process environment. Never put the value in a command, file, repository setting, or browser code. `.env` and `.env.*` are ignored locally; tracked files are checked in CI by `npm run check:secrets`.

Question translation examples:

```powershell
python scripts/translate_bank.py --language en --dry-run
python scripts/translate_bank.py --language en --pilot
python scripts/translate_bank.py --language en
python scripts/translate_bank.py --language fa --dry-run
python scripts/translate_bank.py --language fa --pilot
python scripts/translate_bank.py --language fa
```

The script skips records whose source hash, model, and prompt version still match. Use `--limit N` for a small trial. Model, endpoint, batch size, rate limit, temperature, retry count, and backoff are configurable through command-line options and/or `GEMINI_MODEL`, `GEMINI_API_ENDPOINT`, `GEMINI_BATCH_SIZE`, and `GEMINI_RPM` environment variables. A dry run never sends a request.

For interface/lesson strings, first update the source inventory with `python scripts/add_lesson_messages.py`, then use `python scripts/translate_messages.py --dry-run` and `python scripts/translate_messages.py`. It supports `--model`, `--endpoint`, `--batch-size`, `--rpm`, `--limit`, `--retries`, and `--dry-run`.

To translate available wrong-option explanations without modifying their source, use `python scripts/translate_explanations.py --all-sections --dry-run` and then `python scripts/translate_explanations.py --all-sections`. The default scope remains language explanations. It supports the same environment-configured model, endpoint, batch size, and rate limit, plus `--limit` and `--dry-run`.

## Review and override

Run `python scripts/validate_translations.py` after generation; it checks every existing record and writes deterministic `.review.json` reports. Inspect those reports after each run. They flag missing or empty strings, number/date differences, placeholder changes, and retained Georgian-term differences. A flag is a request for human review, not proof the translation is wrong. Review the original Georgian and approved English source before correcting anything.

Do not hand-edit generated question or explanation translations. For a reviewed correction, add only that field to the matching manual override file; the app merges it over generated content. Explanation override entries also store the corresponding source hash. The question translator writes a separate review report and stores source hashes so changed source records are regenerated.

## Add another language

1. Add its code, display name, and `ltr`/`rtl` direction in `src/i18n.ts` `LANGUAGES`; extend `AppLanguage` through that registry.
2. Add the interface message resource and generated per-question translation file, and import the new resource in the i18n/translation loader.
3. Add a language-specific glossary and prompt/version settings to `scripts/translate_bank.py`; question/option translations must be generated from Georgian originals, not another language.
4. Add a corresponding override file and preserve the resource metadata (`language`, `direction`, model/date/prompt version/source hashes).
5. Run validators, the unit suite, a small reviewed pilot, the production build, and RTL/LTR UI checks before considering the language ready.

Machine output can be grammatically plausible while missing a legal nuance, Georgian inflection, or source-specific meaning. Question glosses are learning aids, not official interpretations; review flags and remaining visual/accessibility checks are listed in `translation-quality-report.md`.
