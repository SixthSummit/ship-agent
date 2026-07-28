// Destination: a Slack channel, via an Incoming Webhook.
//
// Setup (~3 minutes):
//   1. https://api.slack.com/messaging/webhooks → create an app → enable
//      Incoming Webhooks → add one to your channel.
//   2. Copy the webhook URL into .env as SLACK_WEBHOOK_URL.
//   3. `npm run doctor` to confirm.

import type { Destination } from './contract.ts';
import type { AgentResult } from '../agent/skills/schema.ts';

export const slack: Destination = {
  name: 'slack',
  requiredEnv: ['SLACK_WEBHOOK_URL'],

  async check() {
    const url = process.env.SLACK_WEBHOOK_URL;
    if (!url) {
      return {
        ok: false,
        problem: 'SLACK_WEBHOOK_URL is empty in your .env file.',
        fix:
          'Create an Incoming Webhook at https://api.slack.com/messaging/webhooks and paste ' +
          'the URL (starts with https://hooks.slack.com/) into .env.',
      };
    }
    if (!url.startsWith('https://hooks.slack.com/')) {
      return {
        ok: false,
        problem: 'SLACK_WEBHOOK_URL does not look like a Slack webhook URL.',
        fix: 'It should start with https://hooks.slack.com/ — re-copy it from your Slack app settings.',
      };
    }
    // Slack webhooks accept no harmless test call, so we validate shape only.
    return { ok: true, detail: 'Webhook URL is set. First real run will confirm delivery.' };
  },

  async send(result) {
    const res = await fetch(process.env.SLACK_WEBHOOK_URL!, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: formatForSlack(result) }),
    });
    if (!res.ok) {
      throw new Error(
        `Slack rejected the message (HTTP ${res.status}). The webhook may have been deleted — ` +
          `create a new one and update .env.`,
      );
    }
    return 'posted to Slack';
  },
};

// One field per line, bold names — readable in a channel at a glance.
function formatForSlack(result: AgentResult): string {
  const lines = Object.entries(result).map(([k, v]) => {
    const value = v === null ? '—' : Array.isArray(v) ? v.join(', ') || '—' : String(v);
    return `*${k}*: ${value}`;
  });
  return lines.join('\n');
}
