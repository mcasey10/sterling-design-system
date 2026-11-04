// Excerpt check: every page that shows excerpts read from files (a page module's `excerpts`; Sterling's AI page) can
// still read them. Fails if a selector finds nothing or more than one thing (a renamed key, entry, or symbol), if
// code has changed since the commit the page says it was delivered in, or if what the page calls (Sterling's: the MCP
// exchange) can't be made. The same selectors run when the page builds; this runs them without building the site.
// One line per page, saying what it covers.
//
// Usage: npm run check:excerpts   (Sterling's needs the MCP server built, npm run build in mcp/, and the repository's
//                                  history: a CI checkout with fetch-depth: 0)

import { SITE, loadPages } from "./site/context";
import type { PageList } from "./site/types";

const list: PageList = await loadPages();
let problemCount = 0;
for (const page of list.pages) {
  if (!page.excerpts) continue;
  const problems = await page.excerpts.problems(SITE);

for (const problem of problems) console.error(`  ✗ ${problem}`);
  console.log(`${page.excerpts.what} — ${problems.length} problem(s).`);
  problemCount += problems.length;
}
process.exit(problemCount ? 1 : 0);
