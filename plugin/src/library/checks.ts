// Library checks, run at the end of "Build library". Failures are logged as warnings starting with
// LIBRARY_CHECK_FAILED, and the run notification shows "library checks: N FAILED".
//   • Every published component has a registry entry, a one-sentence description, and a documentation link.
//   • Every registry entry matches a published component (no stale entries).
//   • Every published component matches its definition in definitions/components.ts: the same variant
//     properties and values, and the same properties with the same types and defaults.
//   • Every published variable (a collection with `published` in the config) has a description.
//   • Every variable of an unpublished collection is hidden from publishing.
//   • Link text in the library uses its text style and is underlined, and the design system's own component checks
//     pass (its rows, from runPlugin).

import { isOneSentence, targetLabel, type DocTarget as RegistryTarget } from "../../../definitions/docRegistry";
import { publishedComponents } from "./docLinks";
import type { Kit } from "../core/helpers";
import { warn } from "../core/log";
import { setup, logPrefix } from "../core/setup";

export const LIBRARY_CHECK_FAILED = "Library check failed";

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

/**
 * Differences between a built component and its definition in definitions/components.ts: variant properties
 * and their values, the variant count, and each property's name, type, and default (instance-swap defaults are
 * node IDs in Figma and icon names in the definition, so only their presence is compared).
 */
function definitionProblems(comp: ComponentNode | ComponentSetNode): string[] {
  if (comp.name.startsWith("Icon/")) return []; // icons have no properties; their glyphs are the design system's icon table
  const { components: COMPONENTS, variantCount } = setup().definitions;
  const def = COMPONENTS[comp.name];
  if (!def) return [`${comp.name} has no entry in definitions/components.ts`];
  const problems: string[] = [];
  const built = comp.componentPropertyDefinitions;
  const builtName = (key: string) => key.split("#")[0];
  const variantKeys = Object.keys(built).filter((k) => built[k].type === "VARIANT");
  if (!sameSet(variantKeys.map(builtName), Object.keys(def.variants))) {
    problems.push(`${comp.name}: variant properties are [${variantKeys.map(builtName).join(", ")}], defined as [${Object.keys(def.variants).join(", ")}]`);
  }
  for (const key of variantKeys) {
    const values = def.variants[builtName(key)];
    const options = built[key].variantOptions ?? [];
    if (values && !sameSet(options, values)) {
      problems.push(`${comp.name} / ${builtName(key)}: values are [${options.join(", ")}], defined as [${values.join(", ")}]`);
    }
  }
  const count = comp.type === "COMPONENT_SET" ? comp.children.length : 1;
  if (count !== variantCount(def)) problems.push(`${comp.name}: ${count} variants built, ${variantCount(def)} defined`);

  const otherKeys = Object.keys(built).filter((k) => built[k].type !== "VARIANT");
  if (!sameSet(otherKeys.map(builtName), def.properties.map((p) => p.name))) {
    problems.push(`${comp.name}: properties are [${otherKeys.map(builtName).join(", ")}], defined as [${def.properties.map((p) => p.name).join(", ")}]`);
  }
  for (const key of otherKeys) {
    const prop = def.properties.find((p) => p.name === builtName(key));
    if (!prop) continue;
    if (built[key].type !== prop.type) problems.push(`${comp.name} / ${prop.name}: type is ${built[key].type}, defined as ${prop.type}`);
    else if ((prop.type === "TEXT" || prop.type === "BOOLEAN") && built[key].defaultValue !== prop.default) {
      problems.push(`${comp.name} / ${prop.name}: default is ${JSON.stringify(built[key].defaultValue)}, defined as ${JSON.stringify(prop.default)}`);
    }
  }
  return problems;
}

/**
 * Link text with the wrong text style or no underline, one message per layer (the design system's link text rows).
 * The underline is part of the style, so a link is never marked by color alone.
 */
function linkProblems(kit: Kit, components: (ComponentNode | ComponentSetNode)[]): string[] {
  const problems: string[] = [];
  for (const { component, layer, style } of setup().checks.linkText) {
    const comp = components.find((c) => c.name === component);
    if (!comp) continue;
    const variants = comp.type === "COMPONENT_SET" ? (comp.children as ComponentNode[]) : [comp];
    for (const variant of variants) {
      const where = comp.type === "COMPONENT_SET" ? `${component} / ${variant.name}` : component;
      const text = variant.findOne((n) => n.type === "TEXT" && n.name === layer) as TextNode | null;
      if (!text) {
        problems.push(`${where}: link text "${layer}" not found`);
        continue;
      }
      const expected = style(variant.name);
      if (text.textStyleId !== kit.styles.get(expected)?.id) problems.push(`${where}: "${layer}" doesn't use the ${expected} text style`);
      if (text.textDecoration !== "UNDERLINE") problems.push(`${where}: "${layer}" isn't underlined; a link is never marked by color alone`);
    }
  }
  return problems;
}

export function checkLibrary(kit: Kit, componentsPage: PageNode) {
  const { docs, definitions, tokenModel, checks } = setup();
  const { docFor, components: COMPONENT_DOCS } = docs;
  const COMPONENTS = definitions.components;
  const failures: string[] = [];
  const components = publishedComponents(componentsPage);
  for (const comp of components) {
    const entry = docFor(comp.name);
    if (!entry) {
      failures.push(`${comp.name} has no entry in docRegistry.ts`);
      continue;
    }
    if (!comp.description.trim()) failures.push(`${comp.name} has no description`);
    else if (!isOneSentence(comp.description)) failures.push(`${comp.name}: the description isn't exactly one sentence`);
    if (!comp.documentationLinks.length) {
      failures.push(`${comp.name} has no documentation link (target ${targetLabel(entry.docs as RegistryTarget)} not found)`);
    }
  }
  const names = new Set(components.map((c) => c.name));
  for (const name of Object.keys(COMPONENT_DOCS)) {
    if (!names.has(name)) failures.push(`docRegistry.ts has an entry for ${name}, but no published component has that name`);
  }
  for (const comp of components) failures.push(...definitionProblems(comp));
  failures.push(...linkProblems(kit, components));
  for (const name of Object.keys(COMPONENTS)) {
    if (!names.has(name)) failures.push(`definitions/components.ts defines ${name}, but no published component has that name`);
  }

  const unpublished = tokenModel.collections.filter((c) => !c.published).map((c) => c.name);
  let hidden = 0;
  let published = 0;
  for (const [key, variable] of kit.vars) {
    const collection = key.slice(0, key.indexOf("/"));
    if (unpublished.includes(collection)) {
      hidden++;
      if (!variable.hiddenFromPublishing) failures.push(`${collection}/${variable.name} isn't hidden from publishing`);
    } else {
      published++;
      if (!variable.description.trim()) failures.push(`${key} has no description (add it to "$descriptions" in tokens.json)`);
    }
  }

  for (const row of checks.components) {
    const comp = components.find((c) => c.name === row.component);
    if (comp) failures.push(...row.problems(comp));
  }

  for (const f of failures) warn(`${LIBRARY_CHECK_FAILED} — ${f}`);
  console.log(
    `${logPrefix()} Library checks — ${components.length} published components (description, one sentence, documentation link), ` +
      `${Object.keys(COMPONENT_DOCS).length} registry entries, ${Object.keys(COMPONENTS).length} definitions matched, ` +
      `${published} published variables (description), ` +
      `${hidden} ${unpublished.join(", ")} hidden: ` +
      `${failures.length ? `${failures.length} failed` : "pass"}`
  );
}
