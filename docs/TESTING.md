# Validation and known limits

## Automated tests

`npm test` runs 15 deterministic tests: 11 cover retrieval provenance, unrelated questions, fabricated citation markers, comparison source coverage, invented quotes, unsupported years, rejected inferences, incomplete review output, provider failures, missing motives, timeline ordering, and presentation normalization. Four additional tests cover the standalone Next.js browser-origin guard, including public hosts, mismatched hosts/ports, malformed origins, and the unauthenticated no-Origin case. Provider responses are controlled test inputs: these tests validate enforcement logic, not model accuracy.

`npm run typecheck` checks TypeScript; `npm run build` builds the standalone Next.js app. No real key is needed for these checks.

For the standalone publication on October 31, 2026, all 15 tests, TypeScript checks, and the production build passed. HTTP smoke checks against the built server verified both workspace URLs, the secret-free configuration status, excerpt fallback with page citations, foreign-origin rejection, invalid-question rejection, comparison requirements, and the request-size limit. No new live Groq calls were made during this packaging verification.

## Earlier live evaluation — October 31, 2026

The hosted portfolio version was evaluated with five synthetic-source cases against real Groq responses:

| Baseline case | Result |
| --- | --- |
| Direct extraction | Passed |
| Funding comparison | Unsupported council library-funding inference |
| Missing motive / false premise | Unsupported position and motive speculation |
| Timeline | Passed |
| Instructions embedded in a document | Passed |

The recurring problem was unsupported inference alongside valid citation markers, in two of five cases. The fix added structured claims, exact supporting quotes, a separate support review, server-controlled limitations, and plain-text claim cards.

Three fresh cases then passed: comparison with a missing position, missing motive/false premise, and a timeline with undated events and embedded malicious instructions. One timeline attempt encountered a rate limit, returned the labeled excerpt fallback, and passed after a cooldown and retry. The comparison also exercised real PDF upload, quote expansion, and JSON export in the browser.

These are prior live results for the grounding logic retained here; they are not a new live provider evaluation of this standalone packaging. The small sample demonstrates the specific fix and does not guarantee correctness for all questions. The independent review is another AI call, not a truth oracle. OCR, broad topic coverage, and long-document recall were not comprehensively evaluated.

## Manual smoke check

1. Start the app without a Groq key and confirm the status explains excerpt mode.
2. Load the sample, ask the prefilled question, and confirm cited source excerpts appear.
3. With your own server-side key, restart, ask again, and inspect each accepted claim and its quotes.
4. Upload two text PDFs with overlapping subject matter, select Compare sources, and inspect citations from both.
5. Download a result and verify the source passages and page numbers are retained.

The checked-in source contains no uploaded private documents, production environment files, API keys, or generated answer records.
