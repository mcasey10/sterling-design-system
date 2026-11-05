// Token CSS: turns the token file into CSS custom properties and text style classes, all with the code prefix
// (--stl-space-8, .stl-text-body). One generator, so the token site and the coded layer use the same file:
// `npm run tokens:css` writes dist/tokens.css, and `npm run tokens:site` inlines the same text.
// What goes where comes from foundry.config.json: `css.header` (the first line, verbatim), `css.rootOrder` (the
// groups inside :root), each group's CSS name and comment (`css.groups`), how each non-default mode is selected,
// and the text style names and font fallbacks.

import { DESIGN_SYSTEM, collectionOf, defaultModeOf, entries, flattenPrimitives, aliasOf, modesOf } from "./load.mjs";
import { namesFor } from "./names.mjs";

export { slug } from "./names.mjs";

const { config } = DESIGN_SYSTEM;
/** The design system's code prefix (tokens.prefix) and its name rule: "space/8" → "--stl-space-8". */
export const PREFIX = config.tokens.prefix;
export const { cssVar, cssClass } = namesFor(PREFIX);
const CSS = config.css;
const WEIGHTS = { Thin: 100, Light: 300, Regular: 400, Medium: 500, "Semi Bold": 600, Bold: 700, "Extra Bold": 800 };

/** A token's CSS name in its group: "text/primary" in color → "--stl-color-text-primary". */
const varOf = (group, name) => cssVar(CSS.groups[group].name.replace("{name}", name));

/** The group an alias points into: the one listed collection that holds that name. */
function aliasTarget(tokens, collection, alias) {
  const homes = (collection.aliases ?? []).filter((group) => {
    const c = collectionOf(group);
    return c.shape === "ramps" ? alias.split("/")[0] in tokens[group] && alias.split("/")[1] in tokens[group][alias.split("/")[0]] : alias in tokens[group];
  });
  if (homes.length !== 1) throw new Error(`{${alias}} in ${collection.group} names ${homes.length ? "a token in more than one collection" : "no token"}`);
  return homes[0];
}

/** A value as CSS: var(--stl-…) for an alias; a dimension in px; a color as written. */
function valueCss(tokens, collection, raw) {
  const alias = aliasOf(raw);
  if (alias) return `var(${varOf(aliasTarget(tokens, collection, alias), alias)})`;
  return collection.type === "dimension" ? `${raw}px` : raw;
}

/** A collection's tokens in one mode, as declarations (no indent). */
function declarations(tokens, collection, mode) {
  if (collection.shape === "ramps") return Object.entries(flattenPrimitives(tokens)).map(([name, hex]) => `${varOf(collection.group, name)}: ${hex};`);
  const moded = collection.modes === "$modes";
  return entries(tokens[collection.group]).map(([name, t]) => `${varOf(collection.group, name)}: ${valueCss(tokens, collection, moded ? t[mode] : t)};`);
}

/** An attribute selector for a mode: [data-theme="dark"]. */
const attribute = (selector) => `[${selector.attribute.name}="${selector.attribute.value}"]`;

/**
 * tokens.css: :root with every group in css.rootOrder (moded groups in their default mode), the font family;
 * then every other mode of each moded group, selected as the config says; then the text style classes.
 */
export function buildTokenCss(tokens) {
  const lines = [CSS.header, ""];
  lines.push(":root {");
  CSS.rootOrder.forEach((group, i) => {
    const collection = collectionOf(group);
    const moded = collection.modes === "$modes";
    const mode = defaultModeOf(tokens, collection);
    if (i > 0) lines.push("");
    lines.push(`  /* ${CSS.groups[group].comment}${moded ? `: ${mode} (default)` : ""} */`);
    for (const line of declarations(tokens, collection, mode)) lines.push(`  ${line}`);
  });
  // The text styles (tokens.typography) are optional: without them, no font family and no text style classes.
  const typography = config.tokens.typography ? tokens[config.tokens.typography.group] : null;
  if (typography) lines.push(`  ${cssVar(CSS.fontFamilyVar)}: "${typography.fontFamily}", ${CSS.fontFallback};`);
  lines.push("}", "");

  for (const group of CSS.rootOrder) {
    const collection = collectionOf(group);
    if (collection.modes !== "$modes") continue;
    const selectors = CSS.groups[group].modes ?? {};
    const defaultMode = defaultModeOf(tokens, collection);
    for (const mode of modesOf(tokens, collection)) {
      if (mode === defaultMode) continue;
      const selector = selectors[mode];
      if (!selector) throw new Error(`css.groups.${group}.modes has no selector for ${mode}`);
      const body = declarations(tokens, collection, mode).map((line) => `  ${line}`);
      const comment = `${CSS.groups[group].comment}: ${mode}${selector.comment ? ` — ${selector.comment}` : ""}`;
      if (selector.class) {
        lines.push(`/* ${comment} */`, `.${cssClass(selector.class.replace("{mode}", mode))} {`, ...body, "}", "");
        continue;
      }
      lines.push(`/* ${comment} */`);
      if (selector.media) {
        const others = Object.entries(selectors).filter(([other, s]) => other !== mode && s.attribute).map(([, s]) => attribute(s));
        lines.push(`@media ${selector.media} {`, `  :root:not(${others.join(", ")}) {`, ...body.map((l) => "  " + l), "  }", "}");
      }
      lines.push(`:root${attribute(selector)} {`, ...body, "}", "");
    }
  }

  if (!typography) return lines.join("\n") + "\n";
  lines.push("/* Text styles */");
  for (const [name, s] of entries(typography.styles)) {
    const family = s.fontFamily ? `"${s.fontFamily}", ${CSS.monoFallback}` : `var(${cssVar(CSS.fontFamilyVar)})`;
    lines.push(`.${cssClass(CSS.textClass.replace("{name}", name))} {`);
    lines.push(`  font: ${WEIGHTS[s.fontStyle] ?? 400} ${s.fontSize}px/${s.lineHeight}px ${family};`);
    lines.push(`  letter-spacing: ${s.letterSpacing}px;`);
    if (s.tabularFigures) lines.push("  font-variant-numeric: tabular-nums;");
    if (s.textDecoration) lines.push(`  text-decoration: ${s.textDecoration};`);
    lines.push("}");
  }
  return lines.join("\n") + "\n";
}
