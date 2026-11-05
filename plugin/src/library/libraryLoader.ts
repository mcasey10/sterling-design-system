// Read-only access to a library that "Build library" has already generated. Used by "Build example"
// so it can build its page without writing to variables, text styles, or any library page.

import { collections as configCollections, KitVariables, CollectionContext, VariableIndex } from "../core/variables";
import { typography } from "../core/tokens";
import type { TextStyleIndex } from "../core/textStyles";
import type { Kit } from "../core/helpers";
import { warn } from "../core/log";
import { setup } from "../core/setup";

/** Something the library should hold isn't there: the message says to run "Build library" first. */
export class MissingKitError extends Error {
  constructor(what: string) {
    super(`${what} not found — run "Build library" first.`);
  }
}

async function loadVariables(): Promise<KitVariables> {
  const collections = new Map<string, CollectionContext>();
  const vars: VariableIndex = new Map();
  const all = await figma.variables.getLocalVariablesAsync();
  for (const { name } of configCollections()) {
    const collection = (await figma.variables.getLocalVariableCollectionsAsync()).find((c) => c.name === name);
    if (!collection) throw new MissingKitError(`Variable collection "${name}"`);
    const modeIds = new Map(collection.modes.map((m) => [m.name, m.modeId] as [string, string]));
    const byName = new Map<string, Variable>();
    for (const v of all) {
      if (v.variableCollectionId !== collection.id) continue;
      byName.set(v.name, v);
      vars.set(`${name}/${v.name}`, v);
    }
    collections.set(name, { collection, modeIds, byName });
  }
  return { vars, collections };
}

async function loadTextStyles(): Promise<TextStyleIndex> {
  const index: TextStyleIndex = new Map();
  const local = await figma.getLocalTextStylesAsync();
  for (const name of Object.keys(typography()?.styles ?? {})) {
    const style = local.find((s) => s.name === name);
    if (!style) {
      warn(`Text style "${name}" not found; text using it falls back to the default font. Run "Build library".`);
      continue;
    }
    try {
      await figma.loadFontAsync(style.fontName);
      index.set(name, style);
    } catch {
      warn(`Font for text style "${name}" is not available; text using it falls back to the default font.`);
    }
  }
  return index;
}

export async function loadKit(): Promise<Kit> {
  const variables = await loadVariables();
  const styles = await loadTextStyles();
  return { ...variables, styles };
}

/** The page that holds the library's components (`figma.componentsPage`), loaded. */
export async function loadComponentsPage(): Promise<PageNode> {
  const name = setup().figma.componentsPage;
  const page = figma.root.children.find((p) => p.name === name);
  if (!page) throw new Error(`${name} page not found — run "Build library" first.`);
  await page.loadAsync();
  return page;
}
