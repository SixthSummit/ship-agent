// The three ways work can arrive. config.ts picks one.
export { paste } from './paste.ts';
export { textFile } from './text-file.ts';
export { fetchUrl } from './fetch-url.ts';
export type { InputSource } from './contract.ts';
