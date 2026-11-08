// The live example (example/index.html): Examples › Pool loans from the built Storybook, without Storybook's wrapper,
// under a slim bar (check:site fails if the story is gone from storybook/index.json), with Open Graph tags for link
// previews. A page module (@mcasey10/foundry/site/types.ts), listed in pages.ts.

import { DEMO_PAGE_URL, EXAMPLE_PAGE_URL, RUNS_PAGE_URL, TWO_BUILDS_URL } from "../../definitions/site";
import { esc, renderFramePage } from "@mcasey10/foundry/site/shell.mjs";
import { FRAME_THEME_JS } from "@mcasey10/foundry/site/render/frame";
import { local } from "@mcasey10/foundry/site/render/text";
import type { PageModule, SiteContext } from "@mcasey10/foundry/site/types";

/** Examples › Pool loans in Storybook. check:site fails if the built Storybook has no story with this id. */
export const EXAMPLE_STORY_ID = "examples-pool-loans--pool-loans";
/** The picture link previews show: the designed screen (1440 × 900). */
const EXAMPLE_IMAGE = "preview.png";

function examplePage(ctx: SiteContext): string {
  const base = "../";
  const VERSION = ctx.version;
  const src = `${base}storybook/iframe.html?id=${EXAMPLE_STORY_ID}&viewMode=story`;
  return renderFramePage({
    title: "Pool loans example · Sterling",
    description: "Pool loans: a working screen built from Sterling's components. All data is fictional.",
    base,
    bar: "<strong>Pool loans:</strong> a working screen built from Sterling's components. All data is fictional.",
    note: `The Pool loans screen after review. Its mockup came from Sterling's own Figma example: <a href="${esc(local(TWO_BUILDS_URL, base))}">Two builds</a>.`,
    links: `<a href="${esc(local(DEMO_PAGE_URL, base))}">Watch it build</a><a href="${esc(local(RUNS_PAGE_URL, base))}">Follow-up runs</a><a href="${esc(base)}">Back to Sterling</a>`,
    frame: { src, title: "Pool loans example" },
    script: FRAME_THEME_JS(src, ctx.modes),
    version: VERSION,
    og: {
      url: EXAMPLE_PAGE_URL,
      image: `${EXAMPLE_PAGE_URL}${EXAMPLE_IMAGE}`,
      imageWidth: 1440,
      imageHeight: 900,
      imageAlt: "The Pool loans screen: a filter panel, a grid of loans with one exception flagged, and a pool summary listing the issues that block submission.",
    },
  });
}

const page: PageModule = {
  id: "example",
  out: "example/index.html",
  build: examplePage,
  copies: () => [["docs/images/example-pool-loans.png", `example/${EXAMPLE_IMAGE}`]],
};
export default page;
