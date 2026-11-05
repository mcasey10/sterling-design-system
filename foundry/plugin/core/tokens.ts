// Helpers for the token file the plugin is given (runPlugin). Keys starting with "$" are metadata ($modes, $notes,
// $descriptions) and are skipped by the helpers.

import { setup } from "./setup";

export type Hex = string;
export type ModeValues<T> = Record<string, T>;

export interface TextStyleToken {
  fontSize: number;
  lineHeight: number;
  fontStyle: string;
  letterSpacing: number;
  tabularFigures?: boolean;
  /** "underline" for link text styles: the underline is part of the style, never written on a layer. */
  textDecoration?: "underline";
  /** Extra text appended to the generated style description. */
  description?: string;
  /** Overrides typography.fontFamily for this style (e.g. a monospace Code style). */
  fontFamily?: string;
}

/** The text styles group (`tokens.typography.group` in the config). */
export interface TypographyTokens {
  fontFamily: string;
  styles: Record<string, TextStyleToken>;
}

/** A group of the token file, by its key. */
export const tokenGroup = (group: string) => setup().tokens[group] as Record<string, unknown>;

/** The text styles group, or undefined if the config names none. */
export function typography(): TypographyTokens | undefined {
  const group = setup().tokenModel.typography?.group;
  return group ? (setup().tokens[group] as TypographyTokens) : undefined;
}

/**
 * The description of a published token, from its group's "$descriptions" ("" if there is none, which
 * `npm run check:tokens` and the library checks both report).
 */
export function describeToken(group: string, name: string): string {
  const descriptions = (tokenGroup(group) as { $descriptions?: Record<string, string> }).$descriptions;
  return descriptions?.[name] ?? "";
}

/** Entries of a token group, excluding "$" metadata keys. */
export function entries<T>(group: Record<string, unknown>): [string, T][] {
  return Object.keys(group)
    .filter((k) => !k.startsWith("$"))
    .map((k) => [k, group[k] as T]);
}

/** Returns the name an alias like "{neutral/50}" points to, or null for a literal. */
export function aliasTarget(value: string): string | null {
  const m = /^\{(.+)\}$/.exec(value);
  return m ? m[1] : null;
}

export function hexToRgb(hex: Hex): RGB | RGBA {
  const n = hex.replace("#", "");
  const rgb = {
    r: parseInt(n.slice(0, 2), 16) / 255,
    g: parseInt(n.slice(2, 4), 16) / 255,
    b: parseInt(n.slice(4, 6), 16) / 255,
  };
  // An 8-digit hex (#RRGGBBAA) carries opacity (a translucent color, such as a scrim).
  return n.length === 8 ? { ...rgb, a: parseInt(n.slice(6, 8), 16) / 255 } : rgb;
}
