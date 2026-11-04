// The machine-readable export in ai/: a design system's components, tokens, and guidelines as JSON for AI tools.
// Built only from the sources (the token file, the definitions and coded table the content module hands over, the
// version file, and the changelog for the release date), so it holds nothing that isn't already true of the library.
//   ai/index.json         What the export is, its version, the files, and how to use them; also the content
//                         of llms.txt, which the site build writes from it (scripts/lib/llms.mjs)
//   ai/components.json    Every published component: guidance, Figma properties, React props, links
//   ai/tokens.dtcg.json   Every token in the Design Tokens (DTCG) format, version 2025.10
//   ai/guidelines.json    The Guidelines sections and the Patterns
// Every setting comes from foundry.config.json (`ai`, `tokens`, `css`, `targets`, `release`); every sentence from the
// design system's content module (`ai.content`; Sterling: content/ai.ts). This file writes none of its own.
// `npm run export:ai` writes the files; `npm run check:ai` fails if they differ from what the sources give.
// The output has no clock time in it and a fixed key order, so it regenerates byte for byte.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadConfig } from "../../../foundry/config/load.mjs";
import type { Collection, FoundryConfig } from "../../../foundry/config/types";
import type { AiContent } from "../../../foundry/format/ai";
import { variantCount, type PropertyDef } from "../../../foundry/format/components";
import type { DocTarget } from "../../../foundry/format/docs";
import { CSS_STATES, DISABLED, REST, codedComponent, propName, stateParts, type CodedComponent, type ReactComponent } from "../../../foundry/targets/react/mapping";
import { namesFor } from "../../../foundry/tokens/names.mjs";
import { TOOL_NAMES } from "../../../mcp/src/tool-names";

const loaded = loadConfig();
const root: string = loaded.root;
const config = loaded.config as FoundryConfig;
const read = (file: string) => readFileSync(resolve(root, file), "utf8");
const importFrom = async (file: string) => import(pathToFileURL(resolve(root, file)).href);

/** The design system's words and definitions (ai.content). */
export const CONTENT: AiContent = (await importFrom(config.ai!.content!)).default;
const { components: COMPONENTS, contract: CONTRACT, docFor, iconDoc: ICON_DOC, icons: ICONS, guidelines: GUIDELINES, patterns: PATTERNS, sentence, storybookDocsUrl } = CONTENT.sources;
/** The code target that gets a block in components.json (ai.codeTargets; React in phase 1). */
const TARGET = config.targets![config.ai!.codeTargets![0]];
const CODED: Record<string, ReactComponent> = (await importFrom(TARGET.coded!)).CODED;
const { cssVar, cssClass } = namesFor(config.tokens.prefix);

/** Where the export is published. */
export const AI_URL = CONTENT.urls.export;
/** The key for the design system's own data in a token's $extensions (reverse-domain, as the format recommends). */
export const EXTENSION = config.ai!.extensionKey!;
/** The package the React components ship in. It isn't on a package registry. */
export const PACKAGE = TARGET.package!.name;
export const FILES: readonly string[] = config.ai!.files;

/** "Filters, grid, and bulk actions" → "filters-grid-and-bulk-actions": the id of a section, pattern, or component. */
export const idOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ---------------------------------------------------------------- guidelines.json

function buildGuidelines() {
  return {
    description: CONTENT.guidelinesDescription,
    sections: GUIDELINES.map((g) => ({
      id: idOf(g.name),
      name: g.name,
      summary: g.summary,
      ...(g.table ? { table: g.table } : {}),
      rules: g.rules.map(([term, text]) => ({ term, text })),
      doDont: g.doDont.map((d) => ({ title: d.title, do: d.do, dont: d.dont })),
    })),
    patterns: PATTERNS.map((p) => ({
      id: idOf(p.name),
      name: p.name,
      summary: p.summary,
      useWhen: sentence(p.use),
      dontUseWhen: sentence(p.dont),
      steps: p.steps.map(([label, note], i) => ({ number: i + 1, label, note })),
    })),
  };
}

// ---------------------------------------------------------------- components.json

/** A documentation target as a pointer into the export: a section or pattern in guidelines.json, or a component. */
function related(target: DocTarget) {
  if ("url" in target) return { type: "link", name: target.label ?? target.url, url: target.url };
  if (target.page === "Patterns") return { type: "pattern", name: target.pattern, file: "guidelines.json", id: idOf(target.pattern) };
  if ("component" in target) return { type: "component", name: target.component, file: "components.json", id: idOf(target.component) };
  return { type: "guideline", name: target.section, file: "guidelines.json", id: idOf(target.section) };
}

const KINDS: Record<PropertyDef["type"], string> = { TEXT: "text", BOOLEAN: "boolean", INSTANCE_SWAP: "icon", SLOT: "slot" };

/** How one Figma State value is expressed in code: CSS pseudo-classes and props, never a `state` prop. */
function stateInCode(value: string, coded: CodedComponent) {
  const code: string[] = [];
  for (const part of stateParts(value)) {
    if (part === REST) continue;
    if (part in CSS_STATES) code.push(CSS_STATES[part]);
    else if (coded.stateProps?.[part]) code.push(`prop ${coded.stateProps[part]}`);
    else if (part === DISABLED) code.push(`prop ${DISABLED}`);
  }
  return { figma: value, code: code.length ? code : ["no prop: the resting state"] };
}

/** A coded component's props, each with the Figma property it stands for (or the reason it has none). */
function reactProps(name: string, coded: CodedComponent) {
  const def = COMPONENTS[name];
  const figmaOnly = coded.figmaOnly ?? {};
  const fromFigma = new Map<string, Record<string, unknown>>();
  for (const [axis, values] of Object.entries(def.variants)) {
    if (axis === "State" || axis in figmaOnly) continue;
    fromFigma.set(propName(axis), { figmaProperty: axis, kind: "variant", values: [...values] });
  }
  for (const property of def.properties) {
    if (property.name in figmaOnly) continue;
    fromFigma.set(property.type === "SLOT" ? "children" : propName(property.name), {
      figmaProperty: property.name,
      kind: KINDS[property.type],
      ...(property.default === undefined ? {} : { default: property.default }),
    });
  }
  // Props that carry part of the Figma State: `disabled`, and whatever the component names in stateProps.
  const states = def.variants.State ?? [];
  const fromState = new Map<string, string[]>();
  for (const value of states) {
    for (const part of stateParts(value)) {
      const prop = coded.stateProps?.[part] ?? (part === DISABLED ? DISABLED : null);
      if (!prop) continue;
      const parts = fromState.get(prop) ?? [];
      if (!parts.includes(part)) parts.push(part);
      fromState.set(prop, parts);
    }
  }
  return coded.props.map((prop) => {
    const note = coded.codeOnly?.[prop];
    const entry: Record<string, unknown> = { name: prop };
    if (fromFigma.has(prop)) Object.assign(entry, fromFigma.get(prop));
    else if (fromState.has(prop)) Object.assign(entry, { figmaProperty: "State", kind: "state", stateValues: fromState.get(prop) });
    else Object.assign(entry, { figmaProperty: null, kind: "code-only" });
    if (note) entry.note = note;
    return entry;
  });
}

function buildComponents() {
  const components = Object.keys(COMPONENTS).map((name) => {
    const def = COMPONENTS[name];
    const doc = docFor(name);
    const entry = CODED[name];
    if (!doc) throw new Error(`${name} has no documentation entry`);
    if (!entry) throw new Error(`${name} has no entry in ${TARGET.coded}`);
    const coded = codedComponent(def, entry, CONTRACT[name]);
    return {
      id: idOf(name),
      name,
      description: doc.description,
      details: doc.details,
      useWhen: sentence(doc.use),
      dontUseWhen: sentence(doc.dont),
      related: doc.related.map(related),
      figma: {
        name,
        file: CONTENT.urls.figmaFile,
        variants: variantCount(def),
        variantProperties: Object.entries(def.variants).map(([property, values]) => ({ name: property, values: [...values] })),
        componentProperties: def.properties.map((p) => ({
          name: p.name,
          type: KINDS[p.type],
          ...(p.default === undefined ? {} : { default: p.default }),
        })),
      },
      react: {
        component: coded.component,
        package: PACKAGE,
        import: `import { ${coded.component} } from "${PACKAGE}";`,
        source: `${TARGET.folder}/${coded.source}`,
        props: reactProps(name, coded),
        states: (def.variants.State ?? []).map((value) => stateInCode(value, coded)),
        figmaOnly: Object.entries(coded.figmaOnly ?? {}).map(([property, reason]) => ({ property, reason })),
      },
      storybook: storybookDocsUrl(name),
    };
  });
  const iconNames = Object.keys(ICONS);
  const icon = CONTENT.icon;
  return {
    description: CONTENT.componentsDescription,
    components,
    // The icons share one entry: one Figma component each (Icon/<name>), one React component for all.
    icons: {
      id: "icon",
      name: "Icon/*",
      names: iconNames.map((name) => `Icon/${name}`),
      description: ICON_DOC.description("<name>"),
      details: ICON_DOC.details,
      useWhen: sentence(ICON_DOC.use),
      dontUseWhen: sentence(ICON_DOC.dont),
      related: [related(ICON_DOC.docs), ...ICON_DOC.related.map(related)],
      figma: { name: "Icon/<name>", file: CONTENT.urls.figmaFile, variants: 1, variantProperties: [], componentProperties: [] },
      react: {
        component: icon.component,
        package: PACKAGE,
        import: `import { ${icon.component} } from "${PACKAGE}";`,
        source: icon.source,
        props: [{ name: "name", figmaProperty: null, kind: "icon-name", values: iconNames, note: icon.note }],
        states: [],
        figmaOnly: [],
      },
      storybook: storybookDocsUrl(TARGET.storybook!.iconDocs!),
    },
  };
}

// ---------------------------------------------------------------- tokens.dtcg.json

type Json = Record<string, any>;
const entries = (group: Json) => Object.entries(group).filter(([key]) => !key.startsWith("$"));
const aliasOf = (raw: unknown) => /^\{(.+)\}$/.exec(String(raw))?.[1] ?? null;
const WEIGHTS: Record<string, number> = { Thin: 100, Light: 300, Regular: 400, Medium: 500, "Semi Bold": 600, Bold: 700, "Extra Bold": 800 };
const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

/** "#14181D80" → { colorSpace: "srgb", components: [r, g, b], alpha, hex } with components from 0 to 1. */
function colorValue(hex: string) {
  const digits = hex.replace("#", "");
  const channel = (i: number) => parseInt(digits.slice(i, i + 2), 16);
  return {
    colorSpace: "srgb",
    components: [0, 2, 4].map((i) => round(channel(i) / 255, 4)),
    ...(digits.length === 8 ? { alpha: round(channel(6) / 255, 2) } : {}),
    hex: `#${digits.slice(0, 6).toUpperCase()}`,
  };
}
const px = (value: number) => ({ value, unit: "px" });
/** A raw token value in the DTCG form for its collection's type. */
const literal = (collection: Collection, raw: any) => (collection.type === "color" ? colorValue(raw) : px(raw));

/** Puts a token at its path ("surface/background" → group.surface.background); a name can't also be a group. */
function place(group: Json, name: string, token: Json) {
  const parts = name.split("/");
  let at = group;
  for (const part of parts.slice(0, -1)) {
    at[part] ??= {};
    at = at[part];
    if ("$value" in at) throw new Error(`Token "${name}" sits under another token`);
  }
  const leaf = parts[parts.length - 1];
  if (leaf in at) throw new Error(`Token "${name}" is also a group`);
  at[leaf] = token;
}

/** Every collection of the config in order, as a DTCG group: one writer, driven by each collection's shape and modes. */
function buildTokens(tokens: Json) {
  const collections = config.tokens.collections;
  const byGroup = new Map(collections.map((c) => [c.group, c]));
  const modesOf = (c: Collection): string[] => (c.modes === "$modes" ? tokens[c.group].$modes : c.modes);
  const defaultOf = (c: Collection) => (c.defaultMode === "first" ? modesOf(c)[0] : c.defaultMode);
  const moded = collections.filter((c) => c.modes === "$modes");
  // A token's raw value by name in a collection: ramp/step in a ramps collection, the name in a flat one.
  const rawIn = (c: Collection, name: string) => (c.shape === "ramps" ? tokens[c.group][name.split("/")[0]]?.[name.split("/")[1]] : tokens[c.group][name]);
  // Which listed collection an alias names, so "{size/32}" becomes "{size.size.32}" with the value it resolves to.
  const target = (c: Collection, alias: string) => {
    const group = (c.aliases ?? []).find((g) => rawIn(byGroup.get(g)!, alias) !== undefined);
    if (!group) throw new Error(`Alias {${alias}} names no token`);
    return byGroup.get(group)!;
  };
  const reference = (c: Collection, alias: string) => `{${target(c, alias).group}.${alias.split("/").join(".")}}`;
  const own = (data: Json) => ({ [EXTENSION]: data });
  const cssName = (c: Collection, name: string) => cssVar(config.css.groups[c.group].name.replace("{name}", name));

  const out: Json = {};
  const defaultModes: Record<string, string> = Object.fromEntries(moded.map((c) => [c.group, defaultOf(c)]));
  for (const c of collections) {
    const words = CONTENT.dtcg.groups[c.group];
    const isModed = c.modes === "$modes";
    const group: Json = { $description: words ? words({ defaultMode: isModed ? defaultOf(c) : undefined }) : tokens[c.group].$notes };
    const notes = typeof tokens[c.group].$notes === "object" ? tokens[c.group].$notes : {};
    const base = (name: string) => ({ figmaName: name, collection: c.name, cssVar: cssName(c, name), ...(c.published ? {} : { published: false }) });
    if (c.shape === "ramps") {
      for (const [ramp, steps] of Object.entries(tokens[c.group] as Json)) {
        for (const [step, raw] of Object.entries(steps as Json)) {
          place(group, `${ramp}/${step}`, { $type: c.type, $value: literal(c, raw), $extensions: own(base(`${ramp}/${step}`)) });
        }
      }
    } else if (!isModed) {
      for (const [name, raw] of entries(tokens[c.group])) {
        place(group, name, { $type: c.type, $value: literal(c, raw), $description: tokens[c.group].$descriptions[name], $extensions: own(base(name)) });
      }
    } else {
      for (const [name, byMode] of entries(tokens[c.group])) {
        const modes: Json = {};
        for (const mode of modesOf(c)) {
          const alias = aliasOf(byMode[mode]);
          if (alias) modes[mode] = { $value: reference(c, alias), resolved: literal(c, rawIn(target(c, alias), alias)) };
          else if (c.aliasesRequired) throw new Error(`${c.name} token "${name}" (${mode}) isn't an alias`);
          else modes[mode] = { $value: literal(c, byMode[mode]), resolved: literal(c, byMode[mode]) };
        }
        const note = notes[name];
        place(group, name, {
          $type: c.type,
          $value: modes[defaultOf(c)].$value,
          $description: tokens[c.group].$descriptions[name],
          $extensions: own({ ...base(name), ...(note ? { note } : {}), modes }),
        });
      }
    }
    out[c.group] = group;
  }

  const typographyGroup = config.tokens.typography!.group;
  const typography: Json = { $description: CONTENT.dtcg.groups[typographyGroup]({}) };
  for (const [name, style] of entries(tokens[typographyGroup].styles)) {
    typography[name] = {
      $type: "typography",
      $value: {
        fontFamily: style.fontFamily ?? tokens[typographyGroup].fontFamily,
        fontSize: px(style.fontSize),
        fontWeight: WEIGHTS[style.fontStyle] ?? 400,
        letterSpacing: px(style.letterSpacing),
        lineHeight: round(style.lineHeight / style.fontSize, 4),
      },
      ...(style.description ? { $description: style.description } : {}),
      $extensions: own({
        figmaName: name,
        cssClass: `.${cssClass(config.css.textClass!.replace("{name}", name))}`,
        lineHeightPx: style.lineHeight,
        ...(style.tabularFigures ? { tabularFigures: true } : {}),
        ...(style.textDecoration ? { textDecoration: style.textDecoration } : {}),
      }),
    };
  }

  return {
    $description: CONTENT.dtcg.description({ defaultModes, extensionKey: EXTENSION }),
    $extensions: own({
      version: tokens.$meta.version,
      modes: Object.fromEntries(moded.map((c) => [c.group, modesOf(c)])),
      defaultModes,
      css: CONTENT.dtcg.css,
    }),
    ...out,
    [typographyGroup]: typography,
  };
}

// ---------------------------------------------------------------- index.json

/**
 * The date of a version's release, from its changelog heading ("## [1.2.0] - 2026-10-20"). Until the date is
 * chosen the heading carries the placeholder (release.placeholder), copied as is; `npm run check:release-date`
 * fails while it is anywhere, so nothing is pushed with it.
 */
/** Written in place of the release date until it is chosen. */
export const RELEASE_DATE_PLACEHOLDER = config.release!.placeholder!;

function releaseDate(version: string): string {
  const match = new RegExp(`^## \\[${version.replace(/\./g, "\\.")}\\] - (\\d{4}-\\d{2}-\\d{2}|${RELEASE_DATE_PLACEHOLDER})$`, "m").exec(read(config.release!.changelog!));
  if (!match) throw new Error(`${config.release!.changelog} has no dated heading for version ${version}`);
  return match[1];
}

function buildIndex(version: string, counts: { components: number; icons: number; sections: number; patterns: number }) {
  const contains = CONTENT.contains(counts);
  const files = FILES.filter((file) => file in contains).map((file) => ({ file, url: `${AI_URL}${file}`, contains: contains[file] }));
  const words = CONTENT.index({ version, files, tools: TOOL_NAMES, packageName: PACKAGE });
  return {
    name: config.designSystem.name,
    description: words.description,
    summary: words.summary,
    version,
    // The date this version was released (from the changelog), not the time the files were written.
    released: releaseDate(version),
    links: words.links,
    files,
    // How an application gets and uses the React components.
    package: { name: PACKAGE, ...words.package },
    // The MCP server: the same information, as tools an MCP client calls.
    mcpServer: { ...words.mcpServer, tools: [...TOOL_NAMES] },
    howToUse: words.howToUse,
    // The content of llms.txt at the site root (scripts/lib/llms.mjs renders it).
    llmsTxt: words.llmsTxt,
  };
}

// ---------------------------------------------------------------- the export

const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";

/** Every file of the export, by name, as the exact text to write. */
export function buildExport(): Record<string, string> {
  const tokens = JSON.parse(read(config.tokens.file));
  const version = JSON.parse(read(config.designSystem.versionFrom)).version as string;
  const components = buildComponents();
  const guidelines = buildGuidelines();
  const files: Record<string, string> = {
    "index.json": json(buildIndex(version, {
      components: components.components.length,
      icons: components.icons.names.length,
      sections: guidelines.sections.length,
      patterns: guidelines.patterns.length,
    })),
    "components.json": json(components),
    "tokens.dtcg.json": json(buildTokens(tokens)),
    "guidelines.json": json(guidelines),
  };
  return Object.fromEntries(FILES.map((file) => [file, files[file]]));
}
