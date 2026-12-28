// Start here (the website's front page, index.html): what Sterling is, the two ways to see it work, who it's for and
// where each should go (the audience matrix in definitions/audiences.ts), setup, and a one-sentence "Two builds"
// section that links to How Sterling is built, where the two builds are (how-its-built.ts): it keeps the id two-builds,
// since the published deck links /#two-builds. A page module (@mcasey10/foundry/site/types.ts), listed in pages.ts.

import { AUDIENCES, HOW, NO_SETUP } from "../../definitions/audiences";
import { COMPONENTS } from "../../definitions/components";
import { ICONS } from "../../definitions/icons";
import { DEMO_PAGE_URL, EXAMPLE_PAGE_URL, INSTALL_PACKAGE_URL, MCP_SETUP_URL, RELEASES_URL, REPOSITORY_URL, TWO_BUILDS_URL, WEBSITE_URL } from "../../definitions/site";
import { esc, renderPage } from "@mcasey10/foundry/site/shell.mjs";
import { AUDIENCE_CSS, audienceKey, audienceTable, type Matrix } from "@mcasey10/foundry/site/render/audiences";
import { cssRules } from "@mcasey10/foundry/site/render/css";
import { local } from "@mcasey10/foundry/site/render/text";
import type { PageModule, SiteContext } from "@mcasey10/foundry/site/types";

/** Who Sterling is for: the matrix Start here draws, as the README's table does (content/docs-sync.ts). */
export const MATRIX: Matrix = { audiences: AUDIENCES, how: HOW, noSetup: NO_SETUP };

function startHere(ctx: SiteContext): string {
  const base = "";
  const VERSION = ctx.version;
  const main = `<div class="column">
<h1>Sterling</h1>
<p class="lead">Sterling is a design system: design tokens, components and usage guidance that keep product screens
consistent. Designers use it in Figma, developers use it in React, and AI tools can look it up while they write code. All
three work from one set of definitions, and automated checks fail if they drift apart. It has ${Object.keys(COMPONENTS).length} components and ${Object.keys(ICONS).length} icons.</p>
<ul class="see-it">
  <li><a class="see-it__link" href="${esc(local(EXAMPLE_PAGE_URL, base))}">Try the live example</a> <span class="note">A working screen built from Sterling's components</span></li>
  <li><a class="see-it__link" href="${esc(local(DEMO_PAGE_URL, base))}">Watch it build</a> <span class="note">An AI tool building that screen with Sterling</span></li>
</ul>

<section class="panel" aria-labelledby="start-title">
  <h2 id="start-title">Start with your role</h2>
  <p>Find the row that matches what you want to do with Sterling, then follow its links.</p>
  ${audienceTable(MATRIX, base)}
  ${audienceKey(MATRIX)}
</section>

<section class="panel" aria-labelledby="set-up-title">
  <h2 id="set-up-title">Set up</h2>
  <ul class="setups">
    <li><a href="${esc(local(INSTALL_PACKAGE_URL, base))}">Install sterling-ui</a>: add the components to a React project</li>
    <li><a href="${esc(local(MCP_SETUP_URL, base))}">Set up the MCP server</a>: connect Sterling to your AI tool</li>
  </ul>
</section>

<section class="panel" id="two-builds" aria-labelledby="two-builds-title">
  <h2 id="two-builds-title">Two builds</h2>
  <p>One build makes Sterling, and the other builds a screen with it: <a href="${esc(local(TWO_BUILDS_URL, base))}">How Sterling is built</a> shows both.</p>
</section>
</div>`;
  return renderPage({
    title: "Sterling Design System",
    description: "Sterling, a design system for data-dense applications: where to start, for each kind of reader.",
    base,
    current: "start",
    main,
    css: START_CSS + SEE_IT_CSS,
    script: FORWARD_JS,
    version: VERSION,
    repositoryUrl: REPOSITORY_URL,
    releasesUrl: RELEASES_URL,
    og: HOME_PREVIEW,
  });
}

/** The link-preview picture's file in the repository, and where the site copies it: beside Start here. */
const PREVIEW_FILE = "docs/images/preview.png";
const PREVIEW_PATH = "preview.png";

/**
 * Start here's link-preview picture, as link previews need it (absolute addresses), and what it shows. 1200 × 630,
 * composed like Sterling's Figma cover and dark as the cover is: the cover's words on the left; on the right, the cover's
 * montage, drawn from Sterling's components rendered in Dark in the built Storybook (Summary metric and Data grid's
 * "With bulk actions" story).
 */
const HOME_PREVIEW = {
  url: WEBSITE_URL,
  image: `${WEBSITE_URL}${PREVIEW_PATH}`,
  imageWidth: 1200,
  imageHeight: 630,
  imageAlt:
    "Sterling, a design system for data-dense applications: tokens, components and guidelines. Beside the name, " +
    "Sterling's components in Dark: three summary metrics, a bulk action bar with two rows selected, and a data grid " +
    "whose rows carry status chips. The data is fictional.",
};

/** Start here's own rules, between the table's (AUDIENCE_CSS). Text fills the column (site.fillColumn). */
const SETUPS_CSS = `
.setups { margin: 0; padding-left: 20px; display: grid; gap: 4px; }
`;
const START_CSS = cssRules(AUDIENCE_CSS.hidden, AUDIENCE_CSS.table, SETUPS_CSS, AUDIENCE_CSS.narrow);

/** "Try the live example" and "Watch it build" (the demo replay uses them too). */
export const SEE_IT_CSS = `
.see-it { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-wrap: wrap; gap: 12px 24px; }
.see-it li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
.see-it__link { display: inline-block; font-weight: 600; padding: 6px 14px; border: 1px solid var(--color-accent-default); border-radius: var(--radius-sm); text-decoration: none; }
.see-it__link:hover { background: var(--color-surface-hover); }
.try-it { margin: 0 0 8px; }
`;

// The token reference used to be the home page. Its section links (/#color and the rest) still arrive here,
// so send them on to the same section of /tokens/.
const FORWARD_JS = `
(() => {
  const sections = ["color", "primitives", "scales", "density", "type", "contrast"];
  const forward = () => {
    const target = location.hash.slice(1);
    if (sections.includes(target)) location.replace("tokens/#" + target);
  };
  forward();
  addEventListener("hashchange", forward);
})();
`;

const page: PageModule = {
  id: "start",
  out: "index.html",
  build: startHere,
  // The second is the Two builds picture this page showed until 1.3.0. No page shows it now: it keeps its old address.
  copies: () => [
    [PREVIEW_FILE, PREVIEW_PATH],
    ["docs/demo/runs/images/V0-two-builds.png", "V0-two-builds.png"],
  ],
};
export default page;
