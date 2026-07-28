# Example 1 · Team question → SOP answer → Google Sheet

**The bottleneck:** your team pings you all day with "what's our policy on X?"
The answers are already written down; nobody looks.

This is the repo's default use case — `task.md`, `schema.ts`, and `rubric.md`
already do this job. This example just turns on the last two pieces.

## 1. Give the agent your documents

Drop your real SOPs/policies into `knowledge/` as `.md` or `.txt` files
(replace the two samples). Then activate the search tool — in
`agent/tools/index.ts`, uncomment the two marked lines:

```ts
import { lookupReference } from './example-lookup-reference.ts';
export const tools: Tool[] = [lookupReference];
```

Run `npm start` and watch steps 2–4 light up: the agent now searches your
documents before answering, and cites which file the answer came from.

## 2. Point the input at real questions

```ts
// config.ts
export const input = paste(`whatever question someone just asked you`);
```

## 3. Land the answers in a Google Sheet

```ts
// config.ts
export const destination = googleSheet;
```

One-time setup (~10 min): follow the numbered steps at the top of
`destinations/google-sheet.ts`, then `npm run doctor` — it verifies each step
and tells you exactly what's missing (the usual culprit: forgetting to share
the sheet with the service-account email).

Each run appends a row: timestamp, answer, source_doc, confidence,
needs_escalation. A header row is created automatically.
