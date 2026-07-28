// ============================================================================
// THE INPUT CONTRACT — how the work arrives
// ============================================================================
//
// An input source runs ONCE, before the agent starts thinking. It produces
// the unstructured text the agent will turn into structured output: a pasted
// email, the contents of a file, the text of a web page.
//
// This is different from a tool (agent/tools/contract.ts). An input is
// handed to the agent; a tool is something the agent chooses to reach for
// mid-thought. Fetching a URL can be either — if the URL *is* the work,
// it's an input; if the agent decides on its own to go look at a page,
// that's a tool.
//
// To point the agent at different work, edit `input` in config.ts.

export interface InputSource {
  name: string;

  // Returns the raw text to process, plus a short human label for logs
  // (e.g. the filename or URL it came from).
  load(): Promise<{ text: string; label: string }>;
}
