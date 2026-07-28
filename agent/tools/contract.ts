// ============================================================================
// THE TOOL CONTRACT — what the agent can reach for MID-THOUGHT
// ============================================================================
//
// An agent is three things: a MODEL (the reasoning), SKILLS (instructions +
// output schema), and TOOL ACCESS (what it can touch). This file is the shape
// of that third thing.
//
// A tool is how the agent looks something up that isn't in the prompt —
// a document, a database, a website, a calendar. The model decides on its
// own, mid-reasoning, whether to call it. That decision is the "agentic" part.
//
// Compare with the other two contracts:
//   inputs/contract.ts        — how the work ARRIVES (once, before the loop)
//   destinations/contract.ts  — where the answer GOES  (once, after the loop)
//   this file                 — what the agent can consult DURING the loop
//
// Every tool you will ever write fits these four fields. See
// example-lookup-reference.ts next to this file for a complete, working one.

export interface Tool {
  // What the model calls it. Lowercase with underscores, like a function name.
  name: string;

  // THE MOST IMPORTANT FIELD. The model reads this sentence to decide WHEN
  // to use the tool. Describe the situation that should trigger it, not just
  // what it does. "Search the company's policy documents. Use this whenever
  // the question involves a policy, deadline, or procedure" beats "searches
  // documents".
  description: string;

  // What the model must hand you when it calls the tool, as JSON Schema.
  // Keep it to one or two fields. Each property's "description" tells the
  // model how to fill it in.
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: string; description: string }>;
    required: string[];
  };

  // Your code. Takes the input the model produced, returns plain text the
  // model will read. If something goes wrong, return a sentence explaining
  // what went wrong — the model reads errors too, and can recover.
  run(input: Record<string, string>): Promise<string>;
}
