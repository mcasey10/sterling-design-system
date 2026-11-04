// The setup-block format: the instructions a design system writes once and shows on its website and in its docs
// (site/render/setup.ts draws it as HTML and as Markdown). Every block answers the same questions in the same order:
// Where, You need, Do, Scope, It worked if, Next, If it didn't. Text may use `backticks` for code.

/** A requirement under You need: "**what.** Check [checkWhat] with `check`: it shows expect. If not, get" */
export interface Prerequisite {
  /** The requirement, with a pointer to the step that provides it when there is one ("…, or create one in step 1"). */
  what: string;
  /** A command that checks it, and what it shows when it's there. Left out when there's nothing to run. */
  check?: string;
  expect?: string;
  /** What the check is run on, when that needs saying: "an existing project". */
  checkWhat?: string;
  /** A one-line pointer to where to get it, after "If not, ", or a short note when there's no check. Never steps. */
  get?: string;
}

/** One of several ways to do a step, shown side by side: "Claude Code" and "Any other MCP client". */
export interface Choice {
  title: string;
  text: string;
  command: string;
}

/** One part of a step: text, a command, alternatives side by side, or something to ask an AI tool (a quotation). */
export interface Part {
  text?: string;
  command?: string;
  choices?: Choice[];
  prompt?: string;
}

/** One numbered step under Do: its parts, in order. */
export type Step = Part[];

export interface SetupBlock {
  id: string;
  title: string;
  /** A line or two before the headings, when the reader needs it first. */
  intro?: string;
  where: string;
  need: Prerequisite[];
  steps: Step[];
  scope?: string;
  /** What the reader should see, in sentences. Never an action: actions are steps. */
  worked: string[];
  /** What to do next, each a sentence with "Next:". */
  next: string[];
  failed: string[];
}
