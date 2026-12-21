// Sterling and AI tools (ai-tools/index.html): one component, Chip/Status, followed from Sterling's sources to code an
// AI tool wrote, in seven steps, with excerpts read from the real files (ui/scripts/lib/excerpts.ts) and a real
// exchange with the built MCP server (EXCHANGE, made by Foundry's mcp/exchange.mjs); the overview diagram
// (docs/diagrams/ai-layer.svg, and .dark.svg); and the MCP setup block. Its excerpts are what check:excerpts checks. A
// page module (@mcasey10/foundry/site/types.ts), listed in pages.ts.

import { mcpServer } from "../../definitions/setup";
import { AI_FILES_URL, DEMO_PAGE_URL, LLMS_TXT_URL, RELEASES_URL, REPOSITORY_URL, RUNS_PAGE_URL, commitUrl, historyUrl } from "../../definitions/site";
import {
  DELIVERED, DELIVERED_FOLDER, codeExcerpts, componentsJsonExcerpt, excerptProblems, exchangeExcerpts, llmsExcerpt, patternExcerpt,
  sourceExcerpts, tokenExcerpt,
} from "../../ui/scripts/lib/excerpts";
import { mcpExchange, type Exchange, type ExchangeRequest } from "@mcasey10/foundry/site/exchange";
import type { Excerpt } from "@mcasey10/foundry/site/excerpts";
import { esc, renderPage } from "@mcasey10/foundry/site/shell.mjs";
import { cssRules } from "@mcasey10/foundry/site/render/css";
import { DIAGRAM_CSS, diagramFiles } from "@mcasey10/foundry/site/render/diagram";
import { EXCERPT_CSS, code, excerpt as renderExcerpt } from "@mcasey10/foundry/site/render/excerpt";
import { PROMPT_CSS, SETUP_CSS, setupHtml } from "@mcasey10/foundry/site/render/setup";
import { STEPPER_CSS, STEPS_CSS, STEPS_JS, stepItem, type Step } from "@mcasey10/foundry/site/render/stepper";
import { local } from "@mcasey10/foundry/site/render/text";
import type { PageModule, SiteContext } from "@mcasey10/foundry/site/types";

/** What step 6 shows: the description of get_component as a client reads it, then two calls, in order. */
const EXCHANGE: ExchangeRequest = {
  client: { name: "sterling-website", version: "0.0.0" },
  describe: ["get_component"],
  calls: [
    { name: "get_component", arguments: { name: "Chip/Status" } },
    { name: "get_pattern", arguments: { name: "Status chips" } },
  ],
};

/** The exchange with the built MCP server, made now: nothing on the page is written by hand. */
function exchange(failed: string): Exchange {
  try {
    return mcpExchange(EXCHANGE);
  } catch {
    console.error(failed);
    process.exit(1);
  }
}

/** The overview diagram, one SVG per color mode (npm run diagrams); the page shows the one for its theme. */
const diagramModes = (ctx: SiteContext) => diagramFiles("ai-layer", ctx.modes);
const DIAGRAM_ALT =
  "From Sterling's sources, npm run export:ai writes the AI files and npm run package builds the sterling-ui package. The AI " +
  "files reach your AI tool two ways: read by URL from the website (llms.txt and /ai/), or through calls to the MCP server. " +
  "Your AI tool writes your code, which imports sterling-ui.";

/** An excerpt, captioned with the file it comes from (and the commit, for code read from one). */
const excerpt = (e: Excerpt) => renderExcerpt(e, commitUrl);

function aiToolsPage(ctx: SiteContext): string {
  const base = "../";
  const link = (url: string, label: string) => `<a href="${esc(local(url, base))}">${esc(label)}</a>`;
  const VERSION = ctx.version;
  const DIAGRAM_MODES = diagramModes(ctx);
  const mcp = exchangeExcerpts(exchange("The AI page needs the MCP server built: run `npm run build` in mcp/ (or `npm run site` at the root)."));
  const steps: Step[] = [
    {
      id: "step-1",
      title: "Where it starts",
      text:
        "Three files in the repository describe Chip/Status: its Figma variants and properties, its documentation, and its tokens. " +
        "The Figma library's component and the React component follow them, and checks fail if either drifts; " +
        "<code>npm run export:ai</code> writes the AI files in the next steps from them.",
      body: sourceExcerpts().map(excerpt).join(""),
    },
    {
      id: "step-2",
      title: "The AI file for components",
      text:
        "Its entry in <code>components.json</code>: what it's for, when to use it and when not to, its Figma properties, and the " +
        "React props that stand for them.",
      body: excerpt(componentsJsonExcerpt()),
    },
    {
      id: "step-3",
      title: "The token it uses",
      text:
        "The warning tone's background, <code>status/warning-subtle</code>, in <code>tokens.dtcg.json</code>: the Design Tokens " +
        "(DTCG) format, with its value in Light and Dark and the CSS name to use.",
      body: excerpt(tokenExcerpt()),
    },
    {
      id: "step-4",
      title: "The pattern that applies",
      text: "Status chips, in <code>guidelines.json</code>: when to use them, and numbered steps.",
      body: excerpt(patternExcerpt()),
    },
    {
      id: "step-5",
      title: "llms.txt",
      text:
        "The plain-text entry point for tools that read by URL. It describes Sterling and links to the AI files. An MCP client " +
        "doesn't read it.",
      body: excerpt(llmsExcerpt()),
    },
    {
      id: "step-6",
      title: "Through the MCP server",
      text:
        "An MCP client reads each tool's description, then calls the tool. This exchange was made with the built server when " +
        "this page was built: what a client reads about <code>get_component</code>, then two calls and their results, shortened.",
      body:
        `<figure class="excerpt"><figcaption>What the client reads: the description of <code>get_component</code></figcaption>${code(mcp.description)}</figure>` +
        mcp.calls
          .map(
            (c) =>
              `<figure class="excerpt"><figcaption>The call</figcaption>${code(c.request)}</figure>` +
              `<figure class="excerpt"><figcaption>The result</figcaption>${code(c.result)}</figure>`
          )
          .join(""),
    },
    {
      id: "step-7",
      title: "The code an AI tool wrote",
      text:
        `An AI session built the Pool loans screen from a request, a design picture and sample data, with the ` +
        `sterling-ui package and the MCP server as its only sources for Sterling. The lines shown are as ` +
        `delivered, in commit ${link(commitUrl(DELIVERED), DELIVERED)}: each loan status with its chip tone, and the pool's ` +
        `status in the page header. The code around them was later changed to use DataGrid (${link(historyUrl(DELIVERED_FOLDER), "the screen's history")}).`,
      body: codeExcerpts().map(excerpt).join(""),
    },
  ];
  const main = `<div class="column">
<h1>Sterling and AI tools</h1>
<p class="lead">An AI tool builds better screens with Sterling when it can look things up: which components exist, what
each is for, which token to use, and the rules that apply. Sterling publishes the same information for AI tools in two
ways.</p>
<ul class="routes">
  <li><strong>An MCP server.</strong> One file you download and register with your AI tool, once. The tool calls it while it
  works. <a href="#set-up">Set it up</a>.</li>
  <li><strong>Files read by URL.</strong> ${link(LLMS_TXT_URL, "llms.txt")} describes Sterling and links to
  ${link(`${AI_FILES_URL}index.json`, "the AI files")} (components, tokens, guidelines). Any tool that can fetch a web page
  can read them.</li>
</ul>
<p>These are two separate routes to the same files. An MCP client doesn't read llms.txt, and a tool reading llms.txt doesn't
use the MCP server. Use whichever your tool supports.</p>
<p>To see it work first: ${link(DEMO_PAGE_URL, "the demo")} replays an AI session building a whole screen with Sterling, every
call to the MCP server included.</p>
<figure class="diagram">
  <div class="diagram-frame" tabindex="0" role="region" aria-label="Diagram: how the AI layer is built and used">
  ${DIAGRAM_MODES.map((d) => `<img class="for-${d.theme}" src="${d.file}" width="1325" height="320" alt="${DIAGRAM_ALT}">`).join("")}
  </div>
  <figcaption>How the AI layer is built and used. ${DIAGRAM_MODES.map((d) => `<a class="for-${d.theme}" href="${d.file}">Open it full size</a>`).join("")}.</figcaption>
</figure>

<section class="panel" aria-labelledby="walkthrough-title">
  <h2 id="walkthrough-title">One component, start to finish: Chip/Status</h2>
  <p>Chip/Status shows a record's status. Here it is, from Sterling's sources to code an AI tool wrote, in seven steps. Every
  excerpt is read from the real files when this page is built.</p>
  <ol class="steps">
${steps.map(stepItem).join("\n")}
  </ol>
</section>
${setupHtml(mcpServer(VERSION), 2, base)}

<section class="panel" id="see-what-it-builds" aria-labelledby="see-what-it-builds-title">
  <h2 id="see-what-it-builds-title">Let your AI tool see what it builds</h2>
  <p>Once the MCP server is set up, let your AI tool look at the app it builds. In the
  ${link(RUNS_PAGE_URL, "five follow-up runs")}, every session opened a browser to check its own screen. If your tool can run a
  browser or take screenshots, allow it.</p>
</section>
</div>`;
  return renderPage({
    title: "Sterling and AI tools",
    description: "How Sterling works with AI tools: an MCP server and files read by URL, one component followed from source to code, and setup.",
    base,
    current: "ai-tools",
    main,
    css: SETUP_CSS + AI_CSS,
    script: STEPS_JS,
    version: VERSION,
    repositoryUrl: REPOSITORY_URL,
    releasesUrl: RELEASES_URL,
  });
}

/** The AI page's own rules; with the diagram's, the steps', the excerpts' and the prompt's, in order, its CSS. */
const AI_PAGE_CSS = `
.routes { padding-left: 20px; display: grid; gap: 8px; margin: 0 0 16px; }
`;
/** The AI page's CSS (the demo replay uses it too). */
export const AI_CSS = cssRules(AI_PAGE_CSS, DIAGRAM_CSS, STEPS_CSS, EXCERPT_CSS, PROMPT_CSS, STEPPER_CSS);

const page: PageModule = {
  id: "ai-tools",
  out: "ai-tools/index.html",
  build: aiToolsPage,
  copies: (ctx) => diagramModes(ctx).map(({ file }): [string, string] => [`docs/diagrams/${file}`, `ai-tools/${file}`]),
  excerpts: {
    what: `The AI page's excerpts (each selector matches once, the code is as delivered in ${DELIVERED}, the MCP exchange runs)`,
    problems: () => excerptProblems(exchange("The MCP exchange failed: build the server first (npm run build in mcp/).")),
  },
};
export default page;
