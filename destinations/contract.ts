// ============================================================================
// THE DESTINATION CONTRACT — where the answer goes
// ============================================================================
//
// A destination runs ONCE, after the agent has produced (and passed the check
// on) its structured output. It delivers that output somewhere useful: the
// terminal, a file, Slack, Notion, a Google Sheet.
//
// Every destination must be able to explain itself to a non-technical person.
// That's why check() doesn't return true/false — it returns either what's
// working or BOTH what's wrong AND how to fix it. `npm run doctor` prints
// these sentences verbatim, so write them for a human, not a log file.
//
// To change where results land, edit `destination` in config.ts. One line.

import type { AgentResult } from '../agent/skills/schema.ts';

export type DestinationCheck =
  | { ok: true; detail: string } // e.g. "Webhook URL is set and responded to a ping."
  | { ok: false; problem: string; fix: string }; // plain English, both fields required

export interface Destination {
  name: string;

  // Which .env values this destination needs. Doctor checks these first and
  // tells the user exactly which line of .env to fill in.
  requiredEnv: readonly string[];

  // Verify this destination is actually reachable — make a real (harmless)
  // call if possible. Runs during `npm run doctor`, never during a normal run.
  check(): Promise<DestinationCheck>;

  // Deliver the result. Returns a short sentence saying where it landed
  // (e.g. "Posted to #ops-alerts" or "Wrote output/2026-07-28.json") —
  // printed at the end of every run so the user can go look.
  send(result: AgentResult): Promise<string>;
}
