#!/usr/bin/env node
// foundry mcp:test: Foundry's MCP tests, in two runs of Node's test runner (through Foundry's tsx), each with the
// server's aliases pointing where its tests need them:
//   1. protocol.test.ts and lookup.test.ts, on Quill, the made-up design system in synthetic/ (synthetic/tsconfig.json);
//   2. bundle.test.ts and fixture.test.ts, on the design system's built server and its fixture (mcp.fixture), with the
//      aliases pointing at its files (a tsconfig written to a temporary folder).
// The design system builds its server first (its test script runs its build, then this). Exit 1 if either run fails.

import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../../config/load.mjs";
import { withDesignSystemTsconfig } from "../aliases.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const tsx = createRequire(import.meta.url).resolve("tsx/cli");
const loaded = loadConfig();

const run = (tsconfig, files) =>
  spawnSync(process.execPath, [tsx, "--test", ...files.map((file) => join(here, file))], {
    stdio: "inherit",
    env: { ...process.env, TSX_TSCONFIG_PATH: tsconfig },
  }).status ?? 1;

const framework = run(resolve(here, "synthetic/tsconfig.json"), ["protocol.test.ts", "lookup.test.ts"]);
const designSystem = withDesignSystemTsconfig(loaded, [], (tsconfig) => run(tsconfig, ["bundle.test.ts", "fixture.test.ts"]));
process.exit(framework || designSystem ? 1 : 0);
