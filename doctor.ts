// ============================================================================
// DOCTOR — finds out what's wrong and tells you how to fix it
// ============================================================================
//
// Run this any time something isn't working: npm run doctor
//
// It checks, in order: your Node version, your .env file, your API key
// (with one real test call), and the destination you've selected in
// config.ts. It stops at the first hard failure and explains the fix in
// plain English.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { config as loadDotenv } from 'dotenv';

const OK = '  ✓';
const BAD = '  ✗';

function pass(msg: string) {
  console.log(`${OK} ${msg}`);
}
function fail(problem: string, fix: string): never {
  console.log(`${BAD} ${problem}`);
  console.log(`\n    Fix: ${fix}\n`);
  process.exit(1);
}

async function main() {
  console.log('\nship-agent doctor\n');

  // ── 1. Node version ───────────────────────────────────────────────────────
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 18) {
    fail(
      `Your Node.js is version ${process.versions.node}, which is too old for this project.`,
      'Install the current LTS version from https://nodejs.org (choose the big green button), ' +
        'then close and reopen your terminal.',
    );
  }
  pass(`Node.js ${process.versions.node}`);

  // ── 2. The .env file ──────────────────────────────────────────────────────
  const envPath = join(process.cwd(), '.env');
  if (!existsSync(envPath)) {
    fail(
      'There is no .env file in this folder. That file is where your API key lives.',
      'Make a copy of the file ".env.example" and name the copy exactly ".env" ' +
        '(Mac/Linux terminal: cp .env.example .env). Then open .env and paste in your key.',
    );
  }
  loadDotenv({ quiet: true });
  pass('.env file found');

  // ── 3. The API key — shape, then one real call ───────────────────────────
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) {
    fail(
      'ANTHROPIC_API_KEY is empty in your .env file.',
      'Get a key at https://console.anthropic.com → API Keys → Create Key, and paste it into ' +
        '.env after ANTHROPIC_API_KEY= (no quotes, no spaces). Note: this is different from a ' +
        'Claude Pro subscription — the API has its own account and billing.',
    );
  }
  if (!key.startsWith('sk-ant-')) {
    fail(
      'ANTHROPIC_API_KEY doesn\'t look like an Anthropic API key (they start with "sk-ant-").',
      'Re-copy the key from https://console.anthropic.com → API Keys. Make sure you copied the ' +
        'whole thing and didn\'t add quotes or spaces.',
    );
  }
  pass('API key is present and looks like a key');

  // One real (tiny) API call — this is the check that actually matters.
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic();
  const { MODELS } = await import('./agent/model.ts');
  try {
    await client.messages.create({
      model: MODELS.agent.id,
      max_tokens: 16,
      thinking: { type: 'disabled' },
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: 'Reply with the word: ok' }],
    });
    pass(`API key works — made a real call to ${MODELS.agent.id}`);
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string; error?: { error?: { type?: string } } };
    const msg = (e.message ?? '').toLowerCase();
    if (e.status === 401) {
      fail(
        'Anthropic rejected your API key — it may be mistyped, revoked, or from a deleted account.',
        'Go to https://console.anthropic.com → API Keys, create a fresh key, and replace the ' +
          'value in .env.',
      );
    }
    if (e.status === 400 && (msg.includes('credit') || msg.includes('billing'))) {
      fail(
        'Your API key works, but the account has no credit.',
        'A Claude Pro/Max subscription is NOT API credit — they are separate products with ' +
          'separate billing. Go to https://console.anthropic.com → Billing and add ~$5 of ' +
          'credit. A full day of hackathon runs costs well under that.',
      );
    }
    if (e.status === 403) {
      fail(
        `Your API key works, but doesn't have access to the model "${MODELS.agent.id}".`,
        'Check https://console.anthropic.com for restrictions on your key or workspace, or ' +
          'try a different model in agent/model.ts (e.g. claude-sonnet-5).',
      );
    }
    if (e.status === 429) {
      fail(
        'Your key works but you\'re being rate limited right now.',
        'Wait a minute and run doctor again. If it persists, your account tier may need a ' +
          'moment after adding credit.',
      );
    }
    if (e.status === undefined) {
      fail(
        'Could not reach the Anthropic API at all — this is a network problem, not a key problem.',
        'Check your internet connection. If you\'re on a corporate network or VPN, it may block ' +
          'api.anthropic.com — try a phone hotspot to confirm.',
      );
    }
    fail(
      `The Anthropic API returned an unexpected error (HTTP ${e.status}): ${e.message ?? 'unknown'}`,
      'Check https://status.anthropic.com, wait a minute, and run doctor again.',
    );
  }

  // ── 4. The selected destination ──────────────────────────────────────────
  const { destination, input } = await import('./config.ts');
  for (const envName of destination.requiredEnv) {
    if (!process.env[envName]?.trim()) {
      fail(
        `Your destination is "${destination.name}", which needs ${envName} — but it's empty in .env.`,
        `Open .env and fill in ${envName}. Setup instructions are in the comment at the top of ` +
          `destinations/${destination.name}.ts. (Or switch to a no-setup destination in ` +
          `config.ts: jsonFile or consoleDestination.)`,
      );
    }
  }
  const check = await destination.check();
  if (!check.ok) {
    fail(`Destination "${destination.name}": ${check.problem}`, check.fix);
  }
  pass(`Destination "${destination.name}" — ${check.detail}`);

  // ── 5. The selected input (cheap sanity check) ───────────────────────────
  try {
    const { label, text } = await input.load();
    pass(`Input "${input.name}" — loaded ${label} (${text.length.toLocaleString()} characters)`);
  } catch (err: unknown) {
    const e = err as { message?: string };
    fail(`Input "${input.name}" can't load.`, e.message ?? 'Check the input settings in config.ts.');
  }

  console.log('\nEverything checks out. Run the agent with: npm start\n');
}

main().catch((err) => {
  console.error(`${BAD} doctor itself hit an unexpected error: ${err?.message ?? err}`);
  process.exit(1);
});
