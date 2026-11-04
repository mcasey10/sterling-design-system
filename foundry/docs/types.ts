// The docs-sentence format: for each file, the rules docs:sync applies, in order. A design system's table
// (foundry.config.json `docs.sync`) exports a DocsFile[] as its default.

/** What every rule gets: the version, the counts (from the definitions the AI export reads, and the contrast rules
 * × the modes of tokens.contrast.collection), and the addresses module. */
export interface DocsContext {
  version: string;
  counts: { components: number; icons: number; contrastPairs: number; guidelineSections: number; patterns: number };
  addresses: Record<string, unknown>;
}

export type DocsRule =
  /** Replace what's between <!-- generated: name … --> and <!-- /generated: name -->. */
  | { kind: "block"; name: string; render: (ctx: DocsContext) => string }
  /** Replace every match; fail if there are fewer than `least`. */
  | { kind: "every"; pattern: RegExp; wording: (ctx: DocsContext) => string; least: number }
  /** Replace the one line that matches; fail unless exactly one does. */
  | { kind: "line"; pattern: RegExp; wording: (ctx: DocsContext) => string };

/** A file, from the root, and its rules, applied in order. */
export interface DocsFile {
  file: string;
  rules: DocsRule[];
}
