#!/usr/bin/env node
// Reports WCAG 2.x contrast ratios for every text/background pair defined in
// tokens/tokens.json (contrast.rules), in every Color mode. The token file, the rules' group, the collection
// they test, and the minimum ratio per level come from foundry.config.json (tokens.contrast).
// Exits 1 if any enforced pair falls below its threshold.
//
// Usage: foundry contrast [--failures-only] [path/to/tokens.json]   (foundry contrast:failures = --failures-only)

import { resolve } from "node:path";
import { COLOR, loadTokens, evaluateContrast, contrastRules, modesOf, DEFAULT_TOKENS_PATH } from "./load.mjs";

const args = process.argv.slice(2);
const failuresOnly = args.includes("--failures-only");
const tokensPath = resolve(args.find((a) => !a.startsWith("--")) ?? DEFAULT_TOKENS_PATH);
const tokens = loadTokens(tokensPath);
const results = evaluateContrast(tokens);
const pad = (s, n) => String(s).padEnd(n);

const modes = modesOf(tokens, COLOR);
for (const mode of modes) {
  console.log(`\n=== Mode: ${mode} ===`);
  for (const rule of contrastRules(tokens)) {
    const lines = results
      .filter((r) => r.mode === mode && r.rule === rule.name && (!failuresOnly || !r.pass))
      .map((r) => {
        const status = r.exempt ? "info" : r.pass ? "PASS" : "FAIL";
        return `  ${pad(status, 5)} ${r.ratio.toFixed(2).padStart(5)}:1  ${pad(r.fg, 24)} ${pad(r.fgHex, 8)} on ${pad(r.bg, 24)} ${r.bgHex}`;
      });
    if (lines.length) {
      const min = results.find((r) => r.rule === rule.name).min;
      const req = min === null ? "reported only" : `min ${min}:1`;
      console.log(`\n${rule.name}  [${rule.level}, ${req}]`);
      lines.forEach((l) => console.log(l));
    }
  }
}

const failures = results.filter((r) => !r.pass).length;
console.log(`\n${results.length} pairs checked across ${modes.length} modes — ${failures} failure(s).`);
process.exit(failures ? 1 : 0);
