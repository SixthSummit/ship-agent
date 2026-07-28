// Destination: appends a formatted entry to the end of a Google Doc.
//
// Setup is identical to the Google Sheet destination — the full steps are in
// the comment at the top of destinations/google-sheet.ts. Differences:
//   - enable the "Google Docs API" (step 2),
//   - set GOOGLE_DOC_ID in .env (the code in the doc's URL between /d/ and /),
//   - share the DOC with the service-account email (step 6).

import type { Destination } from './contract.ts';
import type { AgentResult } from '../agent/skills/schema.ts';
import { loadServiceAccount, getAccessToken, explainAccessError } from './google-auth.ts';

const SCOPE = 'https://www.googleapis.com/auth/documents';
const API = 'https://docs.googleapis.com/v1/documents';

export const googleDoc: Destination = {
  name: 'google-doc',
  requiredEnv: ['GOOGLE_SERVICE_ACCOUNT_FILE', 'GOOGLE_DOC_ID'],

  async check() {
    const docId = process.env.GOOGLE_DOC_ID;
    if (!docId) {
      return {
        ok: false,
        problem: 'GOOGLE_DOC_ID is empty in your .env file.',
        fix: "Copy the long code from your doc's URL (between /d/ and the next /) into .env.",
      };
    }
    const sa = await loadServiceAccount();
    if (!sa.ok) return sa.check;
    const auth = await getAccessToken(sa.key, SCOPE);
    if (!auth.ok) return auth.check;

    const res = await fetch(`${API}/${docId}?fields=title`, {
      headers: { authorization: `Bearer ${auth.token}` },
    });
    if (!res.ok) return explainAccessError(res.status, 'document', docId, sa.key.client_email);
    const meta = (await res.json()) as { title: string };
    return { ok: true, detail: `Connected to the doc "${meta.title}".` };
  },

  async send(result) {
    const docId = process.env.GOOGLE_DOC_ID!;
    const sa = await loadServiceAccount();
    if (!sa.ok) throw new Error(`${sa.check.problem} Run: npm run doctor`);
    const auth = await getAccessToken(sa.key, SCOPE);
    if (!auth.ok) throw new Error(`${auth.check.problem} Run: npm run doctor`);

    const res = await fetch(`${API}/${docId}:batchUpdate`, {
      method: 'POST',
      headers: { authorization: `Bearer ${auth.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              endOfSegmentLocation: { segmentId: '' },
              text: formatForDoc(result),
            },
          },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`Google Docs rejected the update (HTTP ${res.status}). Run: npm run doctor`);
    }
    return `appended to https://docs.google.com/document/d/${docId}`;
  },
};

function formatForDoc(result: AgentResult): string {
  const stamp = new Date().toLocaleString();
  const lines = Object.entries(result).map(([k, v]) => {
    const value = v === null ? '—' : Array.isArray(v) ? v.join(', ') || '—' : String(v);
    return `${k}: ${value}`;
  });
  return `\n────────  ${stamp}  ────────\n${lines.join('\n')}\n`;
}
