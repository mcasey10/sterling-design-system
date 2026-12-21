// Sterling's website pages from TypeScript, in build order, the line printed when they're written, and the footer's
// words, which every page shows (the token reference's too). Named in
// foundry.config.json `site.pages`; Foundry's site:pages writes them (the format: @mcasey10/foundry/site/types.ts). The token
// reference's words are in tokens.ts (site.tokenSite).

import type { PageList } from "@mcasey10/foundry/site/types";
import aiTools from "./ai-tools";
import demo from "./demo";
import example from "./example";
import built from "./how-its-built";
import install from "./install";
import runs from "./runs";
import start from "./start-here";

const list: PageList = {
  pages: [start, install, built, aiTools, demo, example, runs],
  done: "Wrote site/index.html (Start here), site/install/ (Install sterling-ui), site/how-its-built/ (How Sterling is built), site/ai-tools/ (Sterling and AI tools), site/demo/ (the demo replay), site/example/ (the live example), and site/runs/ (the follow-up runs).",
  footer: {
    repository: "Source on GitHub",
    notes: ["Code under MIT; documentation and design under CC BY 4.0.", "All example data is fictional."],
  },
};
export default list;
