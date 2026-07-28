# ship-agent

A small, readable AI agent. It takes messy text (an email, a document, a web
page), applies judgment, returns structured data, and delivers it somewhere
useful. You'll adapt it to a real bottleneck in your business.

## First run — three steps

```
1.  npm install
2.  cp .env.example .env        ← then paste your Anthropic API key into .env
3.  npm run doctor              ← fixes you up, in plain English. Then: npm start
```

That's it. `npm start` runs the agent on a bundled sample question and prints
every step of its thinking. The result lands in `output/` as a JSON file.
If anything is wrong, `npm run doctor` will tell you what and how to fix it.

*(Need a key? [console.anthropic.com](https://console.anthropic.com) → API Keys.
Note: a Claude Pro subscription is not API credit — add ~$5 under Billing.)*

---

## What you're looking at

An agent is three things, and each one is a folder:

```
agent/
  model.ts        MODEL        which AI runs each job, and what it costs
  skills/         SKILLS       what the agent does, and what "good" means
    task.md          its instructions, in plain English
    schema.ts        the exact fields it must return  ← the most important file
    rubric.md        the quality bar every result is graded against
    examples.jsonl   what it has learned from your feedback
  tools/          TOOL ACCESS  what it's allowed to touch
```

Around that core:

```
inputs/          how work arrives   (a file, pasted text, a URL)
destinations/    where results go   (console, JSON, Slack, webhook, Notion, Google)
config.ts        picks one of each  ← a two-line edit
run.ts           the loop itself — ~150 readable lines, no framework
```

## Make it yours

1. **Say what it does** — rewrite `agent/skills/task.md` in plain English.
2. **Say what it returns** — edit the fields in `agent/skills/schema.ts`.
3. **Say what "good" means** — edit `agent/skills/rubric.md`.
4. **Point it at your work** — the two lines in `config.ts`.

The `examples/` folder has five worked adaptations (SOP answers → Google Sheet,
email triage → Slack, website extraction, email → Notion, investment statement
→ Google Doc). Copy the nearest one. If you're using a coding agent (Claude
Code, Cursor, Codex…), just describe your use case — it reads `AGENTS.md` and
knows exactly which files to change.

## Watch it learn

```
npm run review    mark outputs good or bad; corrections become examples it studies
npm run eval      score the agent against saved test cases — a number, not a vibe
npm run learn     it proposes an improvement to its own instructions; you approve
```

Every run is also checked against your rubric before delivery — results that
fail are held for your review instead of being sent.

Try the bundled attack, too: `inputs/samples/6-injection-attempt.txt` is an
email that tries to hijack the agent from inside the content. Run it and
watch the agent refuse — then read [SECURITY.md](SECURITY.md) for why the
repo's shape protects you and what to keep in mind before real data.

## Give it a capability

Open `agent/tools/index.ts` and uncomment the two marked lines. Run the same
question again and watch the terminal: the agent now *chooses* to search the
company documents in `knowledge/`, reads what it finds, and answers with a
source. That file is also the template for every tool you'll ever add.
