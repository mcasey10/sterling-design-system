// The guidelines format: each section's summary, rules and do / don't pairs; each pattern's summary, when to use it
// and its numbered steps. Names are the design system's own.

/** A do / don't pair: the rule it shows, and the note under each example. */
export interface DoDont {
  title: string;
  do: string;
  dont: string;
}

export interface Guideline {
  name: string;
  summary: string;
  /** A table shown instead of rules. The first column groups rows: "" continues the group above. */
  table?: { headers: string[]; rows: string[][] };
  /** Term and text, in page order. */
  rules: [string, string][];
  doDont: DoDont[];
}

export interface PatternDoc {
  name: string;
  summary: string;
  /** Completes "Use when …". */
  use: string;
  /** Completes "Don't use when …". */
  dont: string;
  /** Numbered from 1: the label above a region of the composition, and the note with the same number. */
  steps: [label: string, note: string][];
}
