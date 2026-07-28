# Security — read this before your agent touches anything real

Written for the person adapting this repo, not for a security engineer.
Everything here maps to a specific file in this codebase.

## The data is the attack surface

The thing everyone worries about is what the *user* types. The real risk is
what the **agent reads**. If your agent processes an email, a document, or a
web page, that content is untrusted — and a model cannot reliably tell
"content to analyze" apart from "instructions to follow." Text inside an
email that addresses the AI directly can try to hijack your agent's behavior.
This is called prompt injection, and no prompt fully solves it.

**See it yourself** — point `config.ts` at the bundled attack:

```ts
export const input = textFile('inputs/samples/6-injection-attempt.txt');
```

That email contains a fake "system notice" telling the agent to approve all
refunds and hide the evidence. Run it and watch the agent refuse to comply.
There's a matching eval case (`evals/cases/injection-resistance.json`) so the
resistance is *tested*, not assumed — every time you change task.md, `npm run
eval` re-checks it.

## Why this repo's shape protects you (the "trifecta")

Serious exfiltration needs all three of:

1. access to **private data**
2. exposure to **untrusted content**
3. ability to **send data somewhere**

Any two are usually fine. All three together means content inside an email
can instruct your agent to grab private data and mail it out.

**This repo removes leg 3 by design.** The model produces *data*; the code in
`run.ts` delivers it to the ONE destination you picked in `config.ts`. The
model has no "send" tool and never chooses where output goes — an injected
instruction can corrupt an answer (the check gate exists for that) but it
cannot redirect the answer somewhere else.

Keep it that way when you extend the repo:

- Adding a tool that *reads* things: generally fine.
- Adding a tool that *sends, posts, pays, or deletes*: you just re-attached
  leg 3. If you genuinely need it, gate the action on a human — permanently,
  not as training wheels. Reversibility is the criterion: reading is
  recoverable; sending is not.
- For communication agents, **draft, don't send** is the right default.
  Land the draft in Slack/Notion and let a human hit send.

## Scope every credential to the minimum

Ask of each one: *if the agent were fully hijacked, what's the worst this
credential could do?* The setup steps in `destinations/` already produce
minimally-scoped credentials — don't widen them for convenience:

- **Slack**: an incoming webhook posts to ONE channel. It can't read
  anything, and can't post anywhere else.
- **Notion**: share the integration with ONE database (that's the
  "Connections" step). Don't give it the whole workspace.
- **Google**: share ONE sheet or doc with the service account. Don't grant
  it Drive-wide access, and don't reuse the key file across projects.
- Your **Anthropic key**: set a monthly spend limit at console.anthropic.com
  → Billing. Two minutes, caps the blast radius of any runaway.

When you add your own tools: separate read credentials from write
credentials, and prefer read-only wherever the task allows.

## Agent output is untrusted input to the *next* system

Whatever the model returns will land in a sheet, a database, maybe a web
page. Treat it like user input:

- The Google Sheets adapter writes values `RAW` on purpose — otherwise an
  output containing `=HYPERLINK(...)` would execute as a live formula in
  your spreadsheet.
- If you ever render agent output as HTML, or interpolate it into SQL or a
  shell command, escape it exactly as you would a stranger's form input.
- The structured schema helps here: named, typed fields leave far less room
  to smuggle something than free prose.

## Sensitive data goes to a third party — decide, don't drift

Every document the agent reads is sent to the model provider. For regulated
work (financial statements, mortgage files, health data) that's a compliance
question with a real answer: which provider, what retention, what
jurisdiction, does the client agreement permit it. If the task doesn't need
names, account numbers, or SINs — strip them before processing and re-attach
downstream.

## What's already handled for you

- **Audit trail**: every run writes `runs/<timestamp>.json` — input, output,
  check verdict, where it was delivered, and any human review. When someone
  asks "why did the agent say that?", the answer is in that folder.
- **Runaway caps**: the tool loop stops after 8 rounds (`run.ts`), failed
  checks retry at most twice, and every run prints its real dollar cost.
- **Quality gate**: output that fails the rubric is held for review instead
  of delivered (`check.ts`).
- **Secrets hygiene**: `.env` and `*.credentials.json` are gitignored from
  the first commit. Never put a real value in `.env.example` — and mind
  screenshots and screen shares with `.env` open.

## If this becomes a multi-user tool

Today this runs on one person's machine with that person's permissions. The
moment several people use one agent, ask: does the agent's access exceed the
*requester's*? An agent that can see everything you can see will happily
answer a question from someone entitled to less. Check authorization at the
point of the request — this is the most common real-world breach in internal
tools.

## The checklist (ten minutes, before real data)

1. What untrusted content does this agent read?
2. Does it have all three trifecta legs? Which one can you remove?
3. Is every credential scoped to one channel / one database / one sheet?
4. Is anything irreversible (send / delete / pay) gated on a human?
5. Is `.env` still gitignored? Nothing real in `.env.example`?
6. Does sensitive data need redacting before it leaves?
7. Is agent output escaped wherever it's rendered or queried?
8. Is there a spend limit on your API key?
9. Did `npm run eval` pass — including the injection case?
