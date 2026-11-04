// The server's tools: what each is called, what it tells a client about itself, and what it returns. Every
// tool is read-only and answers from the bundled export (data.ts). The logic is plain functions over that
// data, so the tests call it directly; server.ts only wires it to the protocol. Every sentence that is the
// design system's own (titles, descriptions, argument descriptions, some replies) comes from its profile.

import { z } from "zod";
import PROFILE from "@foundry-mcp/profile";
import { CODE_BLOCK, COMPONENTS, EXTENSION, ICONS, INDEX, PATTERNS, PREFIX, SECTIONS, TOKENS, type ComponentEntry, type TokenNode } from "./data";
import { closest, indexBy, norm, type Candidate } from "./lookup";
import { TOOL_NAMES, type ToolName } from "./tool-names";

/** What a tool returns: data, or an error a client can act on (with the closest names, when a name was unknown). */
export type Result = { ok: true; data: unknown } | { ok: false; error: string; suggestions: string[] };
const ok = (data: unknown): Result => ({ ok: true, data });
const fail = (error: string, suggestions: string[] = [], hint = ""): Result => ({
  ok: false,
  error: [error, suggestions.length ? `Closest matches: ${suggestions.join(", ")}.` : "", hint].filter(Boolean).join(" "),
  suggestions,
});
const list = (names: string[]) => names.join(", ");

// ---------------------------------------------------------------- components

const categoryOf = (name: string) => name.split("/")[0];
const { first: FIRST, last: ICON_CATEGORY } = PROFILE.categories;
/** The component folders, alphabetically after the profile's first, with the icons' category last. */
export const CATEGORIES = [...[...new Set(COMPONENTS.map((c) => categoryOf(c.name)))].sort((a, b) => Number(b === FIRST) - Number(a === FIRST) || a.localeCompare(b)), ICON_CATEGORY];
/** "icon": the icons' category as names are matched. */
const ICON_KEY = norm(ICON_CATEGORY);
const leafOf = (name: string) => name.slice(name.indexOf("/") + 1);
/** A component's code block (mcp.codeBlock): its component name and props in the target the tools describe. */
const codeOf = (c: ComponentEntry): ComponentEntry["react"] => (c as unknown as Record<string, ComponentEntry["react"]>)[CODE_BLOCK];

const componentIndex = indexBy(COMPONENTS, (c) => [c.name, codeOf(c).component, leafOf(c.name), c.id]);
/** "search" → "search", "chevrondown" → "chevron-down": an icon's name by its letters. */
const iconIndex = new Map(ICONS.names.map((full) => [norm(leafOf(full)), leafOf(full)]));
const componentCandidates: Candidate[] = [
  ...COMPONENTS.map((c) => ({ label: `${c.name} (${codeOf(c).component})`, keys: [c.name, codeOf(c).component, leafOf(c.name)] })),
  ...ICONS.names.map((full) => ({ label: full, keys: [full, leafOf(full)] })),
];
const iconCandidates: Candidate[] = ICONS.names.map((full) => ({ label: full, keys: [leafOf(full)] }));

const summaryOf = (c: ComponentEntry) => ({ name: c.name, react: codeOf(c).component, category: categoryOf(c.name), description: c.description });
const iconSummary = () => ({
  name: ICONS.name,
  react: codeOf(ICONS).component,
  category: ICON_CATEGORY,
  description: `${ICONS.names.length} icons that share one entry: ${ICONS.details}`,
  names: ICONS.names,
});

export function listComponents(category?: string): Result {
  if (!category) return ok({ count: COMPONENTS.length, categories: CATEGORIES, package: INDEX.package, components: COMPONENTS.map(summaryOf), icons: iconSummary() });
  const wanted = CATEGORIES.find((c) => norm(c) === norm(category) || norm(`${c}s`) === norm(category));
  if (!wanted) return fail(`No category named "${category}".`, [], `Categories: ${list(CATEGORIES)}.`);
  if (wanted === ICON_CATEGORY) return ok({ count: 0, category: wanted, components: [], icons: iconSummary() });
  const components = COMPONENTS.filter((c) => categoryOf(c.name) === wanted).map(summaryOf);
  return ok({ count: components.length, category: wanted, components });
}

/** The shared Icon entry, saying which icon was asked for when one was. */
const iconResult = (icon?: string) => ({
  ...(icon ? { requested: { icon, figmaName: `${ICON_CATEGORY}/${icon}`, react: PROFILE.messages.iconSnippet(icon) } } : {}),
  ...ICONS,
});

export function getComponent(name: string): Result {
  const key = norm(name);
  const component = componentIndex.get(key);
  if (component) return ok(component);
  if (key === ICON_KEY || key === `${ICON_KEY}s`) return ok(iconResult());
  // "Icon/search", "IconSearch", or the bare "search" when no component answers to it.
  const icon = iconIndex.get(key.startsWith(ICON_KEY) ? key.slice(ICON_KEY.length) : key) ?? iconIndex.get(key);
  if (icon) return ok(iconResult(icon));
  if (key.startsWith(ICON_KEY) && name.includes("/")) {
    return fail(`No icon named "${leafOf(name)}".`, suggest(leafOf(name), iconCandidates, ["icon"]), PROFILE.messages.iconCount(ICONS.names.length));
  }
  return fail(`No component named "${name}".`, suggest(name, componentCandidates, ["component", "icon"]), "Call list_components to see every component.");
}

// ---------------------------------------------------------------- tokens

interface Token {
  /** The name in Figma: "surface/background", "space/8", "Body". */
  name: string;
  collection: string;
  /** The DTCG path: "color.surface.background". */
  path: string;
  /** The CSS custom property (--stl-…) or, for a text style, the class (.stl-text-…). */
  css: string;
  node: TokenNode;
}

const TOKEN_LIST: Token[] = [];
(function walk(node: TokenNode, path: string[]) {
  if ("$value" in node) {
    const own = node.$extensions[EXTENSION];
    TOKEN_LIST.push({ name: own.figmaName, collection: path[0], path: path.join("."), css: own.cssVar ?? own.cssClass, node });
    return;
  }
  for (const [key, child] of Object.entries(node)) if (!key.startsWith("$")) walk(child, [...path, key]);
})(TOKENS, []);

export const COLLECTIONS = Object.keys(TOKENS).filter((key) => !key.startsWith("$"));
const tokenByPath = new Map(TOKEN_LIST.map((t) => [t.path, t]));
const tokenIndex = indexBy(TOKEN_LIST, (t) => [t.name, `${t.collection}/${t.name}`, t.path, t.css]);
const tokenCandidates: Candidate[] = TOKEN_LIST.map((t) => ({ label: `${t.name} (${t.css})`, keys: [t.name, t.css, t.path] }));
const own = (t: Token) => t.node.$extensions[EXTENSION];
/** A collection's modes ("Light", "Dark"), or none. */
const modesOf = (collection: string): string[] => TOKENS.$extensions[EXTENSION].modes[collection] ?? [];
const defaultMode = (collection: string): string | undefined => TOKENS.$extensions[EXTENSION].defaultModes[collection];

/** "{primitives.neutral.50}" → "neutral/50": the Figma name of the token a value aliases, or undefined. */
const aliasOf = (value: unknown) => {
  const path = typeof value === "string" ? /^\{(.+)\}$/.exec(value)?.[1] : undefined;
  return path ? tokenByPath.get(path)?.name ?? path : undefined;
};
/** A literal value in a short, readable form: "#F7F8FA", "#14181D at 50%", "8px", or a text style's parts. */
function literal(type: string, value: any): unknown {
  if (type === "color") return value.alpha === undefined ? value.hex : `${value.hex} at ${Math.round(value.alpha * 100)}%`;
  if (type === "dimension") return `${value.value}${value.unit}`;
  if (type === "typography") {
    return { fontFamily: value.fontFamily, fontSize: literal("dimension", value.fontSize), fontWeight: value.fontWeight, lineHeight: value.lineHeight, letterSpacing: literal("dimension", value.letterSpacing) };
  }
  return value;
}
/** A token's value in one mode, or its only value: what it aliases (if anything) and what that resolves to. */
function valueOf(token: Token, mode?: string) {
  const type = token.node.$type;
  if (mode) {
    const entry = own(token).modes[mode];
    const alias = aliasOf(entry.$value);
    return { ...(alias ? { aliasOf: alias } : {}), value: literal(type, entry.resolved) };
  }
  return { value: literal(type, token.node.$value) };
}

export function getTokens(collection?: string, mode?: string): Result {
  const everyMode = COLLECTIONS.flatMap((c) => modesOf(c).map((m) => ({ collection: c, mode: m })));
  const wantedMode = mode ? everyMode.find((m) => norm(m.mode) === norm(mode)) : undefined;
  if (mode && !wantedMode) return fail(`No mode named "${mode}".`, [], `Modes: ${list(everyMode.map((m) => `${m.mode} (${m.collection})`))}.`);
  // A mode alone says which collection is meant: Light and Dark are color, the densities are density.
  const wanted = collection ? COLLECTIONS.find((c) => norm(c) === norm(collection)) : wantedMode?.collection;
  if (collection && !wanted) return fail(`No token collection named "${collection}".`, closest(collection, COLLECTIONS.map((c) => ({ label: c, keys: [c] }))), `Collections: ${list(COLLECTIONS)}.`);
  if (!wanted) {
    return ok({
      collections: COLLECTIONS.map((c) => ({
        name: c,
        tokens: TOKEN_LIST.filter((t) => t.collection === c).length,
        ...(modesOf(c).length ? { modes: modesOf(c), defaultMode: defaultMode(c) } : {}),
        description: TOKENS[c].$description,
      })),
      next: "Call get_tokens with a collection to list its tokens, or get_token with a name for one token.",
    });
  }
  if (wantedMode && wantedMode.collection !== wanted) {
    const modes = modesOf(wanted);
    return fail(`The ${wanted} collection has no ${wantedMode.mode} mode.`, [], modes.length ? `Its modes: ${list(modes)}.` : "It has one value per token, with no modes.");
  }
  const modes = modesOf(wanted);
  const tokens = TOKEN_LIST.filter((t) => t.collection === wanted).map((t) => ({
    name: t.name,
    css: t.css,
    ...(wantedMode ? valueOf(t, wantedMode.mode) : modes.length ? { value: Object.fromEntries(modes.map((m) => [m, valueOf(t, m).value])) } : valueOf(t)),
    ...(t.node.$description ? { description: t.node.$description } : {}),
  }));
  return ok({
    collection: wanted,
    description: TOKENS[wanted].$description,
    ...(modes.length ? { modes, mode: wantedMode?.mode ?? "all" } : {}),
    count: tokens.length,
    tokens,
  });
}

export function getToken(name: string): Result {
  const token = tokenIndex.get(norm(name));
  if (!token) return fail(`No token named "${name}".`, suggest(name, tokenCandidates, ["token"]), "Call get_tokens with a collection to list its tokens.");
  const extra = own(token);
  const modes = modesOf(token.collection);
  const alias = aliasOf(token.node.$value);
  return ok({
    name: token.name,
    collection: token.collection,
    type: token.node.$type,
    ...(token.node.$description ? { description: token.node.$description } : {}),
    ...(extra.note ? { note: extra.note } : {}),
    css: token.css,
    dtcgPath: token.path,
    ...(extra.published === false ? { published: false, use: "A primitive: hidden in Figma. Use the semantic color tokens that alias it." } : {}),
    ...(modes.length
      ? { defaultMode: defaultMode(token.collection), modes: Object.fromEntries(modes.map((m) => [m, valueOf(token, m)])) }
      : { ...(alias ? { aliasOf: alias } : {}), ...valueOf(token) }),
    ...(extra.lineHeightPx ? { lineHeightPx: extra.lineHeightPx } : {}),
    ...(extra.tabularFigures ? { tabularFigures: true } : {}),
    ...(extra.textDecoration ? { textDecoration: extra.textDecoration } : {}),
  });
}

// ---------------------------------------------------------------- guidelines and patterns

const sectionIndex = indexBy(SECTIONS, (s) => [s.name, s.id]);
const patternIndex = indexBy(PATTERNS, (p) => [p.name, p.id]);
const sectionCandidates: Candidate[] = SECTIONS.map((s) => ({ label: s.name, keys: [s.name] }));
const patternCandidates: Candidate[] = PATTERNS.map((p) => ({ label: p.name, keys: [p.name] }));

export function listGuidelines(): Result {
  return ok({
    sections: SECTIONS.map((s) => ({ name: s.name, summary: s.summary })),
    patterns: PATTERNS.map((p) => ({ name: p.name, summary: p.summary })),
    next: "Call get_guideline with a section name, or get_pattern with a pattern name.",
  });
}

export function getGuideline(section: string): Result {
  const found = sectionIndex.get(norm(section));
  if (found) return ok(found);
  const pattern = patternIndex.get(norm(section));
  if (pattern) return fail(`"${pattern.name}" is a pattern, not a guideline section.`, [], `Call get_pattern("${pattern.name}").`);
  return fail(`No guideline section named "${section}".`, suggest(section, sectionCandidates, ["guideline"]), `Sections: ${list(SECTIONS.map((s) => s.name))}.`);
}

export function getPattern(name: string): Result {
  const found = patternIndex.get(norm(name));
  if (found) return ok(found);
  const section = sectionIndex.get(norm(name));
  if (section) return fail(`"${section.name}" is a guideline section, not a pattern.`, [], `Call get_guideline("${section.name}").`);
  return fail(`No pattern named "${name}".`, suggest(name, patternCandidates, ["pattern"]), `Patterns: ${list(PATTERNS.map((p) => p.name))}.`);
}

// ---------------------------------------------------------------- search

interface Doc {
  type: "component" | "icon" | "guideline" | "pattern" | "token";
  name: string;
  /** Other names it answers to, weighted like the name. */
  aliases: string[];
  /** Everything else that can match, in the order an excerpt should prefer. */
  text: string[];
  tool: ToolName;
  argument: Record<string, string>;
}

const DOCS: Doc[] = [
  ...COMPONENTS.map((c): Doc => ({
    type: "component", name: c.name, aliases: [codeOf(c).component],
    text: [c.description, c.details, `Use when: ${c.useWhen}`, `Don't use when: ${c.dontUseWhen}`, ...codeOf(c).props.map((p) => (p.note ? `${p.name}: ${p.note}` : p.name))],
    tool: "get_component", argument: { name: c.name },
  })),
  ...ICONS.names.map((full): Doc => ({
    type: "icon", name: full, aliases: [leafOf(full)], text: [ICONS.details],
    tool: "get_component", argument: { name: full },
  })),
  ...SECTIONS.map((s): Doc => ({
    type: "guideline", name: s.name, aliases: [],
    text: [s.summary, ...s.rules.map((r) => `${r.term}: ${r.text}`), ...s.doDont.flatMap((d) => [d.title, `Do: ${d.do}`, `Don't: ${d.dont}`]), ...(s.table?.rows ?? []).map((row) => row.filter(Boolean).join(" · "))],
    tool: "get_guideline", argument: { section: s.name },
  })),
  ...PATTERNS.map((p): Doc => ({
    type: "pattern", name: p.name, aliases: [],
    text: [p.summary, `Use when: ${p.useWhen}`, `Don't use when: ${p.dontUseWhen}`, ...p.steps.map((s) => `${s.label}: ${s.note}`)],
    tool: "get_pattern", argument: { name: p.name },
  })),
  ...TOKEN_LIST.map((t): Doc => ({
    type: "token", name: t.name, aliases: [t.css],
    text: [t.node.$description ?? "", own(t).note ?? ""].filter(Boolean),
    tool: "get_token", argument: { name: t.name },
  })),
];
const SEARCH_LIMIT = 10;
const TYPE_ORDER = ["component", "pattern", "guideline", "icon", "token"];

/** The passage of a doc's text that holds the most query words, cut to a readable length around the first one. */
function excerpt(doc: Doc, words: string[]): string {
  let best = doc.text[0] ?? "";
  let most = 0;
  for (const passage of doc.text) {
    const lower = passage.toLowerCase();
    const hits = words.filter((w) => lower.includes(w)).length;
    if (hits > most) [best, most] = [passage, hits];
  }
  if (best.length <= 220) return best;
  const at = Math.max(0, Math.min(...words.map((w) => best.toLowerCase().indexOf(w)).filter((i) => i >= 0), best.length) - 60);
  const start = at === 0 ? 0 : best.indexOf(" ", at) + 1;
  return (start ? "… " : "") + best.slice(start, start + 220).replace(/\s+\S*$/, "") + " …";
}

/** Every doc that holds at least one of the words, best first. */
function rank(words: string[], phrase: string) {
  const scored = DOCS.map((doc) => {
    const names = [doc.name, ...doc.aliases].join(" ").toLowerCase();
    const body = doc.text.join(" ").toLowerCase();
    let score = 0;
    let matched = 0;
    for (const word of words) {
      const inName = names.includes(word);
      const inBody = body.includes(word);
      if (inName || inBody) matched++;
      score += (inName ? 6 : 0) + (inBody ? 1 + Math.min(body.split(word).length - 2, 3) * 0.5 : 0);
    }
    // Every word found beats any single word; the whole phrase, in order, beats both.
    if (matched === words.length) score += 10;
    if (words.length > 1 && (names.includes(phrase) || body.includes(phrase))) score += 10;
    return { doc, score, matched };
  }).filter((s) => s.matched > 0);
  return scored.sort((a, b) => b.score - a.score || TYPE_ORDER.indexOf(a.doc.type) - TYPE_ORDER.indexOf(b.doc.type) || a.doc.name.localeCompare(b.doc.name));
}

/** How a doc is named in a list of closest matches: as the tool that returns it names it. */
function labelOf(doc: Doc): string {
  if (doc.type === "component") return `${doc.name} (${doc.aliases[0]})`;
  if (doc.type === "token") return `${doc.name} (${doc.aliases[0]})`;
  return doc.name;
}

/**
 * The closest known names to one that matched nothing, at most five: names a typo away first, then the items
 * of the right kind that are about the same thing ("DataTable" → the data grid, "Modal" → the dialog).
 */
function suggest(name: string, candidates: Candidate[], types: Doc["type"][]): string[] {
  const typos = closest(name, candidates);
  // "DataTable" → data, table. Short words say too little to match on.
  const words = [...new Set(name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && w !== ICON_KEY && w !== PREFIX))];
  const about = words.length ? rank(words, words.join(" ")).filter((s) => types.includes(s.doc.type)).slice(0, 3).map((s) => labelOf(s.doc)) : [];
  return [...new Set([...typos, ...about])].slice(0, 5);
}

export function search(query: string): Result {
  const phrase = query.trim().toLowerCase();
  const words = [...new Set(phrase.split(/[^a-z0-9/-]+/).filter((w) => w.length > 1))];
  if (!words.length) return fail(PROFILE.messages.searchEmpty);
  const scored = rank(words, phrase);
  const results = scored.slice(0, SEARCH_LIMIT).map(({ doc }) => ({ type: doc.type, name: doc.name, excerpt: excerpt(doc, words), tool: doc.tool, arguments: doc.argument }));
  return ok({
    query,
    found: scored.length,
    shown: results.length,
    results,
    ...(results.length ? {} : { next: "Nothing matched. Try one word, or call list_components or list_guidelines to browse." }),
  });
}

// ---------------------------------------------------------------- the tools, as a client sees them

export interface Tool {
  name: ToolName;
  /** A short name for people. */
  title: string;
  /** What an AI client reads to decide whether to call the tool. */
  description: string;
  /** The arguments, as a zod shape. */
  input: z.ZodRawShape;
  run: (args: Record<string, string | undefined>) => Result;
}

/** What a tool's wording may use. */
const FACTS = { categories: CATEGORIES, collections: COLLECTIONS, modesOf, sections: SECTIONS, patterns: PATTERNS, iconCount: ICONS.names.length, searchLimit: SEARCH_LIMIT };
const WORDING = PROFILE.tools(FACTS);
/** A string argument, required or optional, described as the profile says. */
const arg = (tool: ToolName, name: string, optional = false) => {
  const description = WORDING[tool]?.args?.[name];
  if (!description) throw new Error(`The profile describes no argument ${name} of ${tool}`);
  return optional ? z.string().optional().describe(description) : z.string().describe(description);
};
/** A tool's title, description and arguments from the profile, with its logic. */
const tool = (name: ToolName, input: z.ZodRawShape, run: Tool["run"]): Tool => {
  const wording = WORDING[name];
  if (!wording) throw new Error(`The profile has no wording for the ${name} tool`);
  return { name, title: wording.title, description: wording.description, input, run };
};

export const TOOLS: Tool[] = [
  tool("list_components", { category: arg("list_components", "category", true) }, (args) => listComponents(args.category)),
  tool("get_component", { name: arg("get_component", "name") }, (args) => getComponent(args.name ?? "")),
  tool("get_tokens", { collection: arg("get_tokens", "collection", true), mode: arg("get_tokens", "mode", true) }, (args) => getTokens(args.collection, args.mode)),
  tool("get_token", { name: arg("get_token", "name") }, (args) => getToken(args.name ?? "")),
  tool("list_guidelines", {}, () => listGuidelines()),
  tool("get_guideline", { section: arg("get_guideline", "section") }, (args) => getGuideline(args.section ?? "")),
  tool("get_pattern", { name: arg("get_pattern", "name") }, (args) => getPattern(args.name ?? "")),
  tool("search", { query: arg("search", "query") }, (args) => search(args.query ?? "")),
];

if (TOOLS.map((t) => t.name).join() !== TOOL_NAMES.join()) throw new Error("TOOLS and TOOL_NAMES list different tools");
