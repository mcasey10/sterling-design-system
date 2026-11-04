// The website's page format: what a page module gets, what it is, and what a page list exports. A design system's
// pages (foundry.config.json `site.pages`) are modules of this shape; the runner (build-pages.ts) writes them, and
// check-excerpts.ts runs the excerpt checks of the pages that have them.

import type { FoundryConfig } from "../../../foundry/config/types";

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

/** What site.pages exports (as its default). */
export interface PageList {
  /** In build order. */
  pages: PageModule[];
  /** The line the runner prints at the end, verbatim. */
  done: string;
}
