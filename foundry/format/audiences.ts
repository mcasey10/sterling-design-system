// The audience-matrix format: who a design system is for, why each would use it, and where each should go, with how
// each gets it (site/render/audiences.ts draws it as an HTML table and as Markdown). How a reader gets something is a
// short label the design system chooses (H); it also says which labels need no setup and what each means.

/** One link of a place. */
export interface Link {
  label: string;
  url: string;
}

/** Somewhere to go: one link, or a few that give the same thing ("Token reference and Storybook"). */
export interface Place<H extends string = string> {
  links: Link[];
  /** What it gives you, in a line. */
  note: string;
  how: H;
  /** Another way to what the place before gives: shown after "Or". */
  or?: boolean;
}

export interface Audience<H extends string = string> {
  id: string;
  /** Who: "Developer". */
  role: string;
  /** Why this role would use the design system, in a sentence, addressed to them. */
  why: string;
  places: Place<H>[];
}
