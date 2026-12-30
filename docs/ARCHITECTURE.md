# Components, request flow, and credentials

## Components

| Component | Responsibility |
| --- | --- |
| `app/historian/page.tsx` | PDF extraction, source selection, modes, requests, and JSON export |
| `app/historian/grounded-result.tsx` | Plain-text claim cards, supporting quotes, and limitations |
| `app/api/historian/route.ts` | Request validation, retrieval, Groq transport, deadlines, and fallback |
| `lib/historian.ts` | Server-side token counts, passage selection, citation metadata, and excerpt fallback |
| `blood/ranking.blood` | BM25 scoring compiled into `blood/ranking.wasm` |
| `lib/sample.ts` | Sample passages for the browser |
| `lib/historian-grounding.ts` | Structured schemas, quote membership, timeline validation, review enforcement, and server-generated limitations |
| `lib/request-origin.ts` | Browser origin-to-Host guard compatible with Next.js internal routing |
| `tests/` | Deterministic retrieval and grounding tests |

## Request flow

1. The browser reads a PDF with PDF.js and splits each page into overlapping passages. Filenames and page numbers remain attached. Nothing is saved to a database.
2. `POST /api/historian` sends the question, mode, and selected document passages. The route rejects mismatched browser origins and streams at most 1,600,000 body bytes before parsing. Zod validates fields, sizes, and page numbers.
3. Search normalizes Unicode to NFC and lowercases text for matching, preserving original passages for quotes. Each distinct query term scores once per matching passage. Blood receives only numeric counts and lengths. BM25 treats each passage as a document, rewards rare terms, limits the influence of repetition and accounts for passage length. Ties preserve input order. Compare mode reserves the best hit per matching document before filling the six slots by score. Fewer than two represented documents in compare mode produces a 422 error when there are matches. No matches means no provider request.
4. Groq returns structured claims with supporting quote strings and citation markers. The server checks those quotes against the selected passages and requires timeline years to occur in supporting quotes.
5. A separate Groq request reviews candidate support, including actor, timeframe, attribution, and inference. Missing, duplicate, malformed, or incomplete review results fail closed. Unsupported claims are removed. Some empty-draft paths do not need review.
6. The server attaches citations, fixed evidence-limit wording, a timestamp, and a random answer ID. If provider calls or validation fail, only labeled original excerpts are returned. The UI renders text rather than model-authored HTML.

Drafting and review share a 45-second abort signal. Each request has a maximum completion-token setting of 4096. No unchecked draft is streamed to the browser.

## Credentials and authentication

There are no user accounts, sessions, cookies for login, or user access tokens. The public app's browser calls its own API without a secret. `GET /api/historian` returns only whether a key is configured and the provider name.

The server reads `GROQ_API_KEY` and optional `GROQ_MODEL` from environment variables. It sends the key to Groq in an `Authorization: Bearer ...` header over HTTPS. The key is not returned in answers or exports and is not included in client-side source. Provider errors become generic fallback messages; the route does not return the raw provider response body.

`.env.local`, other real environment files, and deployment metadata are ignored by Git. `.env.example` is the only environment template intended for source control. A key is not bundled with this repository; each deployment supplies its own.

The same-origin browser check is a narrow protection, not authentication. Requests without an Origin header can still reach the public endpoint. There is no durable quota, user authorization, or IP limiter. Deployers must control exposure and provider spending separately.

## Data boundary

Original PDF bytes stay in the browser. All extracted passages selected for a question travel to the application server, and retrieved passages plus the question travel to Groq. Source text must be appropriate to share with both services. The browser clears its in-memory library on reload. Downloaded JSON records include source text, so treat them as documents containing the uploaded material.

The sample's page number refers to the sample excerpt, not an archival PDF. Page citations for uploaded PDFs refer to the uploaded file's page indices. Semantic support review reduces certain unsupported inferences but cannot establish source authenticity or historical truth.
