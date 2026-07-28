// Input: the contents of a text file. Point it at one of the samples in
// inputs/samples/, or at any .txt/.md file of your own.

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { InputSource } from './contract.ts';

export function textFile(path: string): InputSource {
  return {
    name: 'text-file',
    async load() {
      const full = resolve(process.cwd(), path);
      let text: string;
      try {
        text = await readFile(full, 'utf8');
      } catch {
        throw new Error(
          `Could not read the input file "${path}". Check the path in config.ts — ` +
            `sample inputs live in inputs/samples/.`,
        );
      }
      return { text, label: path };
    },
  };
}
