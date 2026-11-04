#!/usr/bin/env node
// foundry mcp:typecheck: type-checks the server, and the tests that run on the design system, against the design
// system's own profile, config and export copy (the aliases point at its files). Prints nothing when it passes, as
// tsc does. Run the data copy first (`foundry mcp:build --data-only`), so data/ exists.

import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../config/load.mjs";
import { withDesignSystemTsconfig } from "./aliases.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const tsc = join(dirname(createRequire(import.meta.url).resolve("typescript/package.json")), "bin", "tsc");
const files = ["src/server.ts", "test/bundle.test.ts", "test/fixture.test.ts", "test/show.ts"].map((file) => join(here, file));
const status = withDesignSystemTsconfig(loadConfig(), files, (project) => spawnSync(process.execPath, [tsc, "--noEmit", "-p", project], { stdio: "inherit" }).status ?? 1);
process.exit(status);
