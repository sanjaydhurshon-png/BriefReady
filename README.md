# BriefReady

[![Live Demo](https://img.shields.io/badge/demo-briefready--htf--2026--28f9a.web.app-1E40AF?style=flat-square)](https://briefready-htf-2026-28f9a.web.app)
[![API Status](https://img.shields.io/badge/api-render%20%2B%20gemini%202.5%20flash-166534?style=flat-square)](https://briefready-api-19co.onrender.com/api/health)
[![React 19](https://img.shields.io/badge/React-19-0F172A?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/tests-22%20passed%20(vitest)-166534?style=flat-square)](./src)

Turns messy client emails into a verified scope brief, where every requirement, exclusion, and conflict links to the exact line it came from.

- **Live App (Firebase Hosting):** https://briefready-htf-2026-28f9a.web.app
- **AI API (Render):** https://briefready-api-19co.onrender.com/api/health
- **Repository:** https://github.com/sanjaydhurshon-png/BriefReady
- 
---
**##The problem**

Client emails and call notes mix concrete requirements with vague words like modern, quickly, and simple, leave decisions unstated, hide exclusions, and sometimes contradict themselves on deadlines. Freelancers and small agencies usually discover these gaps mid-project, when scope creep has already cost 

---

**##What it does**

Here is a real-style client message:

  |Hi team, we need a modern landing page, launching quickly. Please include the booking form and a blog. Also, we need it live by March 3. Our launch     
  |event is on February 20. We don't need payments for now.

---

**##BriefReady separates this into:**

Confirmed requirements: booking form, blog
Explicit exclusions: payments (a negation is never counted as a feature)
Unclear wording: "modern," "quickly" → suggested question: What does "modern" look like? Do you have reference sites?
Conflicting deadlines: launch by March 3 vs. event on February 20 → flagged with both quotes
Scope Readiness: 0–100, with blockers listed

---

## Why BriefReady

Client emails, chat threads, and call notes routinely mix concrete requirements with vague adjectives (`modern`, `quickly`, `simple`), unstated decisions, hidden exclusions, and contradictory deadlines. BriefReady separates explicit facts from assumptions before work begins:

- **Deterministic by default:** Instant browser-side analysis works offline with zero accounts or API keys.
- **Evidence-strict AI assist (optional):** Opt-in Gemini review (`gemini-2.5-flash`) verifies every AI suggestion verbatim against the original request on **both** the server and client — ungrounded claims are rejected automatically.
- **Zero-friction workflow:** Paste text, upload `.txt`/`.md` notes, compose multi-message threads, or launch a 1-click conflict example.

---

## Key Features

- **Flexible Input (`Step 1`):** Single paste, structured multi-message thread mode, `.txt`/`.md` file upload (up to 200 KB), inline empty-input validation, overwrite confirmation for examples, and built-in sample requests.
- **Evidence-Backed Analysis (`Step 2`):**
  - Confirmed requirements and explicit exclusions (negations never misclassified as features)
  - Flagged unclear wording with suggested clarification questions
  - Conflict detection for incompatible launch dates or contradictory requirements
  - Missing decisions and **Needs review** fallback for ambiguous lines (HTML/scripts stay inert plain text)
  - Split-screen sticky source viewer that highlights and scrolls directly to the quoted line
  - Transparent `0–100` Scope Readiness Ledger (never hides unresolved conflicts)
- **Editing & Collaboration:** Inline editing across every section, separate reviewer notes, immutable version snapshots, clarification email composer, presentation mode, quick actions (`Ctrl+K` / `Cmd+K`), and undo toasts.
- **Clean Export & Sharing (`Step 3`):** Selective section export to **Plain Text (`.txt`)**, **Markdown (`.md`)**, **JSON (`.json`)**, and **Print / Save PDF** (`@media print`). Empty sections are omitted automatically, and Markdown code fences resize dynamically to prevent breakout.
- **Local-First + Cloud Sync:** Guest mode persists to `localStorage`. Signing in with Google syncs briefs and immutable snapshots to owner-scoped Cloud Firestore, with a non-destructive prompt to import existing local guest drafts.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, Framer Motion, Lucide React |
| **Analysis Engine** | Pure TypeScript deterministic rule engine + shared verbatim quote verifier |
| **Backend API** | Node.js, Express 4, `@google/genai` (Gemini 2.5 Flash) |
| **Auth & Database** | Firebase Authentication (Google), Cloud Firestore (Standard edition) |
| **Security** | Hardened Firestore rules, rate limiting, security headers, CORS allowlist, prompt-injection fencing, PII-redacted error logging |
| **Testing** | Vitest (unit & security invariants) |
| **Deployment** | Firebase Hosting (frontend) + Render Blueprint (API) |

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    React SPA (Firebase Hosting)                         │
│                                                                         │
│  [1] Input           [2] Review Brief              [3] Copy & Share     │
│  • Single paste      • Readiness Ledger            • Text (.txt)        │
│  • Thread mode       • Source quote highlighter    • Markdown (.md)     │
│  • .txt / .md        • Conflict & ambiguity flags  • JSON (.json)       │
│  • Sample loader     • Inline edits & snapshots    • Print / Save PDF   │
│                                                                         │
│  ┌──────────────────────┐   ┌────────────────────────────────────────┐  │
│  │ Deterministic Engine │   │ Persistence                            │  │
│  │ src/engine/analyzer  │   │ • Guest: browser localStorage          │  │
│  └──────────────────────┘   │ • Signed in: Cloud Firestore (owner)   │  │
│                             └────────────────────────────────────────┘  │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ Optional opt-in POST /api/enhance
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Express API Server (Render)                          │
│  • Rate limit (20 req/min/IP)   • Nonce prompt-injection boundary       │
│  • Strict JSON schema output    • Server-side verbatim quote verifier   │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   ▼
                          Gemini 2.5 Flash API
```

---

## Project Structure

```text
BriefReady/
├── public/
│   └── favicon.svg                 # Brand icon
├── src/
│   ├── components/                 # Workflow steps, panels, modals, navigation
│   │   ├── AuthScreen.tsx          # Minimal sign-in, example demo & guest entry
│   │   ├── RequestInputStep.tsx    # Step 1: paste, thread mode, file upload
│   │   ├── ReviewBriefStep.tsx     # Step 2: split-screen review & inline editing
│   │   ├── ExportStep.tsx          # Step 3: preview, copy, download & print
│   │   ├── ReadinessPanel.tsx      # Horizontal Scope Readiness Ledger
│   │   ├── SourceHighlightPane.tsx # Verbatim quote viewer with line highlights
│   │   ├── AiEnhanceBanner.tsx     # Opt-in AI review (shown when API is live)
│   │   ├── GuestImportBanner.tsx   # Non-destructive local→cloud draft import
│   │   └── ...                     # Modals (Email, Presentation, Snapshots, etc.)
│   ├── data/samples.ts             # Built-in example client requests
│   ├── engine/
│   │   ├── analyzer.ts             # Pure TS deterministic analysis engine
│   │   └── __tests__/              # Analyzer & quote-invariant tests
│   ├── firebase/                   # Auth init, Firestore CRUD, PII-free errors
│   ├── services/aiEnhance.ts       # Optional API client + client quote verifier
│   ├── storage/                    # Guest localStorage & theme persistence
│   ├── types/                      # Strict TypeScript domain models
│   ├── utils/
│   │   ├── quoteVerifier.ts        # Shared verbatim verifier (ReDoS-bounded)
│   │   ├── exportBrief.ts          # TXT, Markdown (dynamic fence), JSON export
│   │   ├── readiness.ts            # Transparent 0–100 readiness calculation
│   │   ├── threadFormatter.ts      # Offset-preserving message thread formatter
│   │   └── __tests__/              # Export, quote, readiness, security tests
│   ├── App.tsx                     # App shell, 100dvh layout & workflow state
│   ├── index.css                   # Theme tokens, scrollbars & print stylesheet
│   └── main.tsx                    # React entry point
├── server.ts                       # Express API (/api/health, /api/enhance)
├── firestore.rules                 # Owner-isolated Firestore security rules
├── security_spec.md                # Data invariants & adversarial test matrix
├── firebase.json                   # Hosting headers, SPA rewrites & rules
├── .firebaserc                     # Target Firebase project
├── render.yaml                     # Render Blueprint for Express API
├── firebase-applet-config.json     # Public Firebase Web SDK configuration
├── vite.config.ts                  # Vite 8 config & local /api proxy
├── tsconfig.json                   # TypeScript configuration
└── .env.example                    # Environment variable template
```

---

## API Reference (Optional AI Backend)

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | `GET` | Returns `{ ok, aiAvailable, model }` to signal whether Gemini review is enabled. |
| `/api/enhance` | `POST` | Accepts `{ originalRequest: string }` (`application/json`, max 50,000 chars). Returns schema-validated suggestions whose quotes pass strict server-side verbatim matching. Rate-limited to `20 req/min/IP` with a `25s` upstream timeout. |

---

## Getting Started

### Prerequisites

- **Node.js** 20.19+ or 22.12+
- **npm**
- *(Optional)* A **Gemini API key** for `server.ts`
- *(Optional)* A **Firebase project** with Google Auth and Firestore enabled

### 1. Install

```bash
git clone https://github.com/sanjaydhurshon-png/BriefReady.git
cd BriefReady
npm install
```

### 2. Configure Environment (Optional)

```bash
cp .env.example .env
```

| Variable | Scope | Default | Purpose |
|---|---|---|---|
| `GEMINI_API_KEY` | Server | *(empty)* | Enables `POST /api/enhance` with Gemini. Never expose in frontend code. |
| `GOOGLE_API_KEY` | Server | *(empty)* | Fallback if `GEMINI_API_KEY` is unset. |
| `GEMINI_MODEL` | Server | `gemini-2.5-flash` | Gemini model used for enhancement. |
| `ALLOWED_ORIGIN` | Server | `https://briefready-htf-2026-28f9a.web.app,http://localhost:3000` | Comma-separated CORS origin allowlist. |
| `API_HOST` | Server | `127.0.0.1` (`0.0.0.0` on Render/prod) | Bind address for Express server. |
| `API_PORT` / `PORT` | Server | `3001` | Listen port for Express server. |
| `VITE_API_BASE_URL` | Frontend build | *(empty — uses Vite proxy)* | Deployed backend URL (e.g. `https://briefready-api-19co.onrender.com`). |
| `VITE_API_TARGET` | Dev server | `http://localhost:3001` | Proxy target for `/api/*` during `npm run dev`. |

### 3. Run Locally

```bash
# Terminal 1 — Frontend (http://localhost:3000)
npm run dev

# Terminal 2 — Optional Gemini API server (http://127.0.0.1:3001)
npm run server
```

---

## Scripts & Verification

```bash
npm test          # Run Vitest unit & security invariant tests (6 files, 22 tests)
npm run lint      # Type-check with tsc --noEmit
npm run build     # Build production bundle into dist/
npm run preview   # Preview dist/ locally
npm run server    # Start optional Express + Gemini API server
```

---

## Deployment

### Frontend → Firebase Hosting

```bash
# Set the live backend API URL at build time
$env:VITE_API_BASE_URL="https://briefready-api-19co.onrender.com"  # PowerShell
# export VITE_API_BASE_URL="https://briefready-api-19co.onrender.com"  # bash/zsh

npm run build
npx firebase-tools deploy --only hosting,firestore:rules --project briefready-htf-2026-28f9a
```

### Backend → Render (Blueprint)

1. In Render, choose **New + → Blueprint** and connect this repository.
2. Render automatically reads [render.yaml](./render.yaml) (`briefready-api`, health check `/api/health`).
3. Set `GEMINI_API_KEY` in the Render environment prompt and deploy.
4. Pushes to `main` automatically redeploy the backend.

> **Note:** Render's free tier spins down after ~15 minutes of inactivity. Call `GET /api/health` once before a live demo to warm it up.

---

## Security

- **Database isolation:** [firestore.rules](./firestore.rules) enforces default-deny, strict `ownerId == request.auth.uid` scoping, `email_verified == true` on writes, immutable snapshots, bounded strings/lists, and `https://`-only `photoURL` values. See [security_spec.md](./security_spec.md) for invariants and adversarial cases.
- **API hardening:** Disabled `X-Powered-By`, security response headers (`nosniff`, `DENY`, `no-referrer`, `no-store`), strict `100kb` JSON body limit, allowlisted CORS, IP sliding-window rate limiter, nonce-delimited prompt-injection fencing, and generic upstream error messages.
- **Frontend safety:** Zero `dangerouslySetInnerHTML`/`innerHTML`/`eval` sinks, ReDoS-bounded quote regex matching, dynamic Markdown code-fence sizing, and PII-redacted Firestore error logging.
- **Dependency audit:** `npm audit --omit=dev` reports **0 vulnerabilities**.

---

## Team

| Contributor | Role |
|---|---|
| **Sasitharan K** (`ksasitharan69-a11y`) | Architecture, planning, and integration |
| **Rahul A** (`x-rag-x`) | Backend development and API |
| **Sampreeth G** (`sampreeth032`) | Frontend development, UI/UX, security hardening, and deployment |
| **Sanjay Dhurshon** (`sanjaydhurshon-png`) | Requirement analysis, question generation, and documentation |

---

## Limitations

- Automated analysis (both rule-based and AI-assisted) produces a **draft** — always review before sending to a client.
- Unusual domain phrasing or informal relative timelines may land under **Needs review** for manual triage.

## License

No license file is currently present in this repository. Add an SPDX license file before distributing or accepting external contributions under defined terms.
