// A complete, working tool — and the template for every tool you'll write.
//
// It searches the plain-text documents in the knowledge/ folder by keyword.
// No database, no embeddings: read the files, score them by how many words
// from the query they contain, return the best matches. Deliberately simple,
// so you can see that a "tool" is just a function with a good description.
//
// It is NOT active until you add it to the list in index.ts (two commented
// lines there — that's the on switch).
//
// Ideas for your own version: swap the folder for your real docs; or replace
// run() entirely — query your database, call your CRM's API, check a
// calendar. The four fields stay the same.

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Tool } from './contract.ts';

const KNOWLEDGE_DIR = join(process.cwd(), 'knowledge');

export const lookupReference: Tool = {
  name: 'lookup_reference',

  // The model reads this to decide WHEN to call the tool. Note it describes
  // the trigger ("whenever the question involves..."), not just the mechanics.
  description:
    'Search the company reference documents (policies, SOPs, procedures) in the knowledge folder. ' +
    'Use this whenever a question involves a company policy, deadline, price, or procedure — ' +
    'even if you think you already know the answer.',

  inputSchema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'A few keywords to search for, e.g. "refund window annual plan".',
      },
    },
    required: ['query'],
  },

  async run(input) {
    const words = input.query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    let files: string[];
    try {
      files = (await readdir(KNOWLEDGE_DIR)).filter((f) => f.endsWith('.md') || f.endsWith('.txt'));
    } catch {
      return 'The knowledge folder does not exist. No documents to search.';
    }
    if (files.length === 0) return 'The knowledge folder is empty. No documents to search.';

    // Score each document: how many query words appear in it, how often.
    const scored: { file: string; score: number; text: string }[] = [];
    for (const file of files) {
      const text = await readFile(join(KNOWLEDGE_DIR, file), 'utf8');
      const lower = text.toLowerCase();
      let score = 0;
      for (const w of words) {
        let i = lower.indexOf(w);
        while (i !== -1) {
          score++;
          i = lower.indexOf(w, i + 1);
        }
      }
      if (score > 0) scored.push({ file, score, text });
    }

    if (scored.length === 0) {
      return `No documents matched "${input.query}". Available documents: ${files.join(', ')}.`;
    }

    // Return the top 2 documents in full — they're short. The model reads
    // this text and decides what (if anything) answers the question.
    scored.sort((a, b) => b.score - a.score);
    return scored
      .slice(0, 2)
      .map((s) => `=== ${s.file} ===\n${s.text.trim()}`)
      .join('\n\n');
  },
};
