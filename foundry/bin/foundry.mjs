#!/usr/bin/env node
// foundry [--config <file>] <command> [args]
//
// Finds the design system's foundry.config.json (by walking up from the working folder, or --config), validates
// it, and runs the command. A command runs as its own Node process, in the same working folder, with every
// argument after its name passed on unchanged and FOUNDRY_CONFIG set to the config's path; TypeScript commands run
// through Foundry's own tsx. Exit code: the command's, or 1 if the config can't be used.

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ConfigError, FORMATS, SCHEMA_FILE, loadConfig } from "../config/load.mjs";

const foundry = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);

/**
 * Every command, by name. `file` is relative to Foundry's folder; `args` come before the user's; `tsx` runs it
 * through tsx; `builtIn` is handled here. `config: false` runs without a design system (Foundry's own checks).
 */
const COMMANDS = {
  "tokens:css": { file: "tokens/build-css.mjs", about: "Write the token CSS (dist/tokens.css, or the file given)" },
  contrast: { file: "tokens/contrast.mjs", about: "WCAG contrast of every pair in the token file's contrast rules" },
  "contrast:failures": { file: "tokens/contrast.mjs", args: ["--failures-only"], about: "The same, listing only failing pairs" },
  "check:tokens": { file: "tokens/check.mjs", about: "Token descriptions, versions, and the name rule" },
  diagrams: { file: "tokens/render-diagrams.mjs", about: "Render every Mermaid diagram (themed ones per color mode)" },
  "check:diagrams": { file: "tokens/check-diagrams.mjs", about: "Every diagram's SVGs are current with their source" },
  "export:ai": { file: "ai/write.ts", tsx: true, about: "Write the AI export (ai.out): index, components, tokens (DTCG), guidelines" },
  "check:ai": { file: "ai/check.ts", tsx: true, about: "The committed export matches the sources; entries complete; llms.txt links" },
  "mcp:build": { file: "mcp/build.mjs", about: "Copy the export into the server package and bundle the MCP server (--data-only: copy only)" },
  "mcp:typecheck": { file: "mcp/typecheck.mjs", about: "Type-check the MCP server against the design system's profile, config and export copy" },
  "mcp:test": { file: "mcp/test/run.mjs", about: "The MCP tests: framework tests on a made-up design system, then the built server and the design system's fixture" },
  "mcp:show": { file: "mcp/show.mjs", about: "Print each MCP tool's description and two sample replies, for reviewing wording" },
  "tokens:site": { file: "tokens/site.mjs", tsx: true, about: "Write the token reference (site.out/tokens/), the token CSS beside it, and the fonts" },
  "site:pages": { file: "site/pages.ts", tsx: true, about: "Write the design system's pages (site.pages) in the page shell, and the files they copy" },
  site: { file: "site/build.mjs", about: "Build the whole website: token reference, MCP server, pages, Storybook, copied folders, decks, llms.txt" },
  "site:serve": { file: "site/serve.mjs", about: "Serve the built site at http://localhost:6008 (or the port given)" },
  "check:site": { file: "site/check.mjs", about: "Every page in headless Chrome: axe in every color mode, step-throughs by keyboard, phone width, links, menus" },
  "check:excerpts": { file: "site/check-excerpts.ts", tsx: true, about: "Every page's excerpts can still be read from their sources (without building the site)" },
  "docs:sync": { file: "docs/sync.ts", tsx: true, about: "Write the parts of the docs that come from data (docs.sync)" },
  "check:docs-sync": { file: "docs/sync.ts", tsx: true, args: ["--check"], about: "Fail if any generated part of the docs is out of date" },
  "check:release-date": { file: "checks/release-date.mjs", about: "The release placeholder is gone from every file that carries the release date" },
  "check:urls": { file: "checks/urls.ts", tsx: true, about: "Every address is written once, in the addresses module; documents link only its pages" },
  "check:decks": { file: "checks/decks.mjs", about: "Every .pptx and .pdf: banned terms (with a list), local paths, author and company metadata" },
  "check:terms": { file: "checks/terms.mjs", about: "Banned and restricted terms in every text file and the built site (lists by argument or environment)" },
  "check:paths": { file: "checks/paths.mjs", about: "Local paths and user folders in every text file and the built site" },
  "check:demo-session": { file: "checks/replay-record.mjs", about: "The replay record has no local path or unknown address, and the shape the replay page expects" },
  "demo:kit": { file: "release/demo-kit.mjs", about: "Build the demo kit (release.demoKit): the package, the MCP server, the data and the design in the template" },
  "demo:extract": { file: "release/demo-extract.ts", tsx: true, about: "Write the replay record from a demo session's transcript (--banned <file>; --out, --answers)" },
  "demo:transcript": { file: "release/demo-transcript.mjs", about: "Print a demo session's MCP calls and an isolation audit from its transcript (--json)" },
  "figma:fingerprint": { file: "release/figma-fingerprint.mjs", about: "Print the use_figma call that fingerprints a Figma file, or compare two fingerprints" },
  "check:parity": { file: "targets/react/check-parity.ts", tsx: true, about: "The React target's coded components follow their definitions and contract; every defined component is coded" },
  "check:css": { file: "targets/react/check-css.mjs", about: "Every design value in the React target's CSS and inline styles is a token" },
  "check:examples": { file: "targets/react/check-examples.mjs", about: "The React target's examples import only what targets.react.examples allows and use no internal class names" },
  "check:a11y": { file: "targets/react/check-a11y.mjs", about: "axe on every story of the built Storybook, in every color mode (a part of a story id: only those)" },
  "check:interactions": { file: "targets/react/check-interactions.mjs", about: "Every story with a play function, in headless Chrome: fails if one throws or doesn't finish" },
  "check:docs": { file: "targets/react/check-docs.ts", tsx: true, about: "Every defined component (and the icons) has the Storybook Docs page its documentation link opens" },
  package: { file: "targets/react/package.mjs", about: "Build and pack the React target's package (its Vite and tsc run in the target's folder)" },
  "check:plugin": { file: "plugin/check.mjs", about: "The Figma plugin's manifest matches figma.plugin; pages, examples, pinned modes and aliases agree with the config" },
  "check:config": { builtIn: checkConfig, about: "Validate foundry.config.json against Foundry's schema" },
  typecheck: { builtIn: typecheck, config: false, about: "Type-check Foundry's own code, then the design system's content modules" },
};

function usage() {
  const width = Math.max(...Object.keys(COMMANDS).map((name) => name.length));
  return [
    "Usage: foundry [--config <file>] <command> [args]",
    "",
    "Commands:",
    ...Object.entries(COMMANDS).map(([name, command]) => `  ${name.padEnd(width)}  ${command.about}`),
  ].join("\n");
}

/** A path as the user would type it from the working folder, with forward slashes. */
const shown = (path) => (relative(process.cwd(), path) || path).split("\\").join("/");

function checkConfig({ file, config }) {
  console.log(`${shown(file)}: format ${config.format} (${config.designSystem.name}), valid against ${shown(SCHEMA_FILE)} — 0 problem(s).`);
  return 0;
}

/**
 * Foundry's own code; then, when run inside a design system, the content modules its config names (the AI export's
 * words, the MCP profile, the site's page list and token reference words, the docs-sentence table), with Foundry's compiler settings, so they match the formats Foundry reads.
 */
function typecheck() {
  const tsc = join(dirname(require.resolve("typescript/package.json")), "bin", "tsc");
  const run = (project) => spawnSync(process.execPath, [tsc, "--noEmit", "-p", project], { stdio: "inherit" }).status ?? 1;
  const own = run(join(foundry, "tsconfig.json"));
  if (own !== 0) return own;
  console.log("Foundry type-checks — 0 problem(s).");
  let loaded = null;
  try {
    loaded = loadConfig({ config: configOption });
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
  }
  const modules = loaded ? [loaded.config.ai?.content, loaded.config.mcp?.profile, loaded.config.site?.pages, loaded.config.site?.tokenSite, loaded.config.docs?.sync].filter(Boolean).map((path) => resolve(loaded.root, path)) : [];
  if (!modules.length) return 0;
  const dir = mkdtempSync(join(tmpdir(), "foundry-typecheck-"));
  try {
    const project = join(dir, "tsconfig.json");
    writeFileSync(project, JSON.stringify({ extends: join(foundry, "tsconfig.json"), compilerOptions: { typeRoots: [join(foundry, "node_modules", "@types")] }, files: modules, include: [] }));
    const status = run(project);
    if (status === 0) console.log(`${loaded.config.designSystem.name}'s content modules type-check against Foundry's formats (${modules.map(shown).join(", ")}) — 0 problem(s).`);
    return status;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
let configOption;
if (args[0] === "--config") {
  configOption = args[1];
  args.splice(0, 2);
}
const [name, ...rest] = args;
if (!name || name === "--help" || name === "-h") {
  console.log(usage());
  process.exit(name ? 0 : 1);
}
const command = COMMANDS[name];
if (!command) {
  console.error(`foundry: no command named "${name}".\n\n${usage()}`);
  process.exit(1);
}

let loaded = null;
if (command.config !== false) {
  try {
    loaded = loadConfig({ config: configOption });
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    console.error(`foundry: ${error.file ? shown(error.file) : "foundry.config.json"} can't be used (Foundry reads format ${FORMATS.join(", ")}):`);
    for (const problem of error.problems) console.error(`  ✗ ${problem}`);
    process.exit(1);
  }
}

if (command.builtIn) process.exit(command.builtIn(loaded ?? {}, rest));

const file = join(foundry, command.file);
const runner = command.tsx ? [require.resolve("tsx/cli"), file] : [file];
const result = spawnSync(process.execPath, [...runner, ...(command.args ?? []), ...rest], {
  stdio: "inherit",
  env: loaded ? { ...process.env, FOUNDRY_CONFIG: loaded.file } : process.env,
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
