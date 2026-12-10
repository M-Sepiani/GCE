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
- `npm test`: passed, 23 tests across exam logic, translation display, timed exam behavior, language persistence, RTL attributes, navigation order, placeholders, fallback behavior, localized glossary popups, and mocked local-voice playback.
- `npm run build`: passed. Vite reports a large JavaScript chunk (about 2.16 MB uncompressed, 457 KB gzip), which is a performance warning rather than a build failure.
- Tracked-file secret scan: passed. Runtime source contains no Gemini endpoint or API-key header; the key is read only by offline scripts.
- Integrity check on 2026-12-10: no diffs in `data/explanations.json`, `data/questions.json`, `data/answers.json`, `data/official_key.json`, or files under `questions/`.

## Browser and suggestion follow-up (2026-12-10)

- Playwright MCP is exposed in this session, but navigation to the feature checkout's Vite server timed out at both `http://127.0.0.1:5173/` and `http://192.168.146.240:5173/`, even while Vite reported listening on `0.0.0.0`. The Windows Chrome session also reported `ERR_CONNECTION_TIMED_OUT` for both addresses. This points to browser/workspace network isolation; it is not evidence that the page rendered correctly.
- As a fallback explicitly allowed by the task, Computer Use inspected the Windows Chrome page. It showed only the connection error, so no page-level visual, accessibility, interaction, console, overflow, or screenshot checks were completed. Phone portrait, phone landscape, tablet, and desktop remain unchecked.
- Tap-a-word glosses now cover six exact Georgian question words (`რა`, `ვინ`, `სად`, `როგორ`, `რატომ`, `როდის`) in question and option source text. Each is a native keyboard/touch button with a localized popup, expanded state, accessible description, visible focus, and Escape dismissal. Unmatched words remain plain text with no warning or empty popup; inflected forms are not guessed. A unit test verifies the English lookup, unmatched-word fallback, and Escape behavior; Persian rendering uses each entry's reviewed Persian meaning.
- The entries are recorded with direct source URLs in `data/translations/glossary.ka.json`. Meanings were checked against Dictionary.ge entries for [what](https://dictionary.ge/en/word/what/), [who](https://dictionary.ge/en/word/who%C2%B9/), [where](https://dictionary.ge/en/word/where%2BI/), [how](https://dictionary.ge/ka/word/how%C2%B9/), [why](https://dictionary.ge/en/word/why/), and [when](https://dictionary.ge/en/word/when%2BII/). The Lexicography Centre of Ilia State University lists Dictionary.ge among its digital dictionary resources: https://lexicography.iliauni.edu.ge/en/digital-resources/ .
- Audio pronunciation is implemented using the browser Speech Synthesis API, but the code selects only a Georgian voice marked `localService`; it never falls back to a network voice. The speaker control is disabled and a localized status is shown when the browser exposes no local Georgian voice. A mocked test verifies selection, Georgian utterance text, rate, cancellation, and playback invocation. Real playback remains unverified: Windows `System.Speech` listed only Microsoft Zira (`en-US`), and headless Chrome returned no speech voices. RHVoice is a free/open-source offline synthesizer with Georgian in its supported language list and a Windows SAPI 5 Natia voice ([supported languages](https://rhvoice.org/languages/), [Windows installation](https://rhvoice.org/installation/), [voice packages](https://github.com/RHVoice/RHVoice/blob/master/doc/en/Binaries.md)). It has not been installed on this machine, so the app/browser's exposure of that voice and its pronunciation quality still need a real-device check. No online speech or translation service is called.
- Exam translation, answer-hiding, drawer focus/Escape behavior, settings navigation position, answer-not-determined labels, Georgian/Persian mixing, Latin digits, timers, scores, and responsive layouts were not browser-verified in this run. Local Playwright launches Chrome, but attempts to access the workspace's Vite server fail with `ERR_NETWORK_ACCESS_DENIED`/`ERR_CONNECTION_TIMED_OUT`; the exposed Playwright MCP browser also times out. Computer Use Chrome sees the same timeout. Existing unit tests cover only the behaviors named in their test suite and do not replace these browser checks. No screenshots were captured.

Machine translation may still miss context or nuance even when validators pass. Review the flagged entries before relying on them for study; Georgian remains visible alongside every question gloss.
