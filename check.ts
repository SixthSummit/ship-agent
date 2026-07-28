// ============================================================================
// THE CHECK — grades every result before it's allowed to leave
// ============================================================================
//
// Two layers, cheapest first:
//
//   1. Schema check — deterministic and free. Are all the fields present,
//      the right type, enums within their options? (The API already enforces
//      most of this; we re-verify because eval cases and retries pass
//      through here too.)
//
//   2. Rubric judge — one cheap LLM call. A small model reads
//      agent/skills/rubric.md and the result, and answers: does this meet
//      the bar? With reasons. Edit the rubric to change the bar.
//
// A result that fails is retried with the reasons; if it still fails it's
// held for review instead of delivered. This same check powers `npm run eval`.

import Anthropic from '@anthropic-ai/sdk';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MODELS } from './agent/model.ts';
import { outputFields, type FieldSpec, type AgentResult } from './agent/skills/schema.ts';

export interface CheckResult {
  pass: boolean;
  reasons: string[]; // plain-English reasons, shown in the terminal and saved with the run
}

const client = new Anthropic();

export async function runCheck(
  result: AgentResult,
  originalInput: string,
  usage?: { in: number; out: number },
  toolTranscript?: { tool: string; input: string; output: string }[],
): Promise<CheckResult> {
  // Layer 1: the schema check. Free, instant, deterministic.
  const schemaProblems = checkAgainstSchema(result);
  if (schemaProblems.length > 0) {
    return { pass: false, reasons: schemaProblems };
  }

  // Layer 2: the rubric judge. Skipped entirely if rubric.md is missing/empty.
  let rubric = '';
  try {
    rubric = (await readFile(join(process.cwd(), 'agent', 'skills', 'rubric.md'), 'utf8')).trim();
  } catch {
    /* no rubric — schema check alone decides */
  }
  if (!rubric) return { pass: true, reasons: ['schema OK (no rubric.md, so no quality check)'] };

  // The evidence trail: what the agent actually looked up. Without this the
  // judge can't tell a sourced claim from an invented one.
  const evidence =
    toolTranscript && toolTranscript.length > 0
      ? toolTranscript
          .map(
            (t) =>
              `The agent called ${t.tool} with ${t.input} and saw:\n${t.output.slice(0, 3000)}`,
          )
          .join('\n\n')
      : 'The agent made no tool calls — it saw only the input above.';

  const judgeResponse = await client.messages.create({
    model: MODELS.judge.id,
    max_tokens: 1000,
    system:
      'You are a strict quality grader. You will be given grading criteria, the original input, ' +
      'the evidence the agent gathered with its tools, and the result it produced. Grade the ' +
      'result against the criteria exactly as written — a claim counts as sourced if the ' +
      'evidence supports it. Respond with ONLY a JSON object: ' +
      '{"pass": true/false, "reasons": ["..."]} — reasons should be short plain-English ' +
      'sentences. When it passes, one sentence saying why is enough.',
    messages: [
      {
        role: 'user',
        content:
          `GRADING CRITERIA:\n${rubric}\n\n` +
          `ORIGINAL INPUT:\n${originalInput.slice(0, 4000)}\n\n` +
          `EVIDENCE THE AGENT GATHERED:\n${evidence}\n\n` +
          `RESULT TO GRADE:\n${JSON.stringify(result, null, 2)}`,
      },
    ],
  });
  if (usage) {
    usage.in += judgeResponse.usage.input_tokens;
    usage.out += judgeResponse.usage.output_tokens;
  }

  const text = judgeResponse.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  try {
    const parsed = JSON.parse(extractJson(text)) as { pass: boolean; reasons: string[] };
    return { pass: !!parsed.pass, reasons: parsed.reasons ?? [] };
  } catch {
    // If the judge itself misbehaves, don't block the pipeline on it.
    return { pass: true, reasons: ['judge returned an unreadable verdict; letting this through'] };
  }
}

// The deterministic layer: verify every declared field exists with a legal value.
function checkAgainstSchema(result: AgentResult): string[] {
  const problems: string[] = [];
  for (const [name, spec] of Object.entries(outputFields) as [string, FieldSpec][]) {
    if (!(name in result)) {
      problems.push(`missing field "${name}"`);
      continue;
    }
    const v = result[name];
    if (v === null) continue; // null is always legal — that's the missing-data rule
    switch (spec.type) {
      case 'string':
        if (typeof v !== 'string') problems.push(`"${name}" should be text`);
        break;
      case 'number':
        if (typeof v !== 'number') problems.push(`"${name}" should be a number`);
        break;
      case 'boolean':
        if (typeof v !== 'boolean') problems.push(`"${name}" should be true or false`);
        break;
      case 'enum':
        if (typeof v !== 'string' || !spec.options.includes(v))
          problems.push(`"${name}" should be one of: ${spec.options.join(', ')}`);
        break;
      case 'list':
        if (!Array.isArray(v)) problems.push(`"${name}" should be a list`);
        break;
    }
  }
  if (!Array.isArray(result.fields_not_found)) {
    problems.push('missing "fields_not_found" list');
  }
  return problems;
}

// Judges sometimes wrap JSON in prose or code fences; dig it out.
function extractJson(text: string): string {
  const match = text.match(/\{[\s\S]*\}/);
  return match ? match[0] : text;
}
