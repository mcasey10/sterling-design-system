// Writes the parts of a design system's documentation that come from data, so each is written once. Which files and
// what goes where is the design system's table (foundry.config.json `docs.sync`; Sterling's: content/docs-sync.ts):
// for each file, rules applied in order (docs/types.ts):
//   block   a generated block, between marker comments (`<!-- generated: name … -->` and `<!-- /generated: name -->`);
//           everything outside them is written by hand
//   every   counts and addresses inside sentences, found by their wording; at least `least` of them
//   line    one whole line (the Community text's version line); exactly one must match
// The counts come from the definitions the AI export reads (`ai.content`) and the token file's contrast rules, per
// mode of `tokens.contrast.collection`.
//
// Usage: npm run docs:sync          write them
//        npm run check:docs-sync    fail if any is out of date (in CI)

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { COLOR, DESIGN_SYSTEM, evaluateContrast, loadTokens, modesOf } from "../../foundry/tokens/load.mjs";
import type { FoundryConfig } from "../../foundry/config/types";
import type { AiContent } from "../../foundry/format/ai";
import type { DocsContext, DocsFile, DocsRule } from "./docs/types";

const root: string = DESIGN_SYSTEM.root;
const config = DESIGN_SYSTEM.config as FoundryConfig;
const VERSION = JSON.parse(readFileSync(resolve(root, config.designSystem.versionFrom), "utf8")).version as string;
const check = process.argv.includes("--check");
const importFrom = async (file: string) => import(pathToFileURL(resolve(root, file)).href);

/** The design system's table: each file and its rules. */
const FILES: DocsFile[] = (await importFrom(config.docs!.sync!)).default;
/** The definitions the AI export is built from (`ai.content`), for the counts. */
const SOURCES: AiContent["sources"] = (await importFrom(config.ai!.content!)).default.sources;

// ---------------------------------------------------------------- writing

const problems: string[] = [];
const written: string[] = [];

function update(file: string, change: (text: string) => string) {
  const path = resolve(root, file);
  const before = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  const after = change(before);
  if (after === before) return;
  if (check) problems.push(`${file} is out of date`);
  else {
    writeFileSync(path, after);
    written.push(file);
  }
}

/** Replaces what's between a part's markers. */
function between(text: string, file: string, name: string, content: string): string {
  const start = new RegExp(`(<!-- generated: ${name}\\b[^\\n]*-->\\n)[\\s\\S]*?(<!-- /generated: ${name} -->)`);
  if (!start.test(text)) {
    problems.push(`${file}: no "${name}" markers`);
    return text;
  }
  return text.replace(start, (_, open, close) => `${open}${content}\n${close}`);
}

/** Replaces the one line matching `pattern`. */
function oneLine(text: string, file: string, pattern: RegExp, line: string): string {
  const found = text.split("\n").filter((l) => pattern.test(l)).length;
  if (found !== 1) {
    problems.push(`${file}: ${pattern} matches ${found} lines, not 1`);
    return text;
  }
  return text.split("\n").map((l) => (pattern.test(l) ? line : l)).join("\n");
}

const TOKENS = loadTokens();
/** Text and background pairs, each checked in every color mode (npm run contrast reports pairs × modes). */
const CONTRAST_PAIRS = evaluateContrast(TOKENS).length / modesOf(TOKENS, COLOR).length;

/** Every count matching `pattern` (with its numbers as \d+), set to `wording`; there must be at least `least`. */
function counts(text: string, file: string, pattern: RegExp, wording: string, least: number): string {
  const found = text.match(pattern)?.length ?? 0;
  if (found < least) problems.push(`${file}: ${found} of ${pattern}, expected at least ${least}`);
  return text.replace(pattern, wording);
}

const ctx: DocsContext = {
  version: VERSION,
  counts: {
    components: Object.keys(SOURCES.components).length,
    icons: Object.keys(SOURCES.icons).length,
    contrastPairs: CONTRAST_PAIRS,
    guidelineSections: SOURCES.guidelines.length,
    patterns: SOURCES.patterns.length,
  },
  addresses: await importFrom(config.addresses!.module),
};

function apply(text: string, file: string, rule: DocsRule): string {
  if (rule.kind === "block") return between(text, file, rule.name, rule.render(ctx));
  if (rule.kind === "every") return counts(text, file, rule.pattern, rule.wording(ctx), rule.least);
  return oneLine(text, file, rule.pattern, rule.wording(ctx));
}

for (const { file, rules } of FILES) update(file, (text) => rules.reduce((out, rule) => apply(out, file, rule), text));

for (const problem of problems) console.error(`  ✗ ${problem}`);
if (check) console.log(`${FILES.map((f) => f.file).join(", ")} checked against their sources — ${problems.length} problem(s).${problems.length ? " Run npm run docs:sync." : ""}`);
else console.log(written.length ? `Wrote ${written.join(", ")}.` : "Nothing to change.");
process.exit(problems.length ? 1 : 0);
