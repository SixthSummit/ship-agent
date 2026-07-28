// Destination: a row in a Notion database.
//
// Setup (~5 minutes):
//   1. https://www.notion.so/my-integrations → New integration (internal).
//      Copy the "Internal Integration Secret" into .env as NOTION_TOKEN.
//   2. Open your database in Notion → ⋯ menu → Connections → add your
//      integration. (This step is the one everyone forgets.)
//   3. Copy the database id from its URL — the 32-character code after the
//      last / and before the ? — into .env as NOTION_DATABASE_ID.
//   4. `npm run doctor` to confirm.
//
// Fields are matched to database properties BY NAME (case-insensitive).
// A field with no matching property is skipped — doctor tells you which.

import type { Destination } from './contract.ts';
import type { AgentResult } from '../agent/skills/schema.ts';
import { outputFields } from '../agent/skills/schema.ts';

const NOTION = 'https://api.notion.com/v1';

function headers() {
  return {
    authorization: `Bearer ${process.env.NOTION_TOKEN}`,
    'notion-version': '2022-06-28',
    'content-type': 'application/json',
  };
}

export const notion: Destination = {
  name: 'notion',
  requiredEnv: ['NOTION_TOKEN', 'NOTION_DATABASE_ID'],

  async check() {
    if (!process.env.NOTION_TOKEN) {
      return {
        ok: false,
        problem: 'NOTION_TOKEN is empty in your .env file.',
        fix: 'Create an internal integration at https://www.notion.so/my-integrations and paste its secret into .env.',
      };
    }
    if (!process.env.NOTION_DATABASE_ID) {
      return {
        ok: false,
        problem: 'NOTION_DATABASE_ID is empty in your .env file.',
        fix: 'Copy the 32-character id from your database URL (after the last / and before the ?) into .env.',
      };
    }
    const res = await fetch(`${NOTION}/databases/${process.env.NOTION_DATABASE_ID}`, {
      headers: headers(),
    });
    if (res.status === 401) {
      return {
        ok: false,
        problem: 'Notion rejected your token.',
        fix: 'Re-copy the Internal Integration Secret from https://www.notion.so/my-integrations into .env.',
      };
    }
    if (res.status === 404) {
      return {
        ok: false,
        problem: 'Notion cannot see that database with this integration.',
        fix:
          'Two usual causes: (1) the database id in .env is wrong, or (2) the database has not ' +
          'been shared with your integration — open it in Notion → ⋯ menu → Connections → add it.',
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        problem: `Notion responded with HTTP ${res.status}.`,
        fix: 'Check status.notion.so, then re-run doctor.',
      };
    }
    const db = (await res.json()) as { properties: Record<string, { type: string }> };
    const props = Object.keys(db.properties).map((p) => p.toLowerCase());
    const missing = Object.keys(outputFields).filter((f) => !props.includes(f.toLowerCase()));
    const detail =
      missing.length === 0
        ? 'Database found; every schema field has a matching column.'
        : `Database found. Note: these fields have no matching column and will be skipped: ${missing.join(', ')}. ` +
          `Add columns with those exact names to capture them.`;
    return { ok: true, detail };
  },

  async send(result) {
    // Fetch the database's property types so each value is sent correctly.
    const dbRes = await fetch(`${NOTION}/databases/${process.env.NOTION_DATABASE_ID}`, {
      headers: headers(),
    });
    if (!dbRes.ok) throw new Error(`Notion database lookup failed (HTTP ${dbRes.status}).`);
    const db = (await dbRes.json()) as {
      properties: Record<string, { type: string }>;
    };

    const properties: Record<string, unknown> = {};
    for (const [propName, prop] of Object.entries(db.properties)) {
      const field = Object.keys(result).find((k) => k.toLowerCase() === propName.toLowerCase());
      if (!field) continue;
      const value = result[field];
      const converted = toNotionValue(prop.type, value);
      if (converted !== undefined) properties[propName] = converted;
    }

    const res = await fetch(`${NOTION}/pages`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        parent: { database_id: process.env.NOTION_DATABASE_ID },
        properties,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Notion rejected the new row (HTTP ${res.status}): ${body.slice(0, 300)}`);
    }
    const page = (await res.json()) as { url?: string };
    return page.url ? `added a row: ${page.url}` : 'added a row to the Notion database';
  },
};

// Convert a schema value into the property shape Notion expects.
function toNotionValue(propType: string, value: unknown): unknown {
  const text = value === null ? '' : Array.isArray(value) ? value.join(', ') : String(value);
  switch (propType) {
    case 'title':
      return { title: [{ text: { content: text.slice(0, 2000) } }] };
    case 'rich_text':
      return { rich_text: [{ text: { content: text.slice(0, 2000) } }] };
    case 'number': {
      const n = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(n) ? { number: n } : undefined;
    }
    case 'checkbox':
      return { checkbox: value === true };
    case 'select':
      return value === null ? undefined : { select: { name: text.slice(0, 100) } };
    case 'multi_select': {
      const items = Array.isArray(value) ? value : value === null ? [] : [text];
      return { multi_select: items.map((v) => ({ name: String(v).slice(0, 100) })) };
    }
    case 'date':
      return value === null ? undefined : { date: { start: text } };
    default:
      return undefined; // property types we don't handle are skipped
  }
}
