// The component definitions format: each component's Figma variant properties and component properties, as plain
// data. A design system writes its own table in this shape (Sterling: definitions/components.ts, which keeps its own
// copies of these types so its package declarations never import Foundry); Foundry's tools read it structurally.

export type PropertyType = "TEXT" | "BOOLEAN" | "INSTANCE_SWAP" | "SLOT";

export interface PropertyDef {
  name: string;
  type: PropertyType;
  /**
   * TEXT: the default text. BOOLEAN: the default value. INSTANCE_SWAP: the default icon's name (a key of
   * ICONS). SLOT: none.
   */
  default?: string | boolean;
}

export interface ComponentDef {
  /** Variant properties in declaration order, each with its values in display order. */
  variants: Record<string, readonly string[]>;
  /** Component properties (text, boolean, instance swap, slot), in the order they're created. */
  properties: readonly PropertyDef[];
}

/** How many variants a definition makes: the product of its variant properties' value counts. */
export const variantCount = (def: ComponentDef) => Object.values(def.variants).reduce((n, values) => n * values.length, 1);
