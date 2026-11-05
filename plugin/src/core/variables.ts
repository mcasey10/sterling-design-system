// Builds the variable collections from the token file, one per entry of the config's `tokens.collections`, in that
// order. Idempotent: collections, modes, and variables are matched by name and updated in place, never duplicated.
//
// What each collection does comes from its entry: `shape` (ramps of steps, or flat names), `modes` (the group's
// `$modes`, or a fixed list), `aliases` (the collections a value may alias, by "{name}"), `aliasesRequired` (every
// value must be an alias: such values are never raw numbers, so sizing can't drift off-scale), `published` (described
// from "$descriptions"; unpublished variables are hidden from publishing), and `figmaScopes` (first match wins).

import type { Collection } from "../../../foundry/config/types";
import { entries, aliasTarget, hexToRgb, describeToken, tokenGroup, ModeValues } from "./tokens";
import { created, updated, warn } from "./log";
import { setup, logPrefix } from "./setup";

/** Lookup of every variable the design system owns, keyed by "Collection/variable/name". */
export type VariableIndex = Map<string, Variable>;

export interface KitVariables {
  vars: VariableIndex;
  /** Collection name → collection + the mode IDs that exist in this file. */
  collections: Map<string, CollectionContext>;
}

export interface CollectionContext {
  collection: VariableCollection;
  /** Mode name → modeId, for the modes that exist (may be fewer than requested). */
  modeIds: Map<string, string>;
  byName: Map<string, Variable>;
}

/** The collections, in build order. */
export const collections = (): Collection[] => setup().tokenModel.collections;

/** A collection's Figma name, by its token group. */
const collectionName = (group: string) => collections().find((c) => c.group === group)!.name;

/** A collection's modes: the group's `$modes`, or the fixed list. */
const modesOf = (c: Collection): string[] =>
  c.modes === "$modes" ? (tokenGroup(c.group) as { $modes: string[] }).$modes : c.modes;

async function getCollection(name: string, modeNames: string[]): Promise<CollectionContext> {
  const existing = (await figma.variables.getLocalVariableCollectionsAsync()).find((c) => c.name === name);
  const collection = existing ?? figma.variables.createVariableCollection(name);
  if (existing) updated(`Collection ${name}`);
  else created(`Collection ${name}`);

  const modeIds = new Map<string, string>();
  modeNames.forEach((modeName, i) => {
    const match = collection.modes.find((m) => m.name === modeName);
    if (match) {
      modeIds.set(modeName, match.modeId);
      return;
    }
    // A new collection starts with one default mode ("Mode 1"): rename it to the first mode.
    const first = collection.modes[0];
    if (i === 0 && !modeNames.includes(first.name)) {
      collection.renameMode(first.modeId, modeName);
      modeIds.set(modeName, first.modeId);
      return;
    }
    try {
      modeIds.set(modeName, collection.addMode(modeName));
    } catch (e) {
      // Plans with a per-collection mode limit throw here. Keep going with the modes we have;
      // the remaining values stay in tokens.json.
      warn(
        `Could not add mode "${modeName}" to ${name} (${(e as Error).message}). ` +
          `Your Figma plan may limit modes per collection. Only these modes were created: ` +
          `${[...modeIds.keys()].join(", ")}. Values for "${modeName}" remain in tokens/tokens.json.`
      );
    }
  });

  const byName = new Map<string, Variable>();
  const all = await figma.variables.getLocalVariablesAsync();
  for (const v of all) if (v.variableCollectionId === collection.id) byName.set(v.name, v);

  return { collection, modeIds, byName };
}

function upsertVariable(
  ctx: CollectionContext,
  name: string,
  type: VariableResolvedDataType,
  scopes: VariableScope[],
  description?: string
): Variable | null {
  let variable = ctx.byName.get(name);
  if (variable && variable.resolvedType !== type) {
    warn(`${ctx.collection.name}/${name} exists as ${variable.resolvedType}, expected ${type}; left unchanged.`);
    return null;
  }
  if (!variable) {
    variable = figma.variables.createVariable(name, ctx.collection, type);
    ctx.byName.set(name, variable);
    created(`Variable ${ctx.collection.name}/${name}`);
  } else {
    updated(`Variable ${ctx.collection.name}/${name}`);
  }
  variable.scopes = scopes;
  // Published variables carry a description from tokens.json; written only when it differs.
  if (description !== undefined && variable.description !== description) variable.description = description;
  return variable;
}

/** A variable's scopes: the first of the collection's rules whose `match` matches its name (no `match`: any name). */
function scopesFor(c: Collection, name: string): VariableScope[] {
  const rule = (c.figmaScopes ?? []).find((r) => r.match === undefined || new RegExp(r.match).test(name));
  return rule ? ([...rule.scopes] as VariableScope[]) : [];
}

function warnUnknownVariables(ctx: CollectionContext, expected: Set<string>) {
  for (const name of ctx.byName.keys()) {
    if (!expected.has(name)) {
      warn(`${ctx.collection.name}/${name} is not in tokens.json. It was kept; delete it manually if unused.`);
    }
  }
}

/** The variable an alias like "{size/32}" points to: the one in the collection's aliased collections holding that name. */
function aliasedVariable(index: VariableIndex, c: Collection, target: string): Variable | undefined {
  for (const group of c.aliases ?? []) {
    const found = index.get(`${collectionName(group)}/${target}`);
    if (found) return found;
  }
  return undefined;
}

/** The names of the collections a collection's values may alias. */
const aliasedNames = (c: Collection) => (c.aliases ?? []).map(collectionName);

/** A literal value as Figma takes it: a color from its hex, a dimension as the number. */
const literal = (c: Collection, value: unknown): VariableValue =>
  c.type === "color" ? hexToRgb(value as string) : (value as number);

/** The variables of one collection, each with its name and its value(s): one value, or a value per mode. */
function tokensOf(c: Collection): [string, unknown][] {
  const group = tokenGroup(c.group);
  if (c.shape === "flat") return entries<unknown>(group);
  const out: [string, unknown][] = [];
  for (const [ramp, steps] of Object.entries(group)) {
    for (const [step, value] of Object.entries(steps as Record<string, unknown>)) out.push([`${ramp}/${step}`, value]);
  }
  return out;
}

async function buildCollection(c: Collection, index: VariableIndex): Promise<CollectionContext> {
  const ctx = await getCollection(c.name, modesOf(c));
  const expected = new Set<string>();
  const type: VariableResolvedDataType = c.type === "color" ? "COLOR" : "FLOAT";
  for (const [name, values] of tokensOf(c)) {
    expected.add(name);
    // Empty scopes hide a variable from property pickers (unpublished collections steer designers to the published ones).
    const v = upsertVariable(ctx, name, type, scopesFor(c, name), c.published ? describeToken(c.group, name) : undefined);
    if (!v) continue;
    if (!c.published) v.hiddenFromPublishing = true;
    const perMode = typeof values === "object" && values !== null;
    for (const [modeName, modeId] of ctx.modeIds) {
      const raw = perMode ? (values as ModeValues<unknown>)[modeName] : values;
      const target = typeof raw === "string" ? aliasTarget(raw) : null;
      if (c.aliasesRequired) {
        // Existing variables keep their IDs: only their per-mode values change, so every component binding and
        // instance keeps working.
        const scale = target ? aliasedVariable(index, c, target) : undefined;
        if (!scale) {
          warn(`${c.name}/${name} (${modeName}) must alias a ${aliasedNames(c).join(" or ")} variable; "${raw}" isn't one. Value left unchanged.`);
          continue;
        }
        const current = v.valuesByMode[modeId] as VariableAlias | number | undefined;
        const alreadyAliased = typeof current === "object" && current !== null && current.id === scale.id;
        if (!alreadyAliased) v.setValueForMode(modeId, figma.variables.createVariableAlias(scale));
      } else if (target) {
        const aliased = aliasedVariable(index, c, target);
        if (!aliased) {
          warn(`${c.name}/${name} (${modeName}) aliases unknown primitive ${target}; skipped.`);
          continue;
        }
        v.setValueForMode(modeId, figma.variables.createVariableAlias(aliased));
      } else {
        v.setValueForMode(modeId, literal(c, raw));
      }
    }
    index.set(`${c.name}/${name}`, v);
  }
  warnUnknownVariables(ctx, expected);
  return ctx;
}

/**
 * Safety check for a collection whose values must all be aliases: logs every variable's alias per mode and warns
 * if any value is a raw number (or an alias outside the collections it may alias).
 */
export async function checkAliases(c: Collection, ctx: CollectionContext): Promise<void> {
  const allowed = aliasedNames(c);
  const lines: string[] = [];
  let raw = 0;
  for (const [name, v] of ctx.byName) {
    const parts: string[] = [];
    for (const [modeName, modeId] of ctx.modeIds) {
      const value = v.valuesByMode[modeId];
      if (typeof value === "object" && value !== null && "type" in value && value.type === "VARIABLE_ALIAS") {
        const target = await figma.variables.getVariableByIdAsync(value.id);
        const collection = target && (await figma.variables.getVariableCollectionByIdAsync(target.variableCollectionId));
        const ok = collection && allowed.includes(collection.name);
        parts.push(`${modeName} → ${target ? target.name : "?"}`);
        if (!ok) {
          raw++;
          warn(`${c.name}/${name} (${modeName}) aliases a variable outside the ${allowed.join(" / ")} scales.`);
        }
      } else {
        raw++;
        parts.push(`${modeName} = ${String(value)} (RAW)`);
        warn(`${c.name}/${name} (${modeName}) is a raw number (${String(value)}), not an alias.`);
      }
    }
    lines.push(`  ${name}: ${parts.join(" · ")}`);
  }
  console.log(`${logPrefix()} ${c.name} aliases (${raw === 0 ? "all values are aliases" : `${raw} raw value(s)`}):\n${lines.join("\n")}`);
}

/** Creates or updates all collections, in config order: a collection comes after the ones it aliases. */
export async function buildVariables(): Promise<KitVariables> {
  const vars: VariableIndex = new Map();
  const built = new Map<string, CollectionContext>();
  for (const c of collections()) {
    const ctx = await buildCollection(c, vars);
    built.set(c.name, ctx);
    if (c.aliasesRequired) await checkAliases(c, ctx);
  }
  return { vars, collections: built };
}
