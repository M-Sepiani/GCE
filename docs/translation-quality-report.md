# Translation quality report

Generated and validated on 2026-12-10 for the localization feature branch.

## Coverage and automated checks

| Resource | Coverage | Review flags |
| --- | ---: | ---: |
| English question/option translations | 600 questions | 0 |
| Persian question/option translations | 600 questions | 0 |
| Persian existing wrong-option explanations | 609 option explanations across 203 questions | 0 |
| Persian UI, lesson, glossary, and source-title messages | 277 of 277 messages | 0 placeholder/number flags |
| Human-reviewed overrides | 3 English question records, 13 Persian question records, 18 Persian explanation records | applied during validation and loading |

The review pass used visible Georgian and approved English/source explanations to resolve flagged content. Corrections live in separate manual override files and take precedence over generated records. The validator now reports zero remaining issues after including overrides. It checks source hashes, option keys, empty fields, suspicious length ratios, numeric values and dates, unmatched Georgian fragments, and explicit answer cues.

The Persian explanation resource has exactly the current 609 source option keys; the one orphaned generated key was removed. The source `data/explanations.json` is unchanged. The production data validator reports 600 questions (200 per section), four options per question, and 600/600 language explanation coverage with no source explanation audit issues.

## Reviewed pilots

- English: 20 questions selected across History, Language, and Law; approved before the full bank run. See `translation-pilot-en.md`.
- Persian question glosses: a 20-question pilot translated directly from Georgian; the user accepted its improved readable style before the full bank run. See `translation-pilot-fa.md`.
- Persian UI/content: 40 samples covering interface labels, instructions, a lesson, explanations, and legal/history prose; approved before full resource generation. See `translation-pilot-fa-ui-content.md`.
- Persian wrong-option explanations: 40 language-section explanations; approved before full generation. See `translation-pilot-fa-explanations.md`.

## Verification

- `npm run validate:data` and `npm run validate:translations`: passed on the feature snapshot; 600 questions, 600 English glosses, 600 Persian glosses, 609 Persian explanation translations, and 277 UI/content strings validated with zero translation review flags. Existing audit scripts regenerated their reports without producing tracked changes.
- `npm test`: passed, 22 tests across exam logic, translation display, timed exam behavior, language persistence, RTL attributes, navigation order, placeholders, fallback behavior, and localized glossary popups.
- `npm run build`: passed. Vite reports a large JavaScript chunk (about 2.16 MB uncompressed, 457 KB gzip), which is a performance warning rather than a build failure.
- Tracked-file secret scan: passed. Runtime source contains no Gemini endpoint or API-key header; the key is read only by offline scripts.
- Integrity check on 2026-12-10: no diffs in `data/explanations.json`, `data/questions.json`, `data/answers.json`, `data/official_key.json`, or files under `questions/`.

## Browser and suggestion follow-up (2026-12-10)

- Playwright MCP navigation to the Vite server timed out at localhost and the workspace LAN address. Local Playwright also could not reach the server because the browser/workspace socket boundary denied the connection. For visual and interaction checks, Playwright loaded a temporary file-based preview of the production build with local asset paths; no external translation or Gemini service was contacted.
- English and Persian layouts were rendered at phone portrait (390×844), phone landscape (844×390), tablet (768×1024), and desktop (1440×900). `documentElement.scrollWidth` equaled viewport width at all eight combinations. Screenshots are saved outside the repository at `C:\Users\User\.codex\visualizations\2026\12\10\01a260b8-151e-7783-83d0-d5f16d68cfb3\` (`gce-{en,fa}-{phone-portrait,phone-landscape,tablet,desktop}.png`, `gce-exam-phone.png`, and `gce-exam-score.png`).
- Screenshot inspection found that dashboard section names bypassed i18n and remained English in Persian. The dashboard now uses the existing localized message keys; a fresh Playwright assertion verified `زبان گرجی (ქართული ენა)`, `تاریخ گرجستان`, and `اصول حقوق`, and the settled Persian phone screenshot was recaptured.
- Browser interaction checks passed for the practice translation toggle; English/Persian switching and `lang`/`dir`; Settings last in both navigation orders; drawer initial focus, Shift+Tab/Tab focus wrap, Escape restoration, close button, and backdrop; default Real Exam translation block; `20:00` timer with Latin digits; opted-in Real Exam translation without answer status or explanations; and a full 30-question run that scored 10/10 in all three sections. Exam-page console errors: 0.
- `data/answers.json` has 600 `official_baseline` entries and zero null `correct` values, so the answer-not-determined notice has no live question to verify in the browser. The answer-hidden check covered the exam screen before results; detailed answer review appears only after completing the exam as designed. No horizontal overflow was found, but visual inspection remains limited to captured file-based preview screenshots.
- Tap-a-word glosses now cover six exact Georgian question words (`რა`, `ვინ`, `სად`, `როგორ`, `რატომ`, `როდის`) in question and option source text. Each is a native keyboard/touch button with a localized popup, expanded state, accessible description, visible focus, and Escape dismissal. Unmatched words remain plain text with no warning or empty popup; inflected forms are not guessed. A unit test verifies the English lookup, unmatched-word fallback, and Escape behavior; Persian rendering uses each entry's reviewed Persian meaning.
- The entries are recorded with direct source URLs in `data/translations/glossary.ka.json`. Meanings were checked against Dictionary.ge entries for [what](https://dictionary.ge/en/word/what/), [who](https://dictionary.ge/en/word/who%C2%B9/), [where](https://dictionary.ge/en/word/where%2BI/), [how](https://dictionary.ge/ka/word/how%C2%B9/), [why](https://dictionary.ge/en/word/why/), and [when](https://dictionary.ge/en/word/when%2BII/). The Lexicography Centre of Ilia State University lists Dictionary.ge among its digital dictionary resources: https://lexicography.iliauni.edu.ge/en/digital-resources/ .
- Audio pronunciation was prototyped with the browser Speech Synthesis API, but the browser exposed only local `en-US` voices, so the Georgian controls could not be used. At the user's request, the voice controls and speech-synthesis code have now been removed from the translation aid. RHVoice is a free/open-source offline synthesizer with Georgian in its supported language list and a Windows SAPI 5 Natia voice ([supported languages](https://rhvoice.org/languages/), [Windows installation](https://rhvoice.org/installation/), [voice packages](https://github.com/RHVoice/RHVoice/blob/master/doc/en/Binaries.md)); it is not installed here and has not been verified in the app. No speech or translation service is called by the app.
- Georgian source text inside translated question rows carries `lang="ka"` and `dir="ltr"`; the translation panel carries the selected language and RTL direction in Persian. The Persian exam timer retained Latin digits.

## Live GitHub Pages verification (2026-12-10, commit `94a7adf`)

- The live app is [https://m-sepiani.github.io/GCE/](https://m-sepiani.github.io/GCE/). The GitHub Pages deployment and both validation runs completed successfully after retrying a transient artifact-discovery failure in the first deploy attempt.
- Playwright loaded the live app with the expected title and dashboard/question-bank content. No browser console errors or warnings were reported.
- English and Persian were checked at phone portrait (390×844), phone landscape (844×390), tablet (768×1024), and desktop (1440×900). All eight viewport/language combinations had no horizontal overflow. Settings remained the final navigation item. Screenshots are saved outside the repository in `C:\Users\User\.codex\visualizations\2026\12\10\01a260b8-151e-7783-83d0-d5f16d68cfb3\` as `phone-portrait-{en,fa}.png`, `phone-landscape-{en,fa}.png`, `tablet-{en,fa}.png`, `desktop-{en,fa}.png`, `glossary-desktop-en.png`, `glossary-phone-fa.png`, and `focus-after-close.png`.
- Persian switching set the document language to `fa` and direction to RTL. The Georgian question stayed `lang="ka"`/LTR beside the Persian gloss. Persian page and timer values used Latin digits (for example `20` and `19:55`).
- The mobile drawer opened with focus on its close button. Tab and Shift+Tab stayed within the drawer; Escape returned focus to the visible menu button. The close button now does the same. The change is in `src/App.tsx`.
- A Persian exam started with translation disabled by default; the active timed screen showed the Latin-digit timer, no answer key, and a notice that answers and explanations appear after the exam. The same disabled/hidden state was confirmed in English. A temporary verification exam was exited without submitting answers.
- Tapping the reviewed Georgian word `სად` showed its sourced “where” glossary meaning; Enter opened it for keyboard users, `aria-expanded`/`aria-describedby` reflected the popup, and Escape dismissed it. Existing unit coverage verifies the quiet fallback for words without entries.
- The browser exposed only local `en-US` speech voices and no Georgian voice. The unusable pronunciation controls and their unavailable-status message have been removed from the translation aid; RHVoice remains a possible offline install for a later device check.
- The Playwright MCP browser could not reach the local Vite server: navigation to `127.0.0.1:5173` timed out, and a same-host HTTP request was denied by sandbox socket permissions. Live Pages checks above used the Playwright MCP integration; local build and unit checks covered the source fix.
- After the focus and translation-aid updates, data validation, translation validation, all 22 unit tests, production build, and tracked secret scan passed. `data/questions.json`, `data/answers.json`, `data/explanations.json`, `data/official_key.json`, and files under `questions/` were unchanged.

## Translation aid simplification (2026-12-10)

- Clicking **Translate** opens only the current Georgian question, its options, and the reviewed English or Persian inline translations. The aid no longer adds translated explanations or voice playback controls. The reviewed word glossary remains available on matching Georgian words.
- The browser speech API code, disabled speaker buttons, missing-voice status message, and unused message translations were removed. The active timed-exam translation block remains unchanged.

Machine translation may still miss context or nuance even when validators pass. Review the flagged entries before relying on them for study; Georgian remains visible alongside every question gloss.
