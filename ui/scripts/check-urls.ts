// Address check: the design system's public addresses are written once, in its addresses module (foundry.config.json
// addresses.module; for Sterling, definitions/site.ts, or for the ones the Figma plugin uses, addresses.pluginModule,
// definitions/pluginAddresses.ts, which site.ts re-exports). Fails if:
//   • source code (a .ts, .tsx, .mjs, or .js file) writes one of its addresses itself instead of importing it
//     from the addresses module;
//   • the view-only Figma file (addresses.viewOnly) is linked anywhere but the addresses module and the maintainer
//     documents (addresses.maintainerDocs): everyone else gets the Figma Community page (addresses.community);
//   • a document or generated file links one of its addresses that the module doesn't name as a page
//     (addresses.pages): a page of the website that doesn't exist, or an old address such as the token reference at
//     the site's root path.
// Its own addresses: the website (addresses.website), the repository (addresses.repository) and its raw files
// (addresses.raw), and any Figma file or Community page on the Community page's host.
//
// Usage: npm run check:urls

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadConfig } from "../../foundry/config/load.mjs";
import type { FoundryConfig } from "../../foundry/config/types";

const loaded = loadConfig();
const root: string = loaded.root;
const config = loaded.config as FoundryConfig;
const A = config.addresses as Required<NonNullable<FoundryConfig["addresses"]>>;
const module_: Record<string, unknown> = await import(pathToFileURL(resolve(root, A.module)).href);
/** An address constant of the module, by the name the config gives. */
const address = (name: string) => {
  const value = module_[name];
  if (typeof value !== "string") throw new Error(`${A.module} has no address named ${name}`);
  return value;
};
const WEBSITE_URL = address(A.website);
const REPOSITORY_URL = address(A.repository);
const RAW_URL = address(A.raw);
const FIGMA_COMMUNITY_URL = address(A.community);
const FIGMA_FILE_URL = address(A.viewOnly);

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" })
  .split("\n")
  .filter((f) => f && !/package-lock\.json$|\.(png|svg|jpg|woff2?|tgz|ico)$/i.test(f));

const SITE_FILE = A.module;
const PLUGIN_ADDRESSES = A.pluginModule;
const THIS_FILE = relative(root, fileURLToPath(import.meta.url)).split("\\").join("/");
const MAINTAINER_DOCS = new Set([...A.maintainerDocs, SITE_FILE]);
const FIGMA_FILE_ID = FIGMA_FILE_URL.split("/design/")[1].split("/")[0];

/** The start of each of its own addresses, without the scheme or a closing slash. */
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const bare = (url: string) => url.replace(/^https:\/\//, "").replace(/\/$/, "");
const repositoryPath = new URL(REPOSITORY_URL).pathname;
if (!new URL(RAW_URL).pathname.startsWith(`${repositoryPath}/`)) throw new Error(`${A.raw} isn't under the repository's path (${repositoryPath})`);
const OWN = [bare(WEBSITE_URL), bare(REPOSITORY_URL), `${new URL(RAW_URL).host}${repositoryPath}`].map(escape);
const FIGMA = `${escape(new URL(FIGMA_COMMUNITY_URL).host)}\\/(?:design|file|community\\/file)\\/[A-Za-z0-9]+`;
/** Every address of its own: the website, the repository and its raw files, and the Figma file and page. */
const OWN_ADDRESS = new RegExp(`https:\\/\\/(?:${[...OWN, FIGMA].join("|")})[^\\s"'\`)<>\\]]*`, "g");
/** The addresses a document may link: each named in the addresses module, as a whole address or the start of one. */
const PAGES = A.pages.map(address);
const allowed = (url: string, file: string) => {
  const clean = url.replace(/[.,;:]+$/, "");
  if (clean.startsWith(FIGMA_FILE_URL) || clean.includes(FIGMA_FILE_ID)) return MAINTAINER_DOCS.has(file);
  if (clean.startsWith(FIGMA_COMMUNITY_URL)) return true;
  if (clean.startsWith(RAW_URL) || clean.startsWith(REPOSITORY_URL)) return true;
  // The website: its home page (with or without an anchor), or one of its pages.
  if (clean === WEBSITE_URL || clean.startsWith(`${WEBSITE_URL}#`)) return true;
  return PAGES.some((page) => clean.startsWith(page));
};

const problems: string[] = [];
let checked = 0;
for (const file of files) {
  if (file === SITE_FILE || file === PLUGIN_ADDRESSES || file === THIS_FILE) continue;
  let text: string;
  try {
    text = readFileSync(resolve(root, file), "utf8");
  } catch {
    continue;
  }
  const code = /\.(ts|tsx|mjs|js)$/.test(file);
  for (const match of text.matchAll(OWN_ADDRESS)) {
    checked++;
    const url = match[0];
    const line = text.slice(0, match.index).split("\n").length;
    if (code) problems.push(`${file}:${line}: writes ${url} itself; import it from ${SITE_FILE}`);
    else if (!allowed(url, file)) {
      problems.push(
        url.includes(FIGMA_FILE_ID)
          ? `${file}:${line}: links the view-only Figma file; link the Figma Community page (${A.community})`
          : `${file}:${line}: ${url} isn't an address named in ${SITE_FILE}`
      );
    }
  }
  if (!code && text.includes(FIGMA_FILE_ID) && !MAINTAINER_DOCS.has(file) && ![...text.matchAll(OWN_ADDRESS)].some((m) => m[0].includes(FIGMA_FILE_ID))) {
    problems.push(`${file}: names the view-only Figma file; link the Figma Community page`);
  }
}

for (const problem of problems) console.error(`  ✗ ${problem}`);
console.log(`${checked} ${config.designSystem.name} addresses checked in ${files.length} files against ${SITE_FILE} — ${problems.length} problem(s).`);
process.exit(problems.length ? 1 : 0);
