// Every run leaves a record in runs/ — input, output, check result, where it
// went. `npm run review` walks these; corrections feed `npm run learn`.
// Machinery — no need to edit.

import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { AgentResult } from '../agent/skills/schema.ts';
import type { CheckResult } from '../check.ts';

const RUNS_DIR = join(process.cwd(), 'runs');

export interface RunRecord {
  input: string;
  inputLabel: string;
  result: AgentResult | null;
  check: CheckResult | null;
  delivered: boolean;
  deliveredTo?: string;
  heldForReview: boolean;
  reviewed?: { verdict: 'good' | 'bad'; correction?: string; at: string };
  at?: string;
}

export async function saveRun(record: RunRecord): Promise<string> {
  await mkdir(RUNS_DIR, { recursive: true });
  const name = new Date().toISOString().replace(/[:.]/g, '-') + '.json';
  const path = join(RUNS_DIR, name);
  await writeFile(path, JSON.stringify({ ...record, at: new Date().toISOString() }, null, 2));
  return join('runs', name);
}

export async function markDelivered(relPath: string, receipt: string): Promise<void> {
  const path = join(process.cwd(), relPath);
  const record = JSON.parse(await readFile(path, 'utf8')) as RunRecord;
  record.delivered = true;
  record.deliveredTo = receipt;
  await writeFile(path, JSON.stringify(record, null, 2));
}

export async function listRuns(): Promise<{ file: string; record: RunRecord }[]> {
  let files: string[];
  try {
    files = (await readdir(RUNS_DIR)).filter((f) => f.endsWith('.json')).sort();
  } catch {
    return [];
  }
  const out: { file: string; record: RunRecord }[] = [];
  for (const f of files) {
    out.push({ file: f, record: JSON.parse(await readFile(join(RUNS_DIR, f), 'utf8')) });
  }
  return out;
}

export async function updateRun(file: string, record: RunRecord): Promise<void> {
  await writeFile(join(RUNS_DIR, file), JSON.stringify(record, null, 2));
}
