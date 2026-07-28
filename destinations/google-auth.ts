// Shared Google service-account auth for the Sheets and Docs destinations.
// Machinery — the setup instructions live at the top of google-sheet.ts.

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { JWT } from 'google-auth-library';
import type { DestinationCheck } from './contract.ts';

interface ServiceAccountKey {
  client_email: string;
  private_key: string;
}

// The failing half of DestinationCheck — so callers can read .problem/.fix.
type FailCheck = Extract<DestinationCheck, { ok: false }>;

export async function loadServiceAccount(): Promise<
  { ok: true; key: ServiceAccountKey } | { ok: false; check: FailCheck }
> {
  const path = process.env.GOOGLE_SERVICE_ACCOUNT_FILE;
  if (!path) {
    return {
      ok: false,
      check: {
        ok: false,
        problem: 'GOOGLE_SERVICE_ACCOUNT_FILE is empty in your .env file.',
        fix:
          'Follow the setup steps at the top of destinations/google-sheet.ts to create a ' +
          'service-account key, save the downloaded .json file into this folder, and put its ' +
          'filename in .env (e.g. GOOGLE_SERVICE_ACCOUNT_FILE=my-project.credentials.json).',
      },
    };
  }
  let raw: string;
  try {
    raw = await readFile(resolve(process.cwd(), path), 'utf8');
  } catch {
    return {
      ok: false,
      check: {
        ok: false,
        problem: `Cannot find the key file "${path}".`,
        fix: 'Check the filename in .env matches the .json file you downloaded, and that the file is in this project folder.',
      },
    };
  }
  let key: ServiceAccountKey;
  try {
    key = JSON.parse(raw) as ServiceAccountKey;
    if (!key.client_email || !key.private_key) throw new Error('missing fields');
  } catch {
    return {
      ok: false,
      check: {
        ok: false,
        problem: `"${path}" is not a valid service-account key file.`,
        fix: 'Re-download the key: Google Cloud Console → IAM & Admin → Service Accounts → your account → Keys → Add key → JSON.',
      },
    };
  }
  return { ok: true, key };
}

export async function getAccessToken(
  key: ServiceAccountKey,
  scope: string,
): Promise<{ ok: true; token: string } | { ok: false; check: FailCheck }> {
  try {
    const jwt = new JWT({ email: key.client_email, key: key.private_key, scopes: [scope] });
    const { token } = await jwt.getAccessToken();
    if (!token) throw new Error('no token returned');
    return { ok: true, token };
  } catch (err) {
    return {
      ok: false,
      check: {
        ok: false,
        problem: `Google refused to issue an access token for ${key.client_email}.`,
        fix:
          'The key may have been deleted or the service account disabled. Create a fresh key in ' +
          'Google Cloud Console → IAM & Admin → Service Accounts, and make sure the relevant API ' +
          '(Sheets or Docs) is enabled for the project.',
      },
    };
  }
}

// The single most common Google failure: the sheet/doc was never shared with
// the service account. This turns that 403/404 into the exact fix.
export function explainAccessError(
  status: number,
  kind: 'spreadsheet' | 'document',
  id: string,
  serviceEmail: string,
): FailCheck {
  if (status === 403 || status === 404) {
    return {
      ok: false,
      problem: `Google says this ${kind} doesn't exist or the agent can't see it.`,
      fix:
        `Open the ${kind} in your browser, click Share, and share it with:\n` +
        `      ${serviceEmail}\n` +
        `    (as an Editor). Also double-check the id in .env — it's the long code in the ` +
        `${kind}'s URL between /d/ and the next /.`,
    };
  }
  return {
    ok: false,
    problem: `Google responded with HTTP ${status} for ${kind} ${id}.`,
    fix: 'Wait a minute and re-run doctor. If it persists, check the id in .env.',
  };
}
