// Compares the coded components (the React target's coded table, targets.react.coded in foundry.config.json) with
// the component definitions (targets.react.definitions) and exits 1 if a coded component doesn't follow its
// definition, or if a defined component (every published Figma component except icons) has no coded counterpart.
// A coded component is its coded-table entry plus what its definition and its entry in the contract
// (targets.react.contract) give it; the contract is also checked against the format's rules.
//
// Usage: npm run check:parity

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { ComponentDef } from "../../foundry/format/components";
import type { ComponentContract } from "../../foundry/format/contract";
import type { ReactComponent } from "../../foundry/targets/react/mapping";
import { reactTarget } from "../../foundry/targets/react/target.mjs";
import { codedComponent, contractProblems, parityProblems } from "../src/parity/parity";

const { target, folder, path, fromFolder } = reactTarget();
const importFrom = async (file: string) => import(pathToFileURL(path(file)).href);
const COMPONENTS: Record<string, ComponentDef> = (await importFrom(target.definitions)).COMPONENTS;
const CONTRACT: Record<string, ComponentContract> = (await importFrom(target.contract)).CONTRACT;
const CODED: Record<string, ReactComponent> = (await importFrom(target.coded)).CODED;

const problems: string[] = [];
for (const [name, entry] of Object.entries(CODED)) {
  const def = COMPONENTS[name];
  const source = resolve(folder, entry.source);
  if (!def) problems.push(`${name}: coded, but ${target.definitions} has no such component`);
  else if (!existsSync(source)) problems.push(`${name}: ${entry.source} doesn't exist`);
  else {
    const coded = codedComponent(def, entry, CONTRACT[name]);
    problems.push(...parityProblems(name, def, coded, readFileSync(source, "utf8")));
    problems.push(...contractProblems(name, def, CONTRACT[name]));
  }
}
for (const name of Object.keys(COMPONENTS)) {
  if (!(name in CODED)) problems.push(`${name}: defined, but not coded (add it to ${fromFolder(target.coded)} when it is built)`);
}
for (const name of Object.keys(CONTRACT)) {
  if (!(name in COMPONENTS)) problems.push(`${name}: in ${target.contract}, but ${target.definitions} has no such component`);
}

for (const problem of problems) console.error(`  ✗ ${problem}`);
const coded = Object.keys(COMPONENTS).filter((name) => name in CODED).length;
console.log(`${coded} of ${Object.keys(COMPONENTS).length} components coded and compared with their definitions — ${problems.length} problem(s).`);
process.exit(problems.length ? 1 : 0);
