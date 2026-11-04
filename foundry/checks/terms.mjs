// Term check: banned terms appear nowhere, and restricted terms only in the files the config allows them in, across
// every text file of the repository and the built site (files.mjs says which).
//
// The lists stay outside the repository. Each comes from the argument foundry.config.json names, else its
// environment variable (checks.terms.banned, checks.terms.restricted); one term per line. Matching ignores case. A
// term is never printed: a finding names the file, the line, and the lines of the list it matched. A list that isn't
// given isn't checked, and the summary says so; with neither list, the check fails.
//
// Usage: foundry check:terms [--banned <file>] [--restricted <file>]

import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../config/load.mjs";
import { howToPass, lines, listFile, readList, textFiles } from "./files.mjs";

const { root, config } = loadConfig();
const args = process.argv.slice(2);
const KINDS = ["banned", "restricted"];
const sources = config.checks?.terms ?? {};

const problems = [];
const lists = {};
for (const kind of KINDS) {
  const file = listFile(sources[kind], args);
  lists[kind] = file ? readList(file).map(({ value, line }) => ({ term: value.toLowerCase(), line })) : null;
  for (const allowed of sources[kind]?.allowedIn ?? []) {
    if (!existsSync(join(root, allowed))) problems.push(`checks.terms.${kind}.allowedIn names ${allowed}, which isn't there`);
  }
}
if (!lists.banned && !lists.restricted) {
  console.error(`check:terms: no list given. Pass the banned terms (${howToPass(sources.banned)}), the restricted terms (${howToPass(sources.restricted)}), or both.`);
  process.exit(1);
}

const { files, site } = textFiles(root, config);
const found = { banned: [], restricted: [] };
const accepted = [];
for (const { file, text } of files) {
  const low = text.toLowerCase();
  for (const kind of KINDS) {
    const list = lists[kind];
    if (!list || !list.some(({ term }) => low.includes(term))) continue;
    const allowedHere = (sources[kind]?.allowedIn ?? []).includes(file);
    // One finding per line of the file, naming every line of the list it matched.
    lines(text).forEach((line, i) => {
      const lower = line.toLowerCase();
      const matched = list.filter(({ term }) => lower.includes(term)).map(({ line: listLine }) => listLine);
      if (!matched.length) return;
      const where = `${file}:${i + 1}`;
      const which = `${matched.length === 1 ? "line" : "lines"} ${matched.join(", ")} of the list`;
      found[kind].push(where);
      if (allowedHere) accepted.push(`${where} (${kind} terms, ${which}; allowed in this file)`);
      else problems.push(`${where}: ${kind} terms (${which})`);
    });
  }
}

for (const problem of problems) console.error(`  ✗ ${problem}`);
for (const line of accepted) console.log(`  allowed: ${line}`);
const note = (kind) =>
  lists[kind]
    ? `${lists[kind].length} ${kind} terms: found on ${found[kind].length} line(s)`
    : `${kind} terms NOT checked (no list: pass ${howToPass(sources[kind])})`;
console.log(
  `check:terms: ${files.length} files (the repository${site ? " and the built site" : "; the site isn't built"}); ${note("banned")}; ${note("restricted")}, ${accepted.length} where allowed — ${problems.length} problem(s).`
);
process.exit(problems.length ? 1 : 0);
