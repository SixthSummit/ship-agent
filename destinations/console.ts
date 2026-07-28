// Destination: the terminal. Nothing to configure — the zero-setup default.

import type { Destination } from './contract.ts';

export const consoleDestination: Destination = {
  name: 'console',
  requiredEnv: [],

  async check() {
    return { ok: true, detail: 'Prints to this terminal. Nothing to configure.' };
  },

  async send(result) {
    console.log('\n' + JSON.stringify(result, null, 2));
    return 'printed above';
  },
};
