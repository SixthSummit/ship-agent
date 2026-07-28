// ============================================================================
// CONFIG — the two-line edit
// ============================================================================
//
// Two decisions live here: where the work comes FROM, and where the result
// GOES. Everything about what the agent *does* lives in agent/skills/.

import { textFile, paste, fetchUrl } from './inputs/index.ts';
import {
  consoleDestination,
  jsonFile,
  slack,
  webhook,
  notion,
  googleSheet,
  googleDoc,
} from './destinations/index.ts';

// ── 1. Where the work comes from ────────────────────────────────────────────
export const input = textFile('inputs/samples/1-sop-question.txt');
// Other options:
//   textFile('inputs/samples/2-incoming-email.txt')   any text file
//   paste(`...paste your text here...`)               fastest way to try your own
//   fetchUrl('https://example.com')                   the text of a web page

// ── 2. Where the result goes ────────────────────────────────────────────────
export const destination = jsonFile;
// Other options (setup notes at the top of each file in destinations/):
//   consoleDestination   terminal only — nothing saved
//   jsonFile             a JSON file in output/          (no setup)
//   slack                a Slack channel                 (paste a webhook URL)
//   webhook              any URL that accepts JSON       (Zapier / Make / n8n / your API)
//   notion               a row in a Notion database      (token + database id)
//   googleSheet          a row in a Google Sheet         (service account — see file)
//   googleDoc            appended to a Google Doc        (service account — see file)
