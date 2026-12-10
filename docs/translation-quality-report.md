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

- `npm run validate:data` and `npm run validate:translations`: passed structural checks; official question/answer data and the existing explanation source were not edited.
- `npm test`: passed, 20 tests across exam logic, translation display, timed exam behavior, language persistence, RTL attributes, navigation order, placeholders, and fallback behavior.
- `npm run build`: passed. Vite reports a large JavaScript chunk (about 2.14 MB uncompressed, 450 KB gzip), which is a performance warning rather than a build failure.
- Tracked-file secret scan: passed. Runtime source contains no Gemini endpoint or API-key header; the key is read only by offline scripts.
- Browser visual checks at portrait, landscape, tablet, and desktop widths were not completed. The user reports installing Playwright MCP, but this session exposes no Playwright MCP tool, the Node REPL helper fails to start because its default directory is unavailable, and the worktree has no Playwright package installed.

Machine translation may still miss context or nuance even when validators pass. Review the flagged entries before relying on them for study; Georgian remains visible alongside every question gloss.
