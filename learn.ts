// ============================================================================
// LEARN — the agent proposes an improvement to its own instructions
// ============================================================================
//
// Reads everything you've said in `npm run review` — the corrections and the
// reasons — and asks the model to propose an improved version of
// agent/skills/task.md that would have prevented those mistakes.
//
// It NEVER applies the change on its own. You see the current text and the
// proposal side by side and answer y/n. That's the point: the agent suggests;
// a human approves. Then run `npm run eval` to prove the change helped.
//
// Run it with: npm run learn

import { config as loadDotenv } from 'dotenv';
loadDotenv({ quiet: true });
import Anthropic from '@anthropic-ai/sdk';
import { createInterface } from 'node:readline/promises';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MODELS } from './agent/model.ts';
import { readAllExamples } from './lib/examples.ts';
import { banner, dim } from './lib/print.ts';

const TASK_FILE = join(process.cwd(), 'agent', 'skills', 'task.md');
const client = new Anthropic();

async function main() {
  const examples = await readAllExamples();
  if (examples.length === 0) {
    console.log('No feedback to learn from yet.');
    console.log(
      'Run the agent (`npm start`), then `npm run review` to mark outputs good or bad. ' +
        'Corrections collected there are what this command learns from.',
    );
    return;
  }

  const currentTask = await readFile(TASK_FILE, 'utf8');

  banner(`Reading ${examples.length} correction(s) and proposing an improved task.md`);

  const feedback = examples
    .map((e, i) => {
      const parts = [
        `Correction ${i + 1}:`,
        `Input: ${e.input.slice(0, 500)}`,
        `The agent produced: ${JSON.stringify(e.wrong)}`,
        `It should have produced: ${JSON.stringify(e.right)}`,
      ];
      if (e.note) parts.push(`The human's explanation: ${e.note}`);
      return parts.join('\n');
    })
    .join('\n\n');

  const res = await client.messages.create({
    model: MODELS.learn.id,
    max_tokens: 4000,
    system:
      'You improve the written instructions for an AI agent, based on corrections a human made ' +
      'to its past outputs. You will receive the current instructions and the corrections. ' +
      'Rewrite the instructions so the corrected mistakes would not happen again. Rules: keep ' +
      'the same overall structure and tone; change as little as possible; do not add generic ' +
      'advice — every change must trace to a specific correction. Respond with ONLY the full ' +
      'improved instructions text (markdown), no preamble.',
    messages: [
      {
        role: 'user',
        content: `CURRENT INSTRUCTIONS (task.md):\n${currentTask}\n\nCORRECTIONS FROM THE HUMAN:\n${feedback}`,
      },
    ],
  });

  const proposal = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();

  if (!proposal) {
    console.log('The model returned no proposal. Try again, or edit task.md by hand.');
    return;
  }

  banner('CURRENT task.md');
  console.log(dim(currentTask.trim()));
  banner('PROPOSED task.md');
  console.log(proposal);
  banner('');

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question('Apply this change to agent/skills/task.md? (y/n) '))
    .trim()
    .toLowerCase();
  rl.close();

  if (answer === 'y') {
    await writeFile(TASK_FILE, proposal + '\n');
    console.log('\nApplied. Now run `npm run eval` — the scoreboard is how you know it helped.');
  } else {
    console.log('\nNot applied. task.md is unchanged.');
  }
}

main().catch((err) => {
  console.error(`✗ ${err.message ?? err}`);
  console.error('  If this looks like a setup problem, run: npm run doctor');
  process.exit(1);
});
