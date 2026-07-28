# Instructions for coding agents

You are helping a person — possibly a non-programmer — adapt this repository
to their own business use case. Read this whole file before editing anything.

## What this repository is

A minimal, readable AI agent with the shape: **unstructured input → judgment →
structured output → delivered somewhere**. It is a teaching repo: clarity beats
cleverness, and the folder structure IS the concept being taught. An agent is
three things, and each has a folder:

| Concept | Where it lives |
|---|---|
| **MODEL** — the reasoning engine | `agent/model.ts` — which model runs each job, prices, effort |
| **SKILLS** — what it does and what "good" means | `agent/skills/` — `task.md`, `schema.ts`, `rubric.md`, `examples.jsonl` |
| **TOOL ACCESS** — what it can touch | `agent/tools/` — the `Tool` contract and the tool list |

Around that core: `inputs/` (how work arrives), `destinations/` (where results
go), `run.ts` (the loop), `check.ts` (the quality gate), and a learning loop
(`review.ts`, `eval.ts`, `learn.ts`).

## The three contracts

Every extension point is a plain TypeScript interface. Read these three files
before writing any new adapter or tool — new code must implement them exactly:

- `agent/tools/contract.ts` — `Tool`: name, description (this is what makes
  the model call it — describe the *trigger situation*), inputSchema, run().
- `inputs/contract.ts` — `InputSource`: `load() → { text, label }`.
- `destinations/contract.ts` — `Destination`: `requiredEnv`, `check()`
  returning either `{ok:true, detail}` or `{ok:false, problem, fix}` in plain
  English (doctor prints these verbatim to a non-technical person), and
  `send()` returning a short "where it landed" sentence.

## How to make the common changes

**Change the use case** (e.g. "make this read invoices and flag overdue ones"):

1. Rewrite `agent/skills/task.md` — plain English instructions for the new job.
2. Rewrite the fields in `agent/skills/schema.ts` — keep the `FieldSpec`
   format and the `MISSING_DATA_RULE` export exactly as they are; only the
   entries inside `outputFields` change.
3. Update `agent/skills/rubric.md` — what a good result looks like for the
   new job.
4. If the old learned examples no longer apply, empty or delete
   `agent/skills/examples.jsonl`.
5. Update or remove the seed eval cases in `evals/cases/` (they are written
   for the default use case and will fail meaninglessly on a new one). Add
   one or two cases for the new use case if you can.

That is the complete change. Do not restructure anything else.

**Change where results land**: edit the `destination` line in `config.ts`.
The available destinations and their setup requirements are listed right there
in the comments. If the new destination needs credentials, add them to `.env`
(and mirror the variable name in `.env.example` with an explanatory comment,
never with a real value).

**Change where work comes from**: edit the `input` line in `config.ts`
(`textFile(...)`, `paste(...)`, or `fetchUrl(...)`).

**Add a tool**: copy `agent/tools/example-lookup-reference.ts`, adapt the four
fields, and add the new tool to the array in `agent/tools/index.ts`. Spend
most of your care on the `description` — it's what the model reads to decide
when to call it.

**Add a destination**: create a new file in `destinations/` implementing the
`Destination` contract, export it from `destinations/index.ts`, and reference
it in `config.ts`. Follow the tier-appropriate pattern: `slack.ts` for
paste-a-URL services, `notion.ts` for token+id services, `google-sheet.ts`
for OAuth/service-account services. `check()` must make a real (harmless)
verification call when possible, and every failure must say what's wrong AND
what to do about it, written for someone who does not code.

## Do not touch

- `run.ts` — the loop. Changing the use case never requires touching it.
- `check.ts`, `doctor.ts`, `review.ts`, `eval.ts`, `learn.ts` — the machinery.
- The three `contract.ts` files — everything else conforms to them.
- `lib/` and `agent/compile-schema.ts` — internal plumbing.
- Never commit `.env` or any `*.credentials.json`. Never put a real secret in
  `.env.example`.

If a request genuinely can't be met within `agent/skills/` + `config.ts` +
a new adapter/tool file, say so explicitly and explain what structural change
you'd make and why, before making it.

## Conventions

- Node + TypeScript run directly with `tsx` — there is NO build step. Don't
  add one, and don't add a bundler, linter config, or framework.
- Keep dependencies at the current five. Prefer plain `fetch` over an SDK for
  any new integration — every existing destination is ~40 lines of `fetch`.
- Comments explain *why*, written for a smart person who doesn't code. Match
  the density and tone of the existing files.
- Everything must work on macOS and Windows: no shell operators in npm
  scripts, build paths with `node:path`.
- Secrets are read from `.env` (loaded by `dotenv` inside the scripts). Never
  tell a user to `export` a key in their shell.
- Security invariants (see SECURITY.md — preserve all of these when
  adapting): the destination is chosen in `config.ts` by the harness, never
  by the model — do not add tools that send/post/delete without a human
  confirmation step; keep the untrusted-input markers and the tool-round cap
  in `run.ts`; keep Google Sheets writes `RAW`; keep new credentials scoped
  to a single channel/database/document.

## The workflow the human is following

```
npm run doctor    is everything set up? (plain-English diagnosis)
npm start         run the agent once on the configured input
npm run review    mark past outputs good/bad, supply corrections
npm run eval      score the agent against all eval cases
npm run learn     the agent proposes a task.md improvement; human approves
```

When you finish an adaptation, tell the user to run `npm run doctor` and then
`npm start`, and briefly say what you changed in which files.
