# Example 3 · Company website → business facts → Slack

**The bottleneck:** researching a prospect or partner means reading their
whole website to pull out the same dozen facts every time.

Try it against the bundled sample first: `inputs/samples/3-company-website.txt`
(then switch to `fetchUrl` for live sites).

## 1. `agent/skills/schema.ts` — replace the fields in `outputFields`:

```ts
export const outputFields = {
  business_name: { type: 'string', description: 'The legal or trading name.' },
  services: {
    type: 'list',
    description: 'The services they offer, one short phrase each.',
  },
  service_areas: {
    type: 'list',
    description: 'Cities/regions they serve, if stated.',
  },
  license_info: {
    type: 'string',
    description: 'Any licence numbers, certifications, or memberships, verbatim.',
  },
  hours: { type: 'string', description: 'Business hours as written on the site.' },
  contact: {
    type: 'string',
    description: 'Phone and/or email, exactly as shown.',
  },
} as const satisfies Record<string, FieldSpec>;
```

The list of fields it could NOT find comes for free — every schema
automatically includes `fields_not_found`.

## 2. `agent/skills/task.md`:

```markdown
# What this agent does

You extract business facts from a company's website text.

## How to work
1. Only extract what the page actually says. Websites exaggerate — copy
   facts, not marketing claims.
2. Keep phone numbers, emails, licence numbers, and hours VERBATIM —
   never reformat or "fix" them.
3. Anything the page doesn't state goes to null and into fields_not_found.
   A short fields_not_found list on a thin site is the correct answer.
```

## 3. `agent/skills/rubric.md`:

```markdown
A result PASSES if:
1. Every extracted value appears in (or is directly supported by) the
   input text — nothing inferred from general knowledge of the industry.
2. Contact details and licence numbers are verbatim.
3. Every field not present in the text is null and listed in
   fields_not_found.
```

## 4. `config.ts`:

```ts
export const input = fetchUrl('https://www.example-business.com');
export const destination = slack;
```

## 5. Clean up the old use case

Replace the seed files in `evals/cases/` — a good first case is this sample
file with the facts you can see in it as expected fields.
