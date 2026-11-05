// The guidelines format: each section's summary, rules and do / don't pairs; each pattern's summary, when to use it
// and its numbered steps, and the one helper that reads it. Names are the design system's own: Sterling narrows them
// in definitions/guidelines.ts (the type parameter); without it they are any string.

/** A do / don't pair: the rule it shows, and the note under each example. */
export interface DoDont {
  title: string;
  do: string;
  dont: string;
}

export interface Guideline<Name extends string = string> {
  name: Name;
  summary: string;
  /** A table shown instead of rules. The first column groups rows: "" continues the group above. */
  table?: { headers: string[]; rows: string[][] };
  /** Term and text, in page order. */
  rules: [string, string][];
  doDont: DoDont[];
}

export interface PatternDoc<Name extends string = string> {
  name: Name;
  summary: string;
  /** Completes "Use when …". */
  use: string;
  /** Completes "Don't use when …". */
  dont: string;
  /** Numbered from 1: the label above a region of the composition, and the note with the same number. */
  steps: [label: string, note: string][];
}

/** "starting a data view" → "Starting a data view": turns a "use when" phrase into a sentence. */
export const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
