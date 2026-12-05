# Wrong-option explanation generation plan

## Objective and current state

Create a short, specific, English explanation for every incorrect option in the 600-question bank (1,800 options), preserve every marked answer, and show the reason immediately after a wrong selection. Explanations are learning aids; the answer key remains the marking in the owner-designated PDFs.

Current coverage is 609 of 1,800 wrong-option slots. The Georgian-language section is complete at 600/600; history and law have 9/1,200 explanations and remain incomplete. The language reasons were drafted with Gemini after owner authorization, then reviewed and edited against the item wording, options, marked answer, and passage context. They are learning aids with residual risk, not an official grammar key. `npm run validate:data` checks the bank, explanation mirrors, all 600 language slots, and the 50-word limit. See `docs/language_explanation_audit.md` for the completion audit.

## Source and generation rules

1. Freeze `data/official_key.json` and the `correct` field in `data/answers.json`. The generator receives the marked answer as context and has no command that writes either file.
2. Resolve a source before drafting. For law, use current consolidated texts from Matsne and record the article and retrieval date. For history, use official museum, archive, or academic sources. For Georgian language, use academic grammar, standard dictionaries, or a corpus and record the grammatical rule or entry. Add every source to `data/source_registry.json` before it is eligible for a draft.
3. Generate in small batches grouped by source/topic, with at most five questions per request. Supply the original Georgian question and options verbatim, the fixed marked answer, and the relevant source excerpt or exact registered source locator. For the completed language batch, the exact exam item and any included reading passage supplied the context for reasons.
4. Require one or two plain-English sentences per wrong option. The reason must name the fact, location, date, grammatical role, case, or usage that makes that distractor wrong. A reason may not say only that the official key marks another choice.
5. Require a source-registry ID and precise locator for each batch. If the source does not establish a specific reason, leave that option without a reason and record it in `docs/needs_review.md`; do not ask the model to guess.
6. Validate structure and coverage mechanically: every non-correct option gets exactly one non-empty reason or an explicit unresolved status; correct options never get a wrong-option explanation; IDs and option labels must match the bank; source IDs must exist; official-key letters and question strings must remain unchanged.
7. Check generated claims against the cited source text before promotion. Reject citation mismatch, ambiguity, two defensible answers, outdated law, or a reason that does not distinguish the selected distractor. Keep a log of rejected or unresolved items and the exact missing source needed.
8. Promote only source-checked records into `data/explanations.json`; retain per-question source and locator. The app displays the selected option's reason and its source. If no approved reason exists, it shows the existing explicit “No source-backed explanation is available for this choice yet.” message.
9. Run `npm run validate:data`, `npm test`, `npm run build`, and the wrong-answer browser flow after each batch. Update `docs/explanation_coverage.md` from the audit script and commit/push each completed section or topic batch.

## Work order

1. **Law:** group questions by constitutional chapter/article and other named law. Check the bank's apparent legal version against current Matsne text; preserve the bank's answer marking even where the text changed, and flag historical-version mismatches instead of rewriting the key.
2. **History:** group by person, place, event, and era; use official museum/archive pages or academic publications. A single verified fact may explain several distractors, but each option's sentence must name its own incorrect alternative.
3. **Language:** group by grammar rule and stem type. Record a named rule or dictionary/corpus locator; treat reading-comprehension and usage items separately. Do not infer the meaning of a distractor solely from its option label.
4. Re-run the coverage audit, review all unresolved items, then check every available explanation in Study, Practice, Real Exam, and final review.

## Generation tooling and API-key status

`scripts/generate_explanation_batch.py` accepts at most five bank question IDs and a UTF-8 excerpt from an already registered source. It checks the source ID, verbatim question/options, and official key before calling Gemini 3.5 Flash-Lite. It writes only to the ignored `data/explanation_drafts/` directory, never to the key or approved explanation files. Its draft still needs source checking and promotion. `GEMINI_API_KEY` stays in the environment and is never written to the repo.

The installed Gemini CLI defaults to models that return HTTP 403 for this API key. A direct text-only Gemini 3.5 Flash-Lite request succeeds. Google Search grounding returned HTTP 429 (“exceeded your current quota”), so the generator does not request search grounding; provide a retrieved source excerpt instead. Gemini 2.5 Flash is no longer available to this key. No billing or quota settings were changed. The static app never calls Gemini and contains no API key.

## Deployment

After the source-backed batch and UI checks pass, deploy the static `dist/` output through `.github/workflows/pages.yml`. The workflow runs on pushes to the default branch (`main`) and supports manual dispatch. The repository currently reports Pages disabled and is private. A repository admin must select **Settings → Pages → Build and deployment → Source: GitHub Actions**; private-repository Pages eligibility depends on the account or organization plan. The published site is public. Repository settings and visibility have not been changed. Confirm a successful deployment run and its published URL before calling deployment complete.
