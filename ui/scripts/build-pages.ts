// Builds the website's pages that come from TypeScript: the design system's page modules (foundry.config.json
// `site.pages`; Sterling's are in content/site/), each written in the page shell (scripts/lib/page-shell.mjs). Writes
// the pages in the list's order, then copies the files each page lists, then prints the list's closing line.
// The token reference is built by scripts/build-token-site.mjs.
//
// Usage: npm run pages   (Sterling's AI page needs the MCP server built: npm run build in mcp/. scripts/build-site.mjs
//                         runs both as part of `npm run site`)

import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { SITE, loadPages } from "./site/context";
import type { PageList } from "./site/types";

const site = resolve(SITE.root, SITE.config.site!.out!);
const list: PageList = await loadPages();
for (const page of list.pages) {
  mkdirSync(dirname(resolve(site, page.out)), { recursive: true });
  writeFileSync(resolve(site, page.out), await page.build(SITE));
}
for (const page of list.pages) for (const [from, to] of page.copies?.(SITE) ?? []) copyFileSync(resolve(SITE.root, from), resolve(site, to));
console.log(list.done);
