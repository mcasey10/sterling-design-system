// Text on the website: addresses on the website itself made relative, and inline text with `code` and links.

import { esc } from "../../../../scripts/lib/page-shell.mjs";
import { WEBSITE_URL } from "../context";

/** An address on this website, made relative to a page `base` levels below the root, so the site works wherever it's served. */
export const local = (url: string, base: string) => (url.startsWith(WEBSITE_URL) ? base + url.slice(WEBSITE_URL.length) || "./" : url);
/** Text with `backticks` for code; addresses become links (relative ones for this website, from the root). */
export const inlineText = (text: string, base = "") =>
  esc(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\((https:\/\/[^\s)]+)\)/g, (_, url) => `(<a href="${esc(local(url, base))}">${esc(url.replace(/^https:\/\//, "").replace(/\/$/, ""))}</a>)`);
