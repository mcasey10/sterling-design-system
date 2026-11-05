// The design tokens in the Design Tokens (DTCG) format, version 2025.10: the token file as the config describes it.
// The format has no modes, so each moded token's $value is its default mode and every mode is listed, with the
// value it resolves to, under $extensions[<extensionKey>].modes. Group paths follow the token names
// (surface/background is color.surface.background). Used by the AI export (ai/tokens.dtcg.json).

import type { Collection, FoundryConfig } from "../config/types";
import type { AiContent } from "../format/ai";
import { namesFor } from "./names.mjs";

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

/**
 * Every collection of the config in order, as a DTCG group, then the text styles: one writer, driven by each
 * collection's shape, type, modes and aliases. `words` are the design system's descriptions (its AI content's
 * `dtcg`); `extensionKey` is the key of its own data in each $extensions.
 */
export function buildDtcg(tokens: Json, config: FoundryConfig, words: AiContent["dtcg"], extensionKey: string) {
  const { cssVar, cssClass } = namesFor(config.tokens.prefix);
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
  const own = (data: Json) => ({ [extensionKey]: data });
  const cssName = (c: Collection, name: string) => cssVar(config.css.groups[c.group].name.replace("{name}", name));

  const out: Json = {};
  const defaultModes: Record<string, string> = Object.fromEntries(moded.map((c) => [c.group, defaultOf(c)]));
  for (const c of collections) {
    const describe = words.groups[c.group];
    const isModed = c.modes === "$modes";
    const group: Json = { $description: describe ? describe({ defaultMode: isModed ? defaultOf(c) : undefined }) : tokens[c.group].$notes };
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

  // The text styles (tokens.typography) are optional.
  const typographyGroup = config.tokens.typography?.group;
  const typography: Json = {};
  if (typographyGroup) typography.$description = words.groups[typographyGroup]({});
  for (const [name, style] of typographyGroup ? entries(tokens[typographyGroup].styles) : []) {
    typography[name] = {
      $type: "typography",
      $value: {
        fontFamily: style.fontFamily ?? tokens[typographyGroup!].fontFamily,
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
    $description: words.description({ defaultModes, extensionKey }),
    $extensions: own({
      version: tokens.$meta.version,
      modes: Object.fromEntries(moded.map((c) => [c.group, modesOf(c)])),
      defaultModes,
      css: words.css,
    }),
    ...out,
    ...(typographyGroup ? { [typographyGroup]: typography } : {}),
  };
}
