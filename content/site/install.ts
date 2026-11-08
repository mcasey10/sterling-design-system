// Install sterling-ui (install/index.html): the setup block in definitions/setup.ts, as the whole page. A page module
// (@mcasey10/foundry/site/types.ts), listed in pages.ts.

import { installPackage } from "../../definitions/setup";
import { RELEASES_URL, REPOSITORY_URL } from "../../definitions/site";
import { esc, renderPage } from "@mcasey10/foundry/site/shell.mjs";
import { SETUP_CSS, setupHtml } from "@mcasey10/foundry/site/render/setup";
import type { PageModule, SiteContext } from "@mcasey10/foundry/site/types";

function installPage(ctx: SiteContext): string {
  const base = "../";
  const VERSION = ctx.version;
  const block = installPackage(VERSION);
  const main = `
<h1 id="${block.id}-title">${esc(block.title)}</h1>
<p class="lead">The Sterling components in your React project, version ${esc(VERSION)}, from the GitHub Release.</p>
${setupHtml(block, 1, base)}`;
  return renderPage({
    title: "Install sterling-ui",
    description: "How to install sterling-ui, Sterling's React components, into a React project.",
    base,
    current: "install",
    main,
    css: SETUP_CSS,
    version: VERSION,
    repositoryUrl: REPOSITORY_URL,
    releasesUrl: RELEASES_URL,
  });
}

const page: PageModule = { id: "install", out: "install/index.html", build: installPage };
export default page;
