// Input: text pasted straight into config.ts. The fastest way to try the
// agent on your own material — no files, no setup, just paste and run.

import type { InputSource } from './contract.ts';

export function paste(text: string): InputSource {
  return {
    name: 'paste',
    async load() {
      if (!text.trim()) {
        throw new Error(
          'The pasted text in config.ts is empty. Paste the text you want the agent to process.',
        );
      }
      return { text, label: 'pasted text' };
    },
  };
}
