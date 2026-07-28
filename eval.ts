// ============================================================================
// EVAL — the scoreboard for your agent
// ============================================================================
//
// Runs every case in evals/cases/ through the real agent and scores the
// results. This is how you know whether editing task.md, schema.ts, or the
// rubric made things better or worse — a number instead of a feeling.
//
// A case is a small JSON file:
//   {
//     "name": "refund-window",
//     "input": "the text to process",
//     "expect": { "fields": { "needs_escalation": true } }     ← exact fields
//       — or —  { "description": "what a right answer says" }  ← plain English
//   }
//
// Corrections you make in `npm run review` become cases automatically.
// Add your own by copying any file in evals/cases/.
//
// Run it with: npm run eval

import { config as loadDotenv } from 'dotenv';
loadDotenv({ quiet: true });
import Anthropic from '@anthropic-ai/sdk';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runAgent } from './run.ts';
import { MODELS, costOf } from './agent/model.ts';
import { banner, dim } from './lib/print.ts';

interface EvalCase {
  name: string;
  input: string;
  expect: { fields?: Record<string, unknown>; description?: string };
}

const CASES_DIR = join(process.cwd(), 'evals', 'cases');
const client = new Anthropic();

async function main() {
  let files: string[];
  try {
    files = (await readdir(CASES_DIR)).filter((f) => f.endsWith('.json')).sort();
  } catch {
    files = [];
  }
  if (files.length === 0) {
    console.log('No eval cases found in evals/cases/.');
    console.log('Corrections from `npm run review` land there automatically, or add a case by hand.');
    return;
  }

  banner(`Running ${files.length} eval case(s) through the agent (${MODELS.agent.id})`);
  const usage = { in: 0, out: 0 };
  let passed = 0;
  const rows: string[] = [];

  for (const file of files) {
    const evalCase = JSON.parse(await readFile(join(CASES_DIR, file), 'utf8')) as EvalCase;
    process.stdout.write(`  ${evalCase.name} … `);

    const attempt = await runAgent(evalCase.input, evalCase.name, { quiet: true });
    usage.in += attempt.usage.in;
    usage.out += attempt.usage.out;

    if (attempt.result === null) {
      rows.push(`✗ ${evalCase.name} — the agent returned prose, not structured output`);
      console.log('FAIL');
      continue;
    }

    const verdict = await grade(evalCase, attempt.result, usage);
    if (verdict.pass) {
      passed++;
      rows.push(`✓ ${evalCase.name}`);
      console.log('pass');
    } else {
      rows.push(`✗ ${evalCase.name} — ${verdict.reasons.join('; ')}`);
      console.log('FAIL');
    }
  }

  banner(`Score: ${passed} / ${files.length}`);
  for (const row of rows) console.log(`  ${row}`);
  const cost = costOf(MODELS.agent.id, usage.in, usage.out);
  console.log(
    dim(
      `\nEval total: ${usage.in.toLocaleString()} tokens in / ${usage.out.toLocaleString()} out ≈ $${cost.toFixed(4)}`,
    ),
  );
  if (passed < files.length) process.exitCode = 1;
}

// One judge call per case. Exact-match rules for hard values, meaning-match
// for text — the judge is told which is which.
async function grade(
  evalCase: EvalCase,
  actual: unknown,
  usage: { in: number; out: number },
): Promise<{ pass: boolean; reasons: string[] }> {
  const expectation = evalCase.expect.fields
    ? `EXPECTED FIELD VALUES (booleans, numbers, and fixed-option values must match exactly; ` +
      `free-text fields must match in meaning, not word-for-word):\n` +
      JSON.stringify(evalCase.expect.fields, null, 2)
    : `WHAT A CORRECT RESULT LOOKS LIKE:\n${evalCase.expect.description}`;

  const res = await client.messages.create({
    model: MODELS.judge.id,
    max_tokens: 800,
    system:
      'You grade an AI agent\'s output against an expectation. Respond with ONLY a JSON object: ' +
      '{"pass": true/false, "reasons": ["short plain-English sentences"]}.',
    messages: [
      {
        role: 'user',
        content:
          `INPUT THE AGENT PROCESSED:\n${evalCase.input.slice(0, 3000)}\n\n` +
          `${expectation}\n\n` +
          `ACTUAL OUTPUT:\n${JSON.stringify(actual, null, 2)}`,
      },
    ],
  });
  usage.in += res.usage.input_tokens;
  usage.out += res.usage.output_tokens;

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  try {
    const match = text.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : text) as { pass: boolean; reasons: string[] };
    return { pass: !!parsed.pass, reasons: parsed.reasons ?? [] };
  } catch {
    return { pass: false, reasons: ['the grader returned an unreadable verdict'] };
  }
}

main().catch((err) => {
  console.error(`✗ ${err.message ?? err}`);
  console.error('  If this looks like a setup problem, run: npm run doctor');
  process.exit(1);
});
