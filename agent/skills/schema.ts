// ============================================================================
// THE OUTPUT SCHEMA — the most important file in this repo
// ============================================================================
//
// This is the form your agent fills in. Every run produces exactly these
// fields, as JSON, every time. Changing your agent's job mostly means
// changing this form (and task.md next to it).
//
// To add a field: add a line. To remove one: delete a line. That's it —
// the JSON schema sent to the model and the field list in the prompt are
// both generated from this one declaration.
//
// Field types you can use:
//   'string'   free text
//   'number'   a number
//   'boolean'  true / false
//   'enum'     one of a fixed list — add options: [...]
//   'list'     a list of short strings
//
// Write each description for the model: it reads them to decide what goes
// in each field.

export const outputFields = {
  answer: {
    type: 'string',
    description: 'The answer to the question, in plain English, 1–3 sentences.',
  },
  source_doc: {
    type: 'string',
    description: 'The filename of the reference document the answer came from.',
  },
  confidence: {
    type: 'enum',
    options: ['high', 'medium', 'low'],
    description:
      'high = the source directly answers it; medium = required some interpretation; low = a guess.',
  },
  needs_escalation: {
    type: 'boolean',
    description:
      'true if a human should review this before anyone acts on it — because the answer is missing, low-confidence, or sensitive.',
  },
} as const satisfies Record<string, FieldSpec>;

// The rule that keeps the agent honest. Injected into every prompt, right
// next to the field list. Applies to every use case — leave it in.
export const MISSING_DATA_RULE =
  'If you cannot find or verify a field, set it to null and add its name to fields_not_found. ' +
  'Never invent a value. A null with an escalation flag is a correct answer; a made-up value is a wrong one.';

// ── Machinery below this line — you shouldn't need to touch it ──────────────

export type FieldSpec =
  | { type: 'string'; description: string }
  | { type: 'number'; description: string }
  | { type: 'boolean'; description: string }
  | { type: 'enum'; options: readonly string[]; description: string }
  | { type: 'list'; description: string };

// What a run produces: your fields (each possibly null), plus fields_not_found,
// which is added to every schema automatically to support the missing-data rule.
export type AgentResult = Record<string, unknown> & { fields_not_found: string[] };
