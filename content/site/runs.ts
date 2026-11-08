// Five follow-up runs (runs/index.html): the demo's build repeated five times after the fixes, with the pictures in
// docs/demo/runs/images/ (text in ui/scripts/lib/repeat-runs.ts). A page module (@mcasey10/foundry/site/types.ts), listed in
// pages.ts.

import { RELEASES_URL, REPOSITORY_URL } from "../../definitions/site";
import { RUNS_IMAGES, VISUALS, VISUAL_CSS, runsMain } from "../../ui/scripts/lib/repeat-runs";
import { esc, renderPage } from "@mcasey10/foundry/site/shell.mjs";
import { local } from "@mcasey10/foundry/site/render/text";
import type { PageModule, SiteContext } from "@mcasey10/foundry/site/types";

function runsPage(ctx: SiteContext): string {
  const base = "../";
  const VERSION = ctx.version;
  return renderPage({
    title: "Five follow-up runs · Sterling",
    description: "The demo's build repeated five times from scratch, after the fixes: what held, what varied, and why.",
    base,
    current: "runs",
    main: runsMain((url, label) => `<a href="${esc(local(url, base))}">${esc(label)}</a>`),
    css: VISUAL_CSS + RUNS_CSS,
    version: VERSION,
    repositoryUrl: REPOSITORY_URL,
    releasesUrl: RELEASES_URL,
  });
}

const RUNS_CSS = `
.panel ul { margin: 0 0 16px; padding-left: 20px; max-width: 72ch; }
.panel li { margin: 4px 0; }
`;

const page: PageModule = {
  id: "runs",
  out: "runs/index.html",
  build: runsPage,
  copies: () =>
    Object.values(VISUALS)
      .filter((v) => v !== VISUALS.twoBuilds)
      .map((v): [string, string] => [`${RUNS_IMAGES}/${v.file}`, `runs/${v.file}`]),
};
export default page;
