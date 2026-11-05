// The machine-readable export in ai/: a design system's components, tokens, and guidelines as JSON for AI tools.
// Built only from the sources (the token file, the definitions and coded table the content module hands over, the
// version file, and the changelog for the release date), so it holds nothing that isn't already true of the library.
//   ai/index.json         What the export is, its version, the files, and how to use them; also the content
//                         of llms.txt, which the site build writes from it (llms.mjs)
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
import { loadConfig } from "../config/load.mjs";
import type { FoundryConfig } from "../config/types";
import type { AiContent } from "../format/ai";
import { variantCount, type PropertyDef } from "../format/components";
import type { DocTarget } from "../format/docs";
import { TOOL_NAMES } from "../mcp/src/tool-names";
import { CSS_STATES, DISABLED, REST, codedComponent, propName, stateParts, type CodedComponent, type ReactComponent } from "../targets/react/mapping";
import { buildDtcg } from "../tokens/dtcg";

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
      // The icons' shared Docs page (the target's storybook.iconDocs), when the design system has one.
      ...(TARGET.storybook?.iconDocs ? { storybook: storybookDocsUrl(TARGET.storybook.iconDocs) } : {}),
    },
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
    // The content of llms.txt at the site root (llms.mjs renders it).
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
    "tokens.dtcg.json": json(buildDtcg(tokens, config, CONTENT.dtcg, EXTENSION)),
    "guidelines.json": json(guidelines),
  };
  return Object.fromEntries(FILES.map((file) => [file, files[file]]));
}
