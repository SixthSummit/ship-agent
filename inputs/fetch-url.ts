// Input: the text of a web page. Fetches the URL, strips the HTML down to
// readable text, and hands that to the agent. Good enough for most marketing
// sites; it won't run JavaScript, so heavily app-like pages may come back thin.

import type { InputSource } from './contract.ts';

export function fetchUrl(url: string): InputSource {
  return {
    name: 'fetch-url',
    async load() {
      let res: Response;
      try {
        res = await fetch(url, {
          headers: { 'user-agent': 'Mozilla/5.0 (ship-agent)' },
          redirect: 'follow',
        });
      } catch {
        throw new Error(
          `Could not reach ${url}. Check the URL in config.ts and your internet connection.`,
        );
      }
      if (!res.ok) {
        throw new Error(`${url} responded with HTTP ${res.status}. Check the URL in config.ts.`);
      }
      const html = await res.text();
      const text = htmlToText(html);
      if (text.length < 100) {
        throw new Error(
          `${url} returned almost no readable text — it may require JavaScript to render. ` +
            `Try a different page (an About or Contact page often works better).`,
        );
      }
      return { text: text.slice(0, 100_000), label: url };
    },
  };
}

// Minimal HTML → text. Drops scripts/styles/tags, keeps visible words.
function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(br|p|div|li|h[1-6]|tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#?\w+;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*/g, '\n\n')
    .trim();
}
