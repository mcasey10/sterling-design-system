// Sterling's token file, typed: ../../tokens/tokens.json (bundled by esbuild at build time), with the groups Sterling's
// pages read. The generic helpers are Foundry's (@mcasey10/foundry/plugin/core/tokens.ts), re-exported here.

import raw from "../../tokens/tokens.json";
import { tokens as tokenModel } from "../../foundry.config.json";
import { aliasTarget, type Hex, type ModeValues, type TextStyleToken } from "@mcasey10/foundry/plugin/core/tokens";

export { entries, aliasTarget, hexToRgb, type Hex, type ModeValues, type TextStyleToken } from "@mcasey10/foundry/plugin/core/tokens";

export interface Tokens {
  primitives: Record<string, Record<string, Hex>>;
  color: { $modes: string[] } & Record<string, unknown>;
  spacing: Record<string, number>;
  size: Record<string, number>;
  density: { $modes: string[] } & Record<string, unknown>;
  typography: { fontFamily: string; styles: Record<string, TextStyleToken> };
}

export const tokens = raw as unknown as Tokens;

/** Sterling's token groups that are variable collections. */
export type CollectionGroup = "primitives" | "color" | "spacing" | "size" | "density";

/** Each collection's Figma name, by token group, from foundry.config.json (tokens.collections). */
export const COLLECTIONS = {} as Record<CollectionGroup, string>;
for (const c of tokenModel.collections) COLLECTIONS[c.group as CollectionGroup] = c.name;

/** Resolves a Color token to its hex value in a mode, plus the primitive it aliases (if any). */
export function resolveColor(name: string, mode: string): { hex: Hex; alias: string | null } {
  const value = (tokens.color[name] as ModeValues<string>)[mode];
  const alias = aliasTarget(value);
  if (!alias) return { hex: value, alias: null };
  const [ramp, step] = alias.split("/");
  return { hex: tokens.primitives[ramp][step], alias };
}
