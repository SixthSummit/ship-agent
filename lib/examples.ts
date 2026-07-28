// What the agent has learned. Corrections you make in `npm run review` are
// saved to agent/skills/examples.jsonl, and the most recent ones are shown
// to the model on every run as worked examples. Machinery — no need to edit.

import { readFile, appendFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';

const EXAMPLES_FILE = join(process.cwd(), 'agent', 'skills', 'examples.jsonl');
const MAX_EXAMPLES = 10; // keep the prompt small; oldest lessons age out

export interface LearnedExample {
  input: string; // (possibly truncated) input that was mishandled
  wrong?: unknown; // what the agent produced
  right: unknown; // what it should have produced (your correction)
  note?: string; // your one-line explanation, if given
  at: string;
}

export async function loadExamples(): Promise<string> {
  let raw: string;
  try {
    raw = await readFile(EXAMPLES_FILE, 'utf8');
  } catch {
    return '';
  }
  const examples = raw
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as LearnedExample)
    .slice(-MAX_EXAMPLES);
  if (examples.length === 0) return '';

  const rendered = examples
    .map((e, i) => {
      const parts = [`Example ${i + 1}:`, `Input: ${truncate(e.input, 600)}`];
      if (e.wrong) parts.push(`A previous attempt got this wrong: ${JSON.stringify(e.wrong)}`);
      parts.push(`Correct output: ${JSON.stringify(e.right)}`);
      if (e.note) parts.push(`Why: ${e.note}`);
      return parts.join('\n');
    })
    .join('\n\n');

  return `Here are corrected examples from past runs. Follow their pattern:\n\n${rendered}`;
}

export async function saveExample(example: LearnedExample): Promise<void> {
  await mkdir(dirname(EXAMPLES_FILE), { recursive: true });
  await appendFile(EXAMPLES_FILE, JSON.stringify(example) + '\n');
}

export async function readAllExamples(): Promise<LearnedExample[]> {
  try {
    const raw = await readFile(EXAMPLES_FILE, 'utf8');
    return raw
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => JSON.parse(l) as LearnedExample);
  } catch {
    return [];
  }
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
}
