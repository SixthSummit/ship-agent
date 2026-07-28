// Terminal formatting for the six labelled steps. Machinery — no need to edit.

const CYAN = '\x1b[36m';
const DIM = '\x1b[2m';
const BOLD = '\x1b[1m';
const RESET = '\x1b[0m';

const useColor = process.stdout.isTTY ?? false;

export function step(n: number, label: string, body: string): void {
  const head = `STEP ${n} · ${label}`;
  console.log(useColor ? `\n${BOLD}${CYAN}${head}${RESET}` : `\n${head}`);
  console.log(indent(body));
}

export function banner(text: string): void {
  const line = '─'.repeat(Math.min(72, Math.max(20, text.length)));
  console.log(useColor ? `\n${DIM}${line}${RESET}\n${text}\n${useColor ? DIM + line + RESET : line}` : `\n${line}\n${text}\n${line}`);
}

export function dim(text: string): string {
  return useColor ? `${DIM}${text}${RESET}` : text;
}

function indent(s: string): string {
  return s
    .split('\n')
    .map((l) => `  ${l}`)
    .join('\n');
}
