// The website's formats: what a page module gets, what it is, and what a page list exports; and the words of the token
// reference. A design system's pages (foundry.config.json `site.pages`) are modules of this shape; the runner
// (pages.ts, `foundry site:pages`) writes them, and check-excerpts.ts runs the excerpt checks of the pages that have
// them. The token reference (tokens/site.mjs) takes its words from `site.tokenSite`.

import type { FoundryConfig } from "../config/types";

/** What every page module gets. */
export interface SiteContext {
  /** The design system's root (the folder of foundry.config.json). */
  root: string;
  config: FoundryConfig;
  /** The design system's version (designSystem.versionFrom). */
  version: string;
  /** The addresses module (addresses.module), as imported. */
  addresses: Record<string, unknown>;
  /** The color modes the site offers (site.colorCollection), in order. */
  modes: string[];
}

export interface PageModule {
  /** A nav item id from site.nav ("start", "install", …): the shell marks it as current. */
  id: string;
  /** Where it's written under the site folder: "index.html", "install/index.html". */
  out: string;
  /** The whole document, built with the shell's renderPage or renderFramePage. */
  build(ctx: SiteContext): string | Promise<string>;
  /** Files copied beside it, [from the root, to under the site folder], after every page is written. */
  copies?(ctx: SiteContext): [string, string][];
  /**
   * For a page that shows excerpts read from files: what the check covers (printed before " — N problem(s).") and
   * its problems. check:excerpts runs it without building the site.
   */
  excerpts?: { what: string; problems(ctx: SiteContext): string[] | Promise<string[]> };
}

/** What site.tokenSite exports (as its default): the token reference's words. */
export interface TokenSiteCopy {
  title: string;
  description: string;
  heading: string;
  /** The lead paragraph (HTML), given the color modes' names and the version, escaped. */
  lead(values: { light: string; dark: string; version: string }): string;
  /** The sections, in order (three to a line in the page's own menu). */
  sections: ("color" | "primitives" | "scales" | "density" | "type" | "contrast")[];
  /** The type specimens: text, tabular figures, and a monospace style. */
  samples: { text: string; numeric: string; mono: string };
}

/** What site.pages exports (as its default). */
export interface PageList {
  /** In build order. */
  pages: PageModule[];
  /** The line the runner prints at the end, verbatim. */
  done: string;
}
