# BriefReady

BriefReady is a local, browser-based project brief workspace for freelancers and small teams. It turns a single pasted client request into an editable, evidence-backed brief — separating explicit statements from vague wording, exclusions, conflicts, and open decisions.

No API keys, accounts, paid services, or external servers are required.

## Running locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. To build for production:

```bash
npm run build
```

## Architecture

- `src/engine/analyzer.ts` — Pure TypeScript, rule-based text analysis engine (no UI dependencies).
- `src/components/RequestInputStep.tsx` — Step 01: Paste request, samples, character count, validation.
- `src/components/ReviewBriefStep.tsx` — Step 02: Split-screen evidence viewer and editable brief sections.
- `src/components/DeliverablesPanel.tsx` — Editable stated vs. proposed deliverables checklist.
- `src/components/QuestionsPanel.tsx` — Editable, reorderable, deduplicated client questions list.
- `src/components/ExportStep.tsx` — Step 03: Live preview, section selection, copy and `.txt` download.
- `src/storage/draftStorage.ts` — Browser `localStorage` draft persistence and theme preference.
- `src/utils/exportBrief.ts` — Plain-text formatter, safe clipboard copy, and file download helpers.

## Analysis rules

1. **Verbatim source quotes**: Every extracted item stores its exact substring, character offsets (`start`, `end`), and 1-based line number so `originalRequest.slice(start, end) === quote`.
2. **Explicit requirements only**: Only statements directly written in the request (project type, page count, named pages, stated features, content ownership, launch dates, acceptance criteria) are placed in Confirmed requirements.
3. **Negation & exclusions**: Phrases such as `"No login required"` or `"No blog needed"` are classified as explicit exclusions — never as requested features.
4. **Conflict detection**: When two or more distinct launch deadlines appear (or a feature is both requested and excluded), BriefReady flags a conflict and asks which applies instead of choosing silently. Content handoff dates are kept separate from launch dates.
5. **Unclear wording**: Subjective adjectives and ambiguous timeline words (`modern`, `quickly`, `simple`, `user-friendly`, `asap`, `etc.`, etc.) are quoted exactly with an explanation and suggested question.
6. **Needs review fallback**: Non-trivial statements that cannot be classified confidently — including HTML or script-like text — are placed under **Needs review** as plain text rather than guessed.

## Limitations

- Analysis is deterministic and rule-based, not infallible. Always review the draft before sending it to a client.
- Unusual phrasing, implied scope, or domain-specific jargon may land under **Needs review** instead of being automatically classified.
- Relative date expressions outside common patterns (e.g., informal internal milestones) may require manual clarification.

## Privacy

- All processing happens locally inside your browser.
- Pasted requests are never sent to external services or logged to the console.
- Pasted text (including HTML or `<script>` snippets) is rendered strictly as plain text, never executable markup.
- Drafts are saved in your browser's `localStorage` on this device and can be deleted anytime.
