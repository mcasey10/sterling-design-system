// The documentation format: each component's guidance and where its documentation points, and the helpers that read
// it. Section and pattern names are the design system's own: Sterling narrows them to unions in
// definitions/docRegistry.ts (the type parameters); without them they are any string.

export type DocTarget<Section extends string = string, Pattern extends string = string> =
  | { page: "Guidelines"; section: Section }
  | { page: "Guidelines"; component: string }
  | { page: "Patterns"; pattern: Pattern }
  | { url: string; label?: string };

export interface ComponentDoc<Section extends string = string, Pattern extends string = string> {
  description: string;
  details: string;
  use: string;
  dont: string;
  related: DocTarget<Section, Pattern>[];
  docs?: DocTarget<Section, Pattern>;
  /**
   * Variants shown side by side in the component's entry under Guidelines › Component usage (variant
   * property → value). Default: the component's default variant alone.
   */
  preview?: Record<string, string>[];
}

/** A component's documentation with its link target resolved. */
export type ResolvedDoc<Section extends string = string, Pattern extends string = string> = ComponentDoc<Section, Pattern> & {
  docs: DocTarget<Section, Pattern>;
};

/** The documentation shared by every icon; its description names the icon. */
export type IconDoc<Section extends string = string, Pattern extends string = string> = Omit<ResolvedDoc<Section, Pattern>, "description"> & {
  description: (name: string) => string;
};

/** A Storybook title as it appears in a story id: lowercase, with every run of other characters as one hyphen. */
const storyId = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * The id of a component's Docs page in Storybook, e.g. "Controls/Icon button" → "components-controls-icon-button--docs".
 * Every icon shares the Icon page. `check:docs` fails if a published component has no such page.
 */
export const storybookDocsId = (name: string) => `${storyId(`Components/${name.startsWith("Icon/") ? "Icon" : name}`)}--docs`;

/** The address of a component's Docs page in the Storybook published at `storybook`. */
export const storybookDocsUrlAt = (storybook: string, name: string) => `${storybook}?path=/docs/${storybookDocsId(name)}`;

/** True if a component is published (names starting with "_" or "." are hidden from publishing). */
export const isPublished = (name: string) => !name.startsWith("_") && !name.startsWith(".");

/** Human-readable name of a documentation target, e.g. "Guidelines › Data display". */
export function targetLabel(t: DocTarget): string {
  if ("url" in t) return t.label ?? t.url;
  if (t.page === "Patterns") return `Patterns › ${t.pattern}`;
  return "component" in t ? `Guidelines › Component usage › ${t.component}` : `Guidelines › ${t.section}`;
}

/** The name of the frame a Guidelines or Patterns target points to. */
export function targetFrameName(t: Exclude<DocTarget, { url: string }>): string {
  if (t.page === "Patterns") return `Pattern/${t.pattern}`;
  return "component" in t ? `Component/${t.component}` : `Guideline/${t.section}`;
}

/** True if a description is exactly one sentence: one ending punctuation mark, at the end. */
export function isOneSentence(text: string): boolean {
  const t = text.trim();
  const ends = t.match(/[.!?](?=\s|$)/g) ?? [];
  return t.length > 0 && ends.length === 1 && /[.!?]$/.test(t);
}
