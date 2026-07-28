// ============================================================================
// THE AGENT'S TOOLS — everything it's allowed to touch
// ============================================================================
//
// Right now this list is EMPTY: the agent can only reason about the text it's
// given. Watch what that means on the default question — it can't check the
// company docs, so it (correctly) escalates instead of guessing.
//
// To give it its first capability, uncomment the two marked lines below and
// run again. Same question, but now the terminal shows the agent choosing
// the tool, calling it, reading the result — and answering with a source.
//
// To add your own tool: copy example-lookup-reference.ts, change the four
// fields, and add it to this list. The contract is in contract.ts.

import type { Tool } from './contract.ts';
// import { lookupReference } from './example-lookup-reference.ts'; // ← 1 of 2

export const tools: Tool[] = [
  // lookupReference,                                               // ← 2 of 2
];
