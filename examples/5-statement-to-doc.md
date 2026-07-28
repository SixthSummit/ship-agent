# Example 5 · Investment statement → allocation review → Google Doc

**The bottleneck:** reviewing client statements against their mandate is
careful, repetitive reading — exactly the kind of judgment-plus-checklist
work this agent shape is for.

Try it against the bundled sample first:
`inputs/samples/5-investment-statement.txt`.

## 1. `agent/skills/schema.ts` — replace the fields in `outputFields`:

```ts
export const outputFields = {
  total_value: { type: 'number', description: 'Total account value in dollars.' },
  allocation_by_category: {
    type: 'list',
    description: 'One entry per category, formatted "Category: $amount (percent%)".',
  },
  cash_position: {
    type: 'string',
    description: 'Cash amount and percentage, e.g. "$37,900 (8.5%)".',
  },
  out_of_range_allocations: {
    type: 'list',
    description:
      'Each allocation outside its mandate target range, with the target and the actual.',
  },
  flagged_concerns: {
    type: 'list',
    description: 'Anything a diligent reviewer would raise with the advisor.',
  },
} as const satisfies Record<string, FieldSpec>;
```

## 2. `agent/skills/task.md`:

```markdown
# What this agent does

You review investment account statements against their stated mandate.

## How to work
1. Use only numbers printed on the statement — recompute percentages to
   check them, but never invent figures.
2. Compare each allocation to the mandate's target ranges. Anything outside
   its band goes in out_of_range_allocations with target vs actual.
3. flagged_concerns is for judgment: idle cash, notes that mention
   un-redeployed proceeds, drift that's trending worse.
4. This output assists a human reviewer — it is not financial advice, and
   needs_escalation-style caution wins over confidence.
```

## 3. `agent/skills/rubric.md`:

```markdown
A result PASSES if:
1. Every dollar figure matches the statement exactly.
2. out_of_range_allocations is consistent with the mandate ranges printed
   on the statement — no range violations missed, none invented.
3. flagged_concerns contains only concerns supported by the statement text.
```

## 4. `config.ts`:

```ts
export const input = textFile('inputs/samples/5-investment-statement.txt');
export const destination = googleDoc;   // setup: top of destinations/google-sheet.ts
```

Google setup is the same service account as the Sheet destination (steps at
the top of `destinations/google-sheet.ts`) — enable the **Docs** API, set
`GOOGLE_DOC_ID` in `.env`, share the doc with the service-account email, then
`npm run doctor`. Each run appends a timestamped review to the end of the doc.

## 5. Clean up the old use case

Replace the seed files in `evals/cases/`. Good first case: this sample
statement, expecting fixed-income and cash to be flagged out of range.
