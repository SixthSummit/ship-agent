// Destination: any URL that accepts POSTed JSON — Zapier, Make, n8n, or an
// endpoint in your own product. The result is sent as-is in the request body,
// so whatever receives it gets exactly the fields from your schema.
//
// Setup: put the URL in .env as WEBHOOK_URL.

import type { Destination } from './contract.ts';

export const webhook: Destination = {
  name: 'webhook',
  requiredEnv: ['WEBHOOK_URL'],

  async check() {
    const url = process.env.WEBHOOK_URL;
    if (!url) {
      return {
        ok: false,
        problem: 'WEBHOOK_URL is empty in your .env file.',
        fix: 'Paste the URL that should receive the JSON (from Zapier/Make/n8n, or your own API) into .env.',
      };
    }
    try {
      new URL(url);
    } catch {
      return {
        ok: false,
        problem: `WEBHOOK_URL doesn't look like a valid URL: "${url}"`,
        fix: 'It should start with https:// — re-copy it from wherever you created the webhook.',
      };
    }
    return { ok: true, detail: `Will POST results to ${url}` };
  },

  async send(result) {
    const url = process.env.WEBHOOK_URL!;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(result),
    });
    if (!res.ok) {
      throw new Error(
        `The webhook responded with HTTP ${res.status}. Check that the URL is still active ` +
          `and expects a JSON body.`,
      );
    }
    return `POSTed to ${new URL(url).hostname}`;
  },
};
