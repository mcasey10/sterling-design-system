#!/usr/bin/env node
// foundry [--config <file>] <command> [args]
//
// Finds the design system's foundry.config.json (by walking up from the working folder, or --config), validates
// it, and runs the command. A command runs as its own Node process, in the same working folder, with every
// argument after its name passed on unchanged and FOUNDRY_CONFIG set to the config's path; TypeScript commands run
// through Foundry's own tsx. Exit code: the command's, or 1 if the config can't be used.

import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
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
  "check:config": { builtIn: checkConfig, about: "Validate foundry.config.json against Foundry's schema" },
  typecheck: { builtIn: typecheck, config: false, about: "Type-check Foundry's own code" },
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

function typecheck() {
  const tsc = join(dirname(require.resolve("typescript/package.json")), "bin", "tsc");
  const result = spawnSync(process.execPath, [tsc, "--noEmit", "-p", join(foundry, "tsconfig.json")], { stdio: "inherit" });
  if (result.status === 0) console.log("Foundry type-checks — 0 problem(s).");
  return result.status ?? 1;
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
