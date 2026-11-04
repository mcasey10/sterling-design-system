// Builds the website's pages that come from TypeScript: the design system's page modules (foundry.config.json
// `site.pages`; Sterling's are in content/site/), each written in the page shell (shell.mjs). Writes the pages in the
// list's order, then copies the files each page lists, then prints the list's closing line. The token reference is
// built by tokens/site.mjs.
//
// Usage: foundry site:pages   (a page that shows an MCP exchange needs the server built: foundry mcp:build. `foundry
//                              site` runs both)

import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { SITE, loadPages } from "./context";
import type { PageList } from "./types";

const site = resolve(SITE.root, SITE.config.site!.out!);
const list: PageList = await loadPages();
for (const page of list.pages) {
  mkdirSync(dirname(resolve(site, page.out)), { recursive: true });
  writeFileSync(resolve(site, page.out), await page.build(SITE));
}
for (const page of list.pages) for (const [from, to] of page.copies?.(SITE) ?? []) copyFileSync(resolve(SITE.root, from), resolve(site, to));
console.log(list.done);
