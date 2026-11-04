// Writes the machine-readable export to the design system's ai.out folder (see export.ts for what is in it).
// The files are committed; `foundry check:ai` fails if they differ from what the sources give.
//
// Usage: foundry export:ai

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadConfig } from "../config/load.mjs";
import { buildExport } from "./export";

// The export folder, from the design system's root (foundry.config.json `ai.out`).
const { root, config } = loadConfig();
const out = resolve(root, config.ai.out);
mkdirSync(out, { recursive: true });
const files = buildExport();
for (const [name, text] of Object.entries(files)) writeFileSync(resolve(out, name), text);
console.log(`Wrote ${config.ai.out}/: ${Object.keys(files).join(", ")}.`);
