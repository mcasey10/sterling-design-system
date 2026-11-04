// The documentation format: each component's guidance and where its documentation points. Section and pattern
// names are the design system's own (Sterling narrows them to unions in definitions/docRegistry.ts).

export type DocTarget =
  | { page: "Guidelines"; section: string }
  | { page: "Guidelines"; component: string }
  | { page: "Patterns"; pattern: string }
  | { url: string; label?: string };

export interface ComponentDoc {
  description: string;
  details: string;
  use: string;
  dont: string;
  related: DocTarget[];
  docs?: DocTarget;
  /** Variants shown side by side in the component's usage entry (variant property → value). */
  preview?: Record<string, string>[];
}

/** A component's documentation with its link target resolved. */
export type ResolvedDoc = ComponentDoc & { docs: DocTarget };

/** The documentation shared by every icon; its description names the icon. */
export type IconDoc = Omit<ResolvedDoc, "description"> & { description: (name: string) => string };
