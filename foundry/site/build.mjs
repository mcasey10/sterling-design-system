#!/usr/bin/env node
// Builds the published website into the site folder (foundry.config.json `site.out`): the token reference
// (`tokens:site`, with the token CSS and fonts every page uses), the MCP server the pages may call (`mcp:build`), the
// design system's pages (`site:pages`, from `site.pages`), the code target's Storybook (`site.storybook`: which
// target, where under the site, with which environment), the folders copied as they are (`site.copy`; Sterling's: the
// AI export, which `check:ai` keeps in step with the sources), each slide deck's PDF (`site.decks`: <deck>/<deck>.pdf
// at decks/<deck>.pdf; no page links to them), and llms.txt (`site.llmsTxt`), written from the export's index
// (ai/llms.mjs). `check:site` checks the result (accessibility in every color mode, and every internal link).
//
// Usage: foundry site   (needs the code target's and Foundry's packages installed first)

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../config/load.mjs";
import { renderLlmsTxt } from "../ai/llms.mjs";

const { root, config } = loadConfig();
const SITE = config.site;
const out = resolve(root, SITE.out);
const foundry = join(dirname(fileURLToPath(import.meta.url)), "..", "bin", "foundry.mjs");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32", ...options });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const foundryRun = (...args) => run(process.execPath, [foundry, ...args], { shell: false });

// The token reference (and the token CSS and fonts every page uses). Then the MCP server, which a page may call for
// a real exchange, and the design system's pages.
foundryRun("tokens:site");
if (config.mcp) foundryRun("mcp:build");
foundryRun("site:pages");
// Storybook, built by the code target's own script. Its links back to the website come from the environment.
if (SITE.storybook) {
  const folder = resolve(root, config.targets[SITE.storybook.target].folder);
  const storybook = relative(folder, resolve(out, SITE.storybook.path)).split(sep).join("/");
  run("npm", ["run", "build-storybook", "--", "--output-dir", storybook], { cwd: folder, env: { ...process.env, ...SITE.storybook.env } });
}
// Folders copied as they are.
for (const { from, to } of SITE.copy ?? []) cpSync(resolve(root, from), resolve(out, to), { recursive: true });
// Slide decks: each deck's PDF (<decks>/<deck>/<deck>.pdf) at decks/<deck>.pdf. The PowerPoint files stay in the
// repository only.
if (SITE.decks) {
  mkdirSync(resolve(out, "decks"), { recursive: true });
  for (const deck of readdirSync(resolve(root, SITE.decks), { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const pdf = resolve(root, SITE.decks, deck.name, `${deck.name}.pdf`);
    if (existsSync(pdf)) cpSync(pdf, resolve(out, "decks", `${deck.name}.pdf`));
  }
}
// llms.txt: the entry point for AI tools, from the export's index.
if (SITE.llmsTxt) writeFileSync(resolve(out, SITE.llmsTxt), renderLlmsTxt(JSON.parse(readFileSync(resolve(root, config.ai.out, "index.json"), "utf8"))));
console.log(`Wrote ${SITE.out}/: the pages, tokens/, ${SITE.storybook ? `${SITE.storybook.path}, ` : ""}${(SITE.copy ?? []).map((c) => `${c.to}/`).join(", ")}${SITE.decks ? ", decks/" : ""}${SITE.llmsTxt ? `, and ${SITE.llmsTxt}` : ""}.`);
