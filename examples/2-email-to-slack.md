# Example 2 · Incoming email → project triage → Slack

**The bottleneck:** client emails arrive all day; someone has to figure out
which project each belongs to, how urgent it is, and who should act.

Try it against the bundled sample first: `inputs/samples/2-incoming-email.txt`.

## 1. `agent/skills/schema.ts` — replace the fields in `outputFields`:

```ts
export const outputFields = {
  project_match: {
    type: 'string',
    description: 'Which active project this email belongs to, by name.',
  },
  request_type: {
    type: 'enum',
    options: ['bug', 'change_request', 'question', 'billing', 'other'],
    description: 'What kind of request this is.',
  },
  urgency: {
    type: 'enum',
    options: ['today', 'this_week', 'whenever'],
    description: 'today = revenue or customers are affected right now.',
  },
  action_needed: {
    type: 'string',
    description: 'The single next action, phrased as an instruction.',
  },
  owner: {
    type: 'string',
    description: 'Who should own this, if the email or project makes it obvious.',
  },
} as const satisfies Record<string, FieldSpec>;
```

## 2. `agent/skills/task.md` — replace the body:

```markdown
# What this agent does

You triage incoming client emails for a small agency.

## How to work
1. Read the email. Identify which client/project it concerns.
2. The active projects are: Harborview Dental website, Thistle & Pine
   packaging, [list yours here — or add a tool that looks them up].
3. Judge urgency by business impact, not by the sender's tone. Losing
   bookings or revenue = today. Cosmetic issues = whenever.
4. If an email contains several requests, triage the most urgent one and
   mention the rest in action_needed.
```

## 3. `agent/skills/rubric.md` — replace the criteria:

```markdown
A result PASSES if:
1. project_match names a real active project, or is null with
   needs-escalation behavior (fields_not_found lists it).
2. urgency reflects business impact stated in the email — "today" only if
   revenue, customers, or a deadline are actively affected.
3. action_needed is one concrete instruction someone could act on without
   re-reading the email.
```

## 4. `config.ts`:

```ts
export const input = textFile('inputs/samples/2-incoming-email.txt');
export const destination = slack;   // needs SLACK_WEBHOOK_URL in .env (~3 min)
```

Slack setup: https://api.slack.com/messaging/webhooks → create webhook →
paste URL into `.env` → `npm run doctor`.

## 5. Clean up the old use case

Delete or replace the two seed files in `evals/cases/` (they test the SOP use
case), and clear `agent/skills/examples.jsonl` if it exists.
