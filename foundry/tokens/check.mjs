// Token checks that need no Figma file. Run: `foundry check:tokens`. Exits 1 on any failure.
// Optional argument: the path of another tokens file to check instead of the config's token file.
//   • Every published token (the collections foundry.config.json marks published: color, spacing, size,
//     density) has a description in its group's "$descriptions".
//   • No description is left over for a token that no longer exists.
//   • tokens.json "$meta.version" matches the version in package.json (designSystem.versionFrom), and so does
//     every part released with it (designSystem.versionedParts).
//   • The design system's own copy of the name rule (tokens.namesModule), if it has one, uses tokens.prefix and gives
//     the same CSS names as Foundry's rule (names.mjs) for every token, text style and mode class.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { DESIGN_SYSTEM, flattenPrimitives, loadTokens, entries, modesOf } from "./load.mjs";
import { namesFor } from "./names.mjs";

const { root, config } = DESIGN_SYSTEM;
const tokens = loadTokens(process.argv[2]);
const pkg = JSON.parse(readFileSync(resolve(root, config.designSystem.versionFrom), "utf8"));

const PUBLISHED_GROUPS = config.tokens.collections.filter((c) => c.published).map((c) => c.group);
const failures = [];
let described = 0;

for (const group of PUBLISHED_GROUPS) {
  const descriptions = tokens[group].$descriptions ?? {};
  const names = entries(tokens[group]).map(([name]) => name);
  for (const name of names) {
    const text = descriptions[name];
    if (typeof text === "string" && text.trim()) described++;
    else failures.push(`${group}: "${name}" has no description — add it to "$descriptions"`);
  }
  for (const name of Object.keys(descriptions)) {
    if (!names.includes(name)) failures.push(`${group}: "$descriptions" has an entry for "${name}", which isn't a token`);
  }
}

if (tokens.$meta?.version !== pkg.version) {
  failures.push(`version mismatch: tokens.json $meta.version is ${tokens.$meta?.version}, package.json is ${pkg.version}`);
}
// The plugin, the coded layer, and the MCP server are released with the system, under the same version.
for (const part of config.designSystem.versionedParts ?? []) {
  const version = JSON.parse(readFileSync(resolve(root, part, "package.json"), "utf8")).version;
  if (version !== pkg.version) failures.push(`version mismatch: ${part}/package.json is ${version}, package.json is ${pkg.version}`);
}

// The name rule: the design system's copy against Foundry's, for every name the token CSS writes.
if (config.tokens.namesModule) {
  const own = await import(pathToFileURL(resolve(root, config.tokens.namesModule)).href);
  const foundry = namesFor(config.tokens.prefix);
  if (own.PREFIX !== undefined && own.PREFIX !== config.tokens.prefix) {
    failures.push(`${config.tokens.namesModule}: PREFIX is "${own.PREFIX}", foundry.config.json tokens.prefix is "${config.tokens.prefix}"`);
  }
  const css = config.css;
  const vars = [];
  const classes = [];
  for (const collection of config.tokens.collections) {
    const pattern = css.groups[collection.group]?.name ?? "{name}";
    const names = collection.shape === "ramps" ? Object.keys(flattenPrimitives(tokens)) : entries(tokens[collection.group]).map(([name]) => name);
    for (const name of names) vars.push(pattern.replace("{name}", name));
    if (collection.modes === "$modes") {
      for (const [mode, selector] of Object.entries(css.groups[collection.group]?.modes ?? {})) {
        if (selector.class) classes.push(selector.class.replace("{mode}", mode));
      }
      for (const mode of modesOf(tokens, collection)) if (!(mode in (css.groups[collection.group]?.modes ?? {}))) failures.push(`css.groups.${collection.group}.modes has no entry for ${mode}`);
    }
  }
  if (css.fontFamilyVar) vars.push(css.fontFamilyVar);
  if (config.tokens.typography) for (const [name] of entries(tokens[config.tokens.typography.group].styles)) classes.push(css.textClass.replace("{name}", name));
  for (const name of vars) {
    if (own.cssVar(name) !== foundry.cssVar(name)) failures.push(`${config.tokens.namesModule}: cssVar("${name}") is ${own.cssVar(name)}, Foundry's rule gives ${foundry.cssVar(name)}`);
  }
  for (const name of classes) {
    if (own.cssClass(name) !== foundry.cssClass(name)) failures.push(`${config.tokens.namesModule}: cssClass("${name}") is ${own.cssClass(name)}, Foundry's rule gives ${foundry.cssClass(name)}`);
  }
}

for (const f of failures) console.error(`FAIL  ${f}`);
console.log(
  `${described} published tokens described across ${PUBLISHED_GROUPS.length} groups; version ${pkg.version} — ${failures.length} failure(s).`
);
process.exit(failures.length ? 1 : 0);
