// Release-date check: fails while the release placeholder (release.placeholder in foundry.config.json, RELEASE-DATE
// for Sterling) is still where the release date belongs. The version is set first, with the placeholder in its
// CHANGELOG heading (copied from there into the AI files, llms.txt, and the MCP server); the date is written in last,
// before the push. Run it before every push: it must pass.
//
// Checks the files the config lists (release.placeholderFiles), in its order: a name ending in "/" is a folder, and
// every file in it is checked. A file or folder that isn't there (not built yet) is skipped.
//
// Usage: npm run check:release-date

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { loadConfig } from "../foundry/config/load.mjs";

const { root, config } = loadConfig();
const PLACEHOLDER = config.release.placeholder;
const files = config.release.placeholderFiles
  .flatMap((file) => (file.endsWith("/") ? (existsSync(join(root, file)) ? readdirSync(join(root, file)).map((name) => `${file}${name}`) : []) : [file]))
  .filter((file) => existsSync(join(root, file)));

const found = files.filter((file) => readFileSync(join(root, file), "utf8").includes(PLACEHOLDER));
for (const file of found) console.error(`  ✗ ${relative(root, join(root, file)).replace(/\\/g, "/")} still has ${PLACEHOLDER}`);
console.log(
  `${files.length} files checked for the release-date placeholder — ${found.length} still have it.${found.length ? " Set the release date before pushing." : ""}`
);
process.exit(found.length ? 1 : 0);
