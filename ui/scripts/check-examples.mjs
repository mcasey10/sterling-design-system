// Examples check: a screen in the React target's examples folder (targets.react.examples in foundry.config.json) is
// built the way a team outside the design system would build it, from its package alone. Fails if a file in an
// example imports anything but what `allowImports` lists (a name, or "name/*" for anything under it) or the
// example's own files, or reaches into a component's own CSS class names (the code prefix, tokens.prefix: stl-…)
// other than those `allowClassPrefixes` allows (for Sterling: the text styles and densities, which the package
// documents for applications to use, and the token-named classes).
//
// Usage: npm run check:examples

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { reactTarget } from "../../foundry/targets/react/target.mjs";

const { config, target, folder: ui, path } = reactTarget();
const { folder, allowImports, allowClassPrefixes } = target.examples;
const PACKAGE = target.package.name;
const examples = path(folder);
const files = readdirSync(examples, { recursive: true })
  .map((f) => join(examples, String(f)))
  .filter((f) => /\.(tsx?|css)$/.test(f) && !/\.stories\.tsx$/.test(f));

const allowedImport = (spec) =>
  spec.startsWith(".") || allowImports.some((allowed) => (allowed.endsWith("/*") ? spec.startsWith(allowed.slice(0, -1)) : spec === allowed));
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const CLASS = new RegExp(`(?<![\\w-])\\.?(${escape(config.tokens.prefix)}-[a-z0-9_-]+)`, "g");
// What the package documents for applications (for Sterling: text style and density classes), and token names.
const allowedClass = (name) => allowClassPrefixes.some((prefix) => name.startsWith(`${config.tokens.prefix}-${prefix}`));

const problems = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  const where = relative(ui, file);
  for (const [, spec] of text.matchAll(/(?:^|\n)\s*import\s+(?:[^"';]+\s+from\s+)?["']([^"']+)["']/g)) {
    if (!allowedImport(spec)) problems.push(`${where}: imports "${spec}" (only ${PACKAGE}, React, and the example's own files)`);
    if (spec.startsWith(".") && resolve(dirname(file), spec).startsWith(examples) === false) problems.push(`${where}: imports "${spec}", outside the example`);
  }
  const classes = new Set([...text.matchAll(CLASS)].map((m) => m[1]));
  const internal = [...classes].filter((name) => !allowedClass(name));
  if (internal.length) problems.push(`${where}: uses ${config.designSystem.name}'s internal class names ${internal.join(", ")} (components' markup isn't part of the package's API)`);
}

for (const problem of problems) console.error(`  ✗ ${problem}`);
console.log(`${files.length} example files checked: imports from ${PACKAGE}, React, and their own folder only — ${problems.length} problem(s).`);
process.exit(problems.length ? 1 : 0);
