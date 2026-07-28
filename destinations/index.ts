// The places a result can land. config.ts picks one.
//
//   No setup:        consoleDestination, jsonFile
//   Paste one value: slack, webhook, notion
//   One-time setup:  googleSheet, googleDoc  (service account — see google-sheet.ts)

export { consoleDestination } from './console.ts';
export { jsonFile } from './json-file.ts';
export { slack } from './slack.ts';
export { webhook } from './webhook.ts';
export { notion } from './notion.ts';
export { googleSheet } from './google-sheet.ts';
export { googleDoc } from './google-doc.ts';
export type { Destination } from './contract.ts';
