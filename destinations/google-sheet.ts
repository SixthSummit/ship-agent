// Destination: a new row in a Google Sheet.
//
// Google has no simple "paste a key" write access — it requires a service
// account. It's a one-time ~10 minute setup, and `npm run doctor` verifies
// every step, so do it once and forget it:
//
//   1. Go to https://console.cloud.google.com — create a project (any name).
//   2. APIs & Services → Library → search "Google Sheets API" → Enable.
//      (For the Docs destination, also enable "Google Docs API".)
//   3. IAM & Admin → Service Accounts → Create service account (any name,
//      no roles needed) → Done.
//   4. Open the account → Keys → Add key → Create new key → JSON. A .json
//      file downloads — move it into this project folder.
//   5. In .env set GOOGLE_SERVICE_ACCOUNT_FILE to that filename, and
//      GOOGLE_SHEET_ID to the long code in your sheet's URL (between /d/
//      and the next /).
//   6. THE STEP EVERYONE MISSES: open the sheet → Share → share it with the
//      service account's email (it's client_email inside the .json file,
//      ends in .iam.gserviceaccount.com) as an Editor.
//   7. `npm run doctor` — it checks all of the above and tells you exactly
//      what's missing.
//
// Each run appends one row. Row columns = your schema fields, in order; a
// header row is written automatically if the sheet is empty.

import type { Destination } from './contract.ts';
import { outputFields } from '../agent/skills/schema.ts';
import { loadServiceAccount, getAccessToken, explainAccessError } from './google-auth.ts';

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
const API = 'https://sheets.googleapis.com/v4/spreadsheets';

export const googleSheet: Destination = {
  name: 'google-sheet',
  requiredEnv: ['GOOGLE_SERVICE_ACCOUNT_FILE', 'GOOGLE_SHEET_ID'],

  async check() {
    const sheetId = process.env.GOOGLE_SHEET_ID;
    if (!sheetId) {
      return {
        ok: false,
        problem: 'GOOGLE_SHEET_ID is empty in your .env file.',
        fix: "Copy the long code from your sheet's URL (between /d/ and the next /) into .env.",
      };
    }
    const sa = await loadServiceAccount();
    if (!sa.ok) return sa.check;
    const auth = await getAccessToken(sa.key, SCOPE);
    if (!auth.ok) return auth.check;

    const res = await fetch(`${API}/${sheetId}?fields=properties.title`, {
      headers: { authorization: `Bearer ${auth.token}` },
    });
    if (!res.ok) return explainAccessError(res.status, 'spreadsheet', sheetId, sa.key.client_email);
    const meta = (await res.json()) as { properties: { title: string } };
    return { ok: true, detail: `Connected to the sheet "${meta.properties.title}".` };
  },

  async send(result) {
    const sheetId = process.env.GOOGLE_SHEET_ID!;
    const sa = await loadServiceAccount();
    if (!sa.ok) throw new Error(`${sa.check.problem} Run: npm run doctor`);
    const auth = await getAccessToken(sa.key, SCOPE);
    if (!auth.ok) throw new Error(`${auth.check.problem} Run: npm run doctor`);
    const headers = { authorization: `Bearer ${auth.token}`, 'content-type': 'application/json' };

    const fieldNames = [...Object.keys(outputFields), 'fields_not_found'];

    // Values are written RAW, not USER_ENTERED: the agent's output is
    // untrusted input to the sheet, and USER_ENTERED would let a value like
    // "=HYPERLINK(...)" execute as a live formula. RAW means everything lands
    // as literal text (dates included) — safe beats convenient here.

    // If the sheet is empty, write a header row first.
    const probe = await fetch(`${API}/${sheetId}/values/A1:A1`, { headers });
    if (probe.ok) {
      const data = (await probe.json()) as { values?: string[][] };
      if (!data.values) {
        await fetch(`${API}/${sheetId}/values/A1:append?valueInputOption=RAW`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ values: [['timestamp', ...fieldNames]] }),
        });
      }
    }

    const row = [
      new Date().toISOString(),
      ...fieldNames.map((f) => {
        const v = result[f];
        return v === null || v === undefined ? '' : Array.isArray(v) ? v.join(', ') : String(v);
      }),
    ];
    const res = await fetch(`${API}/${sheetId}/values/A1:append?valueInputOption=RAW`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ values: [row] }),
    });
    if (!res.ok) {
      throw new Error(`Google Sheets rejected the row (HTTP ${res.status}). Run: npm run doctor`);
    }
    return `appended a row to https://docs.google.com/spreadsheets/d/${sheetId}`;
  },
};
