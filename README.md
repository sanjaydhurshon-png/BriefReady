# BriefReady

BriefReady is an evidence-backed project brief workspace that turns client requests into editable, reviewable scope documents.

## Demo

live demo URL:https://briefready-htf-2026-28f9a.web.app/

## Problem Statement

Client requests arrive in inconsistent formats and often contain ambiguous wording, unstated decisions, exclusions, or conflicting details. BriefReady separates those elements from explicit requirements and keeps every extracted item linked to the exact source text.

The result is a three-step workflow that helps freelancers and small teams review scope, resolve clarification points, and prepare a brief for client sign-off.

## Features

- Paste a client request directly or enter a structured message thread.
- Upload plain text or Markdown `.txt` and `.md` files up to 200 KB.
- Run a deterministic, browser-side analysis that identifies:
  - Confirmed requirements and exclusions
  - Unclear wording
  - Missing decisions
  - Conflicts
  - Needs-review lines
  - Stated and proposed deliverables
  - Questions for the client
- Preserve exact source quotes, character offsets, and line numbers.
- Edit generated items and record reviewer answers separately from client wording.
- Calculate a transparent 0–100 scope-readiness score.
- Save immutable snapshots of briefs.
- Export selected sections as plain text, Markdown, or JSON.
- Copy, download, or print a brief as PDF.
- Use guest mode with browser `localStorage`, or sign in with Google for owner-scoped Firebase/Firestore sync.
- Optionally enhance a brief through a Gemini-backed Express API with server-side and client-side verbatim quote verification.
- Switch between light and dark themes and use `Ctrl+K` or `Cmd+K` to open the command palette.

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Build and development | Vite 8 |
| Styling | Tailwind CSS 4, custom CSS |
| Animation | Framer Motion |
| Icons | Lucide React |
| Local analysis | Pure TypeScript engine |
| Optional AI | Express 4, `@google/genai`, Gemini |
| Authentication and storage | Firebase Authentication, Cloud Firestore |
| Testing | Vitest |
| Package managers | npm and Bun lockfiles are included |

## Project Structure (Frontend vs Backend)

```text
BriefReady/
├── Frontend (React + Vite + Tailwind — deployed to Firebase Hosting)
│   ├── index.html                    # App shell, metadata, favicon
│   ├── public/favicon.svg            # Brand icon
│   ├── src/App.tsx                   # Main workspace & workflow shell
│   ├── src/index.css                 # Theme tokens, scrollbars, print styles
│   ├── src/components/               # UI screens, panels, modals
│   ├── src/services/aiEnhance.ts     # Client helper for optional AI review
│   ├── src/storage/                  # Browser localStorage draft persistence
│   ├── src/data/samples.ts           # Built-in example requests
│   └── src/firebase/                 # Google Auth & Firestore client SDK
│
├── Backend & Shared Logic (Node/Express — deployed to Render)
│   ├── server.ts                     # Express API (/api/health, /api/enhance)
│   ├── src/engine/analyzer.ts        # Deterministic rule-based analysis engine
│   ├── src/utils/quoteVerifier.ts    # Shared verbatim quote verifier
│   ├── src/utils/exportBrief.ts      # Text, Markdown, and JSON exporters
│   ├── src/utils/readiness.ts        # Scope readiness calculator
│   └── src/utils/threadFormatter.ts  # Multi-message thread formatter
│
├── Security & Tests
│   ├── firestore.rules               # Owner-only Firestore security rules
│   ├── security_spec.md              # Security invariants & test cases
│   └── src/**/__tests__/             # Vitest unit tests (22 tests)
│
└── Deployment & Config
    ├── firebase.json                 # Firebase Hosting & Firestore config
    ├── .firebaserc                   # Target Firebase project
    ├── render.yaml                   # Render Blueprint for Express API
    ├── vite.config.ts                # Vite build & local /api dev proxy
    └── .env.example                  # Required env var template (no secrets)
```

## Architecture Overview

BriefReady uses a React single-page application for the three-step brief workflow. The default analysis engine runs entirely in the browser and does not require an API key.

```text
Client request
      │
      ├── Paste or upload text
      │
      ▼
Deterministic analyzer
      │
      ├── Source spans and exact quotes
      ├── Ambiguity and conflict detection
      └── Scope-readiness calculation
      │
      ▼
Editable brief review
      │
      ├── Guest mode: browser localStorage
      └── Signed-in mode: Firebase Firestore
      │
      ▼
TXT, Markdown, JSON, or print/PDF export
```

Optional AI enhancement sends the original request to `POST /api/enhance`. The Express server validates Gemini output and both the server and browser reject AI items that cannot be verified as exact source quotes.

The analysis and export entry points are:

- `src/engine/analyzer.ts`
- `src/utils/quoteVerifier.ts`
- `src/utils/readiness.ts`
- `src/utils/exportBrief.ts`
- `server.ts`

## Getting Started

### Prerequisites

- Node.js 20.19 or newer, or Node.js 22.12 or newer
- npm
- A Firebase project for optional Google sign-in and cloud sync
- A Gemini API key for optional AI enhancement

### Installation

```bash
git clone https://github.com/sanjaydhurshon-png/BriefReady.git
cd BriefReady
npm install
```

### Environment Variables

Copy the example file when configuring the optional API server:

```bash
cp .env.example .env
```

| Variable | Required | Default | Purpose |
|---|---:|---|---|
| `GEMINI_API_KEY` | No | Empty | Enables the Gemini AI enhancement endpoint. |
| `GOOGLE_API_KEY` | No | Empty | Fallback API key when `GEMINI_API_KEY` is not set. |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model used by the API server. |
| `API_HOST` | No | `127.0.0.1` | Host on which the Express API server listens. |
| `API_PORT` | No | `3001` | Port for the Express API server. |
| `PORT` | No | `3001` | Fallback port used when `API_PORT` is unset. |
| `VITE_API_TARGET` | No | `http://localhost:3001` | Vite development-server proxy target for `/api/*`. |
| `DISABLE_HMR` | No | `false` | Disables Vite HMR and file watching when set to `true`. |
| `APP_URL` | No | Not used by application code | AI Studio and hosted-environment metadata declared in `.env.example`; it is not currently read by the codebase. |

Firebase configuration is currently stored in `firebase-applet-config.json`. The application initializes Authentication and Firestore directly from that file.

### Running the Project

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:3000`.

To enable optional AI enhancement, start the API server in a second terminal:

```bash
npm run server
```

The API listens on `http://127.0.0.1:3001` by default. The Vite server proxies `/api/*` requests to that address.

Useful scripts:

```bash
npm test
npm run lint
npm run build
npm run preview
```

## Usage

1. Start in guest mode or sign in with Google.
2. Paste or upload the original client request, or build a message thread.
3. Select **Generate brief** to run the local analyzer.
4. Review confirmed requirements, exclusions, unclear wording, conflicts, open decisions, deliverables, and questions.
5. Edit items, resolve decisions, and record reviewer answers.
6. Open **Export** to select sections and copy or download the brief as text, Markdown, or JSON.

Example workflow:

```text
1. Paste: "Build a 5-page React website. No admin login. Launch in March."
2. Generate the draft.
3. Review "No admin login" as an explicit exclusion.
4. Resolve or clarify the March launch date if it is ambiguous.
5. Add proposed deliverables and mark them only after client approval.
6. Export the brief as Markdown for the client.
```

For a locally generated brief, no account or API key is required. Firebase sign-in and Gemini enhancement are independent optional integrations.

## Project Structure

```text
BriefReady/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/       # Workflow screens, panels, dialogs, and navigation
│   ├── data/             # Built-in sample requests
│   ├── engine/           # Browser-side deterministic analysis
│   ├── firebase/         # Firebase initialization, auth, and Firestore services
│   ├── services/         # Gemini API client
│   ├── storage/          # Guest-mode localStorage persistence
│   ├── types/            # Brief and workspace data models
│   ├── utils/            # Verification, readiness, formatting, and export helpers
│   ├── App.tsx           # Application state and workflow coordination
│   ├── main.tsx          # React entry point
│   └── index.css         # Global styles
├── server.ts             # Express API and Gemini enhancement endpoint
├── firestore.rules       # Firestore security and data validation rules
├── security_spec.md      # Security invariants and adversarial cases
├── firebase-applet-config.json
├── vite.config.ts
└── package.json
```

## Roadmap

No roadmap is currently documented in the repository. Planned work should be added here after it is agreed and tracked as issues or milestones.

## Contributors

- sanjaydhurshon 
- Sasitharan K
- Rahul A
- Sampreeth G

## License

No license file or license declaration is currently present in the repository. Add an SPDX license and license file before distributing or accepting contributions under defined terms.
