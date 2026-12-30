# BriefReady

BriefReady is an evidence-backed project brief workspace for freelancers and small teams. It turns pasted client requests, email threads, or uploaded `.txt`/`.md` notes into an editable brief — separating explicit statements from vague wording, exclusions, conflicts, and open decisions.

Core analysis works 100% locally in your browser with zero API keys or accounts required. Optional **Firebase Google sign-in / Firestore cloud sync** and optional **server-side Gemini AI enhancement** are built in when you want them.

## Running locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

- `npm run dev` — Start the Vite frontend dev server on port 3000 (proxies `/api/*` to `http://localhost:3001`)
- `npm run server` — Start the optional Express + Gemini API server on port 3001
- `npm test` — Run the Vitest unit test suite (analyzer, quote verifier, readiness, exports, thread formatter)
- `npm run lint` — Type-check with `tsc --noEmit`
- `npm run build` — Build for production

## Optional AI Enhancement (Hybrid Mode)

By default, BriefReady runs its fast, deterministic rule-based engine in the browser. To enable the opt-in **Enhance with AI** button in Step 02:

1. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`.
2. Start the API server in a second terminal with `npm run server`.
3. Every AI-returned requirement, unclear phrase, and conflict is **strictly verified verbatim** against your original request (`originalRequest.slice(start, end) === quote`) on both the server and client. Ungrounded items are automatically rejected.

## Architecture

- `src/engine/analyzer.ts` — Pure TypeScript, deterministic rule-based analysis engine.
- `src/utils/quoteVerifier.ts` — Shared verbatim quote verification utility used by client and server.
- `src/utils/threadFormatter.ts` — Multi-message client thread formatter preserving exact offsets.
- `src/utils/exportBrief.ts` — Plain-text (`.txt`), Markdown (`.md`), and structured JSON (`.json`) formatters plus clipboard/download helpers.
- `src/utils/readiness.ts` — Transparent scope readiness calculator.
- `src/services/aiEnhance.ts` — Optional Gemini API client with strict client-side quote verification.
- `server.ts` — Lightweight Express backend (`/api/health`, `/api/enhance`) using `@google/genai`.
- `src/components/RequestInputStep.tsx` — Step 01: Single paste, `.txt`/`.md` upload, multi-message thread mode, and samples.
- `src/components/ReviewBriefStep.tsx` — Step 02: Split-screen evidence viewer, optional AI assist banner, and editable brief sections.
- `src/components/ExportStep.tsx` — Step 03: Live preview with `.txt`, `.md`, `.json`, and Print/PDF export.
- `src/components/GuestImportBanner.tsx` — Non-destructive prompt to import local guest drafts on Google sign-in.
- `src/firebase/` — Optional Firebase Auth & Firestore cloud sync (guest mode uses `localStorage`).

## Persistence & Privacy

- **Guest mode (local-first)**: Drafts stay in your browser's `localStorage` on this device and are never sent to external servers.
- **Cloud sync (optional)**: Signing in with Google syncs briefs and immutable snapshots to your owner-scoped Firestore workspace. If local guest drafts exist when you sign in, BriefReady prompts you before importing them. Note that `firestore.rules` enforces `email_verified == true` for writes (automatically satisfied by Google Sign-In).
- **Safe plain-text rendering**: Pasted text (including HTML or `<script>` snippets) is rendered strictly as plain text, never executable markup.

## Limitations

- Deterministic rules and AI suggestions are drafts, not infallible. Always review before sharing with a client.
- Unusual phrasing or domain-specific jargon may land under **Needs review** for manual triage.
