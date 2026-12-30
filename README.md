# AI Historian

**Evidence before answers.** A historical-document research workspace by **Mohammad Aadil**. Upload text-based PDFs, ask questions, compare sources, and build timelines with page-level citations and expandable supporting quotes.

[Try the live app](https://aadil-project-studio.m-aadil.chatgpt.site/historian) · [Portfolio](https://aadil-project-studio.m-aadil.chatgpt.site) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md)

## What it does

- Reads PDFs in the browser with PDF.js; the original PDF files are not uploaded.
- Ranks passages with BM25 in Blood and returns up to six matches. A rare surname or year can outweigh a repeated common word.
- Uses Groq to draft structured claims, then checks verbatim quotes and asks a separate Groq call to review claim support.
- Shows accepted claims, evidence limitations, page numbers, and supporting passages.
- Keeps explicitly dated events in order and undated events separate in timeline mode.
- Compares relevant evidence from at least two selected documents.
- Exports the answer, quotes, source passages, provenance, and check metadata as JSON.
- Falls back to clearly labeled source excerpts when no key is configured, Groq is unavailable, or evidence validation fails.

No Ollama installation, local model, vector database, or Python service is required. This is the current **Groq web version**, extracted from the portfolio app. The earlier Python/Ollama prototype is not included.

## Run it

Use Node.js 22.13 or newer and npm.

```sh
git clone https://github.com/aadil2008/ai-historian.git
cd ai-historian
npm ci
cp .env.example .env.local
```

In `.env.local`, add your own Groq key:

```dotenv
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

Then run `npm run dev` and open [localhost:3000](http://localhost:3000). Click **Try a sample source** to explore without a PDF. Both `/` and `/historian` open the workspace.

The key belongs only in `.env.local` or your host's **server environment variables**. Never use a `NEXT_PUBLIC_` prefix, commit your key, or paste it into the browser. The example file intentionally contains no real key. Changing the model requires a Groq model compatible with this app's strict structured-output requests; another API key is not needed just to select another model.

## Deploy

This repository is a standalone Next.js application. Import it into a Next.js-compatible host such as Vercel, keep the repository root as the app root, configure the server-only `GROQ_API_KEY` and optional `GROQ_MODEL`, and deploy. The API route declares a 60-second duration budget; your host must permit enough time for a shared 45-second Groq deadline across drafting and review. This is a server application, not a static export.

For a Node server:

```sh
npm ci
npm run build
npm start
```

The linked live demo runs separately in the portfolio. This repository's Blood ranking changes apply to the standalone app. Pushing here does **not** automatically update the Sites deployment.

## Rebuilding search

The Node server loads the included `blood/ranking.wasm` once. You can run and deploy the app without installing Blood. Include the module when copying the app to a server and start Node from the project root.

After editing [the scorer](blood/ranking.blood), rebuild it with Blood 0.0.28, a Clang with wasm32 support and `wasm-ld` on PATH. You can also set `BLOOD_WASM_LD` to the linker's absolute path.

```sh
export PATH="$HOME/.blood/bin:$PATH"
npm run build:ranking
npm test
```

Keep the source and rebuilt WebAssembly file together. Restart the server to load a rebuilt scorer.

## Checks

```sh
npm test
npm run typecheck
npm run build
```

The test suite uses controlled provider responses to test retrieval and evidence enforcement without spending API credits. See [testing notes](docs/TESTING.md) for the separate live Groq evaluation and its limits.

The PDF.js library and browser worker must match. After updating `pdfjs-dist`, run `npm run sync:pdf-worker`, keep `public/PDFJS-LICENSE.txt`, and commit the updated worker and lockfile together.

## Privacy and limitations

Documents live in tab memory and clear on refresh. On a question submission, extracted text from selected sources goes to the server; the selected evidence and question go to Groq for drafting and review. The application does not persist PDFs, extracted text, or answers in a database. Hosting and provider logging/retention are separate from this application behavior. Google Fonts is used for typography.

The app supports text-based PDFs up to 25 MB and 200 pages each, with at most 600 passages in one question. Scanned PDFs require OCR elsewhere. Retrieval is lexical and primarily English-oriented, so it can miss context or synonyms. A citation or AI review is not proof that a claim is true: sources may be biased, incomplete, or wrong. Always inspect the originals.

There is no login, per-user quota, or durable rate limiter in this prototype. Same-origin checks and request-size limits do not prevent direct automated API use. Configure deployment-level access or rate controls before allowing unrestricted use of a paid key. See [architecture and credential handling](docs/ARCHITECTURE.md).

## Credits

Created by Mohammad Aadil. PDF parsing uses Mozilla PDF.js; its bundled worker retains its Apache-2.0 license in `public/PDFJS-LICENSE.txt`. The sample is an excerpt of the public-domain [Declaration of Independence](https://www.archives.gov/founding-docs/declaration-transcript). Other dependencies retain their respective licenses. No project-wide license grant is added by this publication.
