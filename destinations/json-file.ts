// Destination: a JSON file in output/. Nothing to configure. Each run gets
// its own timestamped file you can open, inspect, or feed to another program.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Destination } from './contract.ts';

const OUTPUT_DIR = join(process.cwd(), 'output');

export const jsonFile: Destination = {
  name: 'json-file',
  requiredEnv: [],

  async check() {
    try {
      await mkdir(OUTPUT_DIR, { recursive: true });
      return { ok: true, detail: 'Writes JSON files into the output/ folder.' };
    } catch {
      return {
        ok: false,
        problem: 'Cannot create the output/ folder in this project.',
        fix: 'Check that you have permission to write files in this folder.',
      };
    }
  },

  async send(result) {
    await mkdir(OUTPUT_DIR, { recursive: true });
    const name = new Date().toISOString().replace(/[:.]/g, '-') + '.json';
    await writeFile(join(OUTPUT_DIR, name), JSON.stringify(result, null, 2));
    return `wrote output/${name}`;
  },
};
