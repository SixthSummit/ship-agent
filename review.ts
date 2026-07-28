// ============================================================================
// REVIEW — tell the agent what was good and what was wrong
// ============================================================================
//
// Walks every run you haven't reviewed yet and asks: was this output good?
// If not, you say what it should have been. Each correction becomes:
//   1. a worked example the agent sees on every future run
//      (agent/skills/examples.jsonl), and
//   2. an eval case that proves the fix sticks (evals/cases/).
//
// Run it with: npm run review

import { config as loadDotenv } from 'dotenv';
loadDotenv({ quiet: true });
import { createInterface } from 'node:readline/promises';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { listRuns, updateRun } from './lib/runs.ts';
import { saveExample } from './lib/examples.ts';
import { banner, dim } from './lib/print.ts';

const rl = createInterface({ input: process.stdin, output: process.stdout });

async function main() {
  const runs = await listRuns();
  const unreviewed = runs.filter((r) => r.record.result !== null && !r.record.reviewed);

  if (unreviewed.length === 0) {
    console.log('Nothing to review — every recorded run has been looked at.');
    console.log(dim('(Runs are recorded in runs/ each time you `npm start`.)'));
    rl.close();
    return;
  }

  console.log(`${unreviewed.length} run(s) to review.\n`);

  for (const { file, record } of unreviewed) {
    banner(`Run from ${record.at ?? file}${record.heldForReview ? '  · HELD (failed check)' : ''}`);
    console.log(dim('Input:'));
    console.log(indent(truncate(record.input, 800)));
    console.log(dim('\nOutput:'));
    console.log(indent(JSON.stringify(record.result, null, 2)));
    if (record.check && !record.check.pass) {
      console.log(dim(`\nCheck said: ${record.check.reasons.join('; ')}`));
    }

    const verdict = await ask('\nWas this output good? (y = good / n = bad / s = skip) ');
    if (verdict === 's') continue;

    if (verdict === 'y') {
      record.reviewed = { verdict: 'good', at: new Date().toISOString() };
      await updateRun(file, record);
      console.log('Marked good.');
      continue;
    }

    // Bad → collect the correction.
    console.log('\nWhat SHOULD the output have been? Two ways to answer:');
    console.log('  - paste corrected JSON (just the fields that were wrong is fine), or');
    console.log('  - describe the fix in a sentence.');
    const correctionText = (await rl.question('> ')).trim();
    const note = (await rl.question('One line on WHY it was wrong (optional): ')).trim();

    // If they pasted JSON, merge it over the original; else keep their prose.
    let right: unknown = correctionText;
    try {
      const parsed = JSON.parse(correctionText);
      right = { ...(record.result as object), ...parsed };
    } catch {
      /* prose correction — stored as-is; still useful to the model */
    }

    record.reviewed = { verdict: 'bad', correction: correctionText, at: new Date().toISOString() };
    await updateRun(file, record);

    // 1. Becomes a worked example in every future prompt.
    await saveExample({
      input: record.input,
      wrong: record.result,
      right,
      note: note || undefined,
      at: new Date().toISOString(),
    });

    // 2. Becomes an eval case, so `npm run eval` can prove the fix stuck.
    const caseName = `from-review-${file.replace('.json', '')}`;
    await mkdir(join(process.cwd(), 'evals', 'cases'), { recursive: true });
    await writeFile(
      join(process.cwd(), 'evals', 'cases', `${caseName}.json`),
      JSON.stringify(
        {
          name: caseName,
          input: record.input,
          expect:
            typeof right === 'object'
              ? { fields: right }
              : { description: correctionText },
        },
        null,
        2,
      ),
    );

    console.log(
      '\nSaved. The correction is now (1) a worked example the agent sees on every run, and ' +
        '(2) an eval case — run `npm run eval` to score it.',
    );
  }

  rl.close();
  banner('Review done. Next: `npm run eval` to score, `npm run learn` to improve the instructions.');
}

async function ask(q: string): Promise<string> {
  while (true) {
    const a = (await rl.question(q)).trim().toLowerCase();
    if (['y', 'n', 's'].includes(a)) return a;
    console.log('Please answer y, n, or s.');
  }
}

function indent(s: string): string {
  return s.split('\n').map((l) => `  ${l}`).join('\n');
}
function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) + `… [${s.length - n} more chars]` : s;
}

main().catch((err) => {
  console.error(`✗ ${err.message ?? err}`);
  process.exit(1);
});
