# Example 4 · Email → action item → Notion database row

**The bottleneck:** commitments arrive buried in friendly emails, and the ones
that never make it into your task system are the ones that blow up later.

Try it against the bundled sample first: `inputs/samples/4-customer-email.txt`.

## 1. `agent/skills/schema.ts` — replace the fields in `outputFields`:

```ts
export const outputFields = {
  is_action_needed: {
    type: 'boolean',
    description: 'true if this email commits us to doing something.',
  },
  customer_name: {
    type: 'string',
    description: 'The person or company the action is for.',
  },
  action: {
    type: 'string',
    description: 'What we committed to, as one clear task.',
  },
  due_date: {
    type: 'string',
    description: 'The real deadline in YYYY-MM-DD, if one is stated or clearly implied.',
  },
  category: {
    type: 'enum',
    options: ['design', 'billing', 'scheduling', 'delivery', 'other'],
    description: 'Which bucket of work this is.',
  },
} as const satisfies Record<string, FieldSpec>;
```

## 2. `agent/skills/task.md`:

```markdown
# What this agent does

You read emails and pull out the action items we're now on the hook for.

## How to work
1. An "action" is something WE must do — not something the sender is doing.
2. Watch for buried deadlines ("printer is booked for the 8th" means our
   real deadline is earlier than the stated one — use the stated one, and
   put the context in the action text).
3. Chatty emails with no commitment: is_action_needed false, other fields
   null. That's a complete, correct answer.
```

## 3. `config.ts`:

```ts
export const input = textFile('inputs/samples/4-customer-email.txt');
export const destination = notion;
```

## 4. Notion setup (~5 min)

Numbered steps are at the top of `destinations/notion.ts`. Create a database
with columns named like your fields — e.g. **Action** (title),
**Customer name** (text), **Is action needed** (checkbox), **Due date** (date),
**Category** (select). Matching is by name, case-insensitive; `npm run doctor`
tells you which fields have no matching column.

## 5. Clean up the old use case

Replace the seed files in `evals/cases/`. Good first case: this sample email,
expecting `{ "is_action_needed": true, "due_date": "2026-09-05" }`.
