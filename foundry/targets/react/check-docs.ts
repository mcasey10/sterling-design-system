// Documentation link check: every published component has the Storybook Docs page its Figma documentation
// link would open when DOCS_TARGET is "storybook" (the React target's documentation registry,
// targets.react.storybook.docs in foundry.config.json). The components are the target's definitions; the icons
// share one page (storybook.iconDocs). Exits 1 if a page is missing.
//
// Usage: foundry check:docs   (needs the built Storybook: run `npm run build-storybook` first)

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { ComponentDef } from "../../format/components";
import { reactTarget } from "./target.mjs";

const { target, path, fromFolder } = reactTarget();
if (!target.storybook) {
  console.error("foundry.config.json has no targets.react.storybook: there is no Storybook to check.");
  process.exit(1);
}
const importFrom = async (file: string) => import(pathToFileURL(path(file)).href);
const COMPONENTS: Record<string, ComponentDef> = (await importFrom(target.definitions)).COMPONENTS;
const { DOCS_TARGET, STORYBOOK_URL, storybookDocsId } = (await importFrom(target.storybook.docs)) as {
  DOCS_TARGET: string;
  STORYBOOK_URL: string;
  storybookDocsId: (name: string) => string;
};

const index = join(path(target.storybook.static), "index.json");
if (!existsSync(index)) {
  console.error(`${fromFolder(target.storybook.static)}/ is missing. Run \`npm run build-storybook\` first.`);
  process.exit(1);
}
const pages = new Set(Object.values(JSON.parse(readFileSync(index, "utf8")).entries as Record<string, { id: string; type: string }>).filter((entry) => entry.type === "docs").map((entry) => entry.id));
// Every defined component, plus the icons, which share one page (when the design system has icons).
const names = [...Object.keys(COMPONENTS), ...(target.storybook.iconDocs ? [target.storybook.iconDocs] : [])];
const missing = names.filter((name) => !pages.has(storybookDocsId(name)));
for (const name of missing) console.error(`  ✗ ${name}: no Storybook Docs page "${storybookDocsId(name)}"`);
console.log(
  `${names.length - missing.length} of ${names.length} documentation targets have a Storybook Docs page — ${missing.length} missing. ` +
    `Links point to ${DOCS_TARGET === "storybook" ? STORYBOOK_URL : "the Figma file (DOCS_TARGET is \"figma\")"}.`
);
process.exit(missing.length ? 1 : 0);
