// An excerpt read from a file (excerpts.ts), captioned with where it comes from; and a block of code.

import { esc } from "../../../../scripts/lib/page-shell.mjs";
import type { Excerpt } from "../excerpts";

export const code = (text: string) => `<pre><code>${esc(text)}</code></pre>`;

/** An excerpt, captioned with the file it comes from (and the commit, for code read from one). */
export function excerpt(e: Excerpt, commitUrl: (commit: string) => string): string {
  const from = e.commit
    ? `<code>${esc(e.source)}</code> as delivered, in commit <a href="${esc(commitUrl(e.commit))}">${esc(e.commit)}</a>`
    : `<code>${esc(e.source)}</code>`;
  return `<figure class="excerpt"><figcaption>${from}: ${esc(e.label)}</figcaption>${code(e.text)}</figure>`;
}

export const EXCERPT_CSS = `
.excerpt { margin: 12px 0 0; }
.excerpt figcaption { font-size: 13px; color: var(--color-text-secondary); margin-bottom: 4px; }
.excerpt pre { margin: 0; }
.excerpt pre, .excerpt pre code { white-space: pre-wrap; overflow-wrap: anywhere; }
`;
