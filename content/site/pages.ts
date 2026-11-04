// Sterling's website pages from TypeScript, in build order, and the line printed when they're written. Named in
// foundry.config.json `site.pages`; ui/scripts/build-pages.ts writes them (the format: ui/scripts/site/types.ts). The
// token reference is built by scripts/build-token-site.mjs.

import type { PageList } from "../../ui/scripts/site/types";
import aiTools from "./ai-tools";
import demo from "./demo";
import example from "./example";
import install from "./install";
import runs from "./runs";
import start from "./start-here";

const list: PageList = {
  pages: [start, install, aiTools, demo, example, runs],
  done: "Wrote site/index.html (Start here), site/install/ (Install sterling-ui), site/ai-tools/ (Sterling and AI tools), site/demo/ (the demo replay), site/example/ (the live example), and site/runs/ (the follow-up runs).",
};
export default list;
