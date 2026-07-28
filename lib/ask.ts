// A prompt that works whether a human is typing or answers are piped in.
// (Plain readline.question drops lines that arrive before it's called —
// this buffers them.) Machinery — no need to edit.

import { createInterface } from 'node:readline';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const pending: string[] = [];
const waiters: ((line: string) => void)[] = [];
let closed = false;

rl.on('line', (line) => {
  const waiter = waiters.shift();
  if (waiter) waiter(line);
  else pending.push(line);
});

rl.on('close', () => {
  closed = true;
  // Input ended (ctrl-D or end of piped answers): unblock anyone waiting.
  while (waiters.length > 0) waiters.shift()!('');
});

export function ask(question: string): Promise<string> {
  process.stdout.write(question);
  const buffered = pending.shift();
  if (buffered !== undefined) {
    process.stdout.write(buffered + '\n');
    return Promise.resolve(buffered);
  }
  if (closed) return Promise.resolve('');
  return new Promise((resolve) => waiters.push(resolve));
}

export function closeAsk(): void {
  rl.close();
}
