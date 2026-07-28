// Machinery: turns the readable field map in skills/schema.ts into
// (a) the JSON Schema the API enforces, and (b) the field list the model
// reads in its prompt. You edit skills/schema.ts; this file just translates.

import { outputFields, MISSING_DATA_RULE, type FieldSpec } from './skills/schema.ts';

type JsonSchemaProp = Record<string, unknown>;

function toJsonSchemaProp(spec: FieldSpec): JsonSchemaProp {
  // Every field is nullable so the missing-data rule is always expressible.
  switch (spec.type) {
    case 'string':
      return { type: ['string', 'null'], description: spec.description };
    case 'number':
      return { type: ['number', 'null'], description: spec.description };
    case 'boolean':
      return { type: ['boolean', 'null'], description: spec.description };
    case 'enum':
      return {
        type: ['string', 'null'],
        enum: [...spec.options, null],
        description: spec.description,
      };
    case 'list':
      return { type: ['array', 'null'], items: { type: 'string' }, description: spec.description };
  }
}

// The JSON Schema sent to the API via output_config.format. The API then
// guarantees the response parses as exactly this shape.
export function buildJsonSchema(): Record<string, unknown> {
  const properties: Record<string, JsonSchemaProp> = {};
  for (const [name, spec] of Object.entries(outputFields)) {
    properties[name] = toJsonSchemaProp(spec as FieldSpec);
  }
  // fields_not_found is added to every schema automatically — it's how the
  // agent tells you what it couldn't find instead of inventing values.
  properties.fields_not_found = {
    type: 'array',
    items: { type: 'string' },
    description: 'Names of fields you could not find or verify, and therefore set to null.',
  };
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

// The human-readable version of the same fields, injected into the prompt so
// the model understands each field's intent (descriptions carry the meaning).
export function describeFieldsForPrompt(): string {
  const lines = Object.entries(outputFields).map(([name, spec]) => {
    const s = spec as FieldSpec;
    const kind = s.type === 'enum' ? `one of: ${s.options.join(' | ')}` : s.type;
    return `- ${name} (${kind}): ${s.description}`;
  });
  return `Fill in every one of these fields:\n${lines.join('\n')}\n\nRule: ${MISSING_DATA_RULE}`;
}

export function hasSchema(): boolean {
  return Object.keys(outputFields).length > 0;
}
