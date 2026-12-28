// The demo replay (demo/index.html): the Pool loans session, from docs/demo/session.json (the request, each MCP call
// and its answer, the session's notes), stepped through in Sterling's phases, and the screen as delivered. A page
// module (@mcasey10/foundry/site/types.ts), listed in pages.ts.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { EXAMPLE_PAGE_URL, RELEASES_URL, REPOSITORY_URL, RUNS_PAGE_URL, STORYBOOK_URL, TWO_BUILDS_URL, commitUrl, historyUrl, repositoryFileUrl } from "../../definitions/site";
import { DELIVERED, DELIVERED_FOLDER } from "../../ui/scripts/lib/excerpts";
import { esc, renderPage } from "@mcasey10/foundry/site/shell.mjs";
import { cssRules } from "@mcasey10/foundry/site/render/css";
import { REPLAY_CSS, demoEvent, phases, requestParagraph, withCode, type DemoEvent, type DemoSession } from "@mcasey10/foundry/site/render/replay";
import { STEPS_JS, stepItem } from "@mcasey10/foundry/site/render/stepper";
import { local } from "@mcasey10/foundry/site/render/text";
import type { PageModule, SiteContext } from "@mcasey10/foundry/site/types";
import { AI_CSS } from "./ai-tools";
import { SEE_IT_CSS } from "./start-here";

/** The phases the replay steps through, in order. MCP calls go to the phase for their tool. */
const PHASES = [
  { id: "app", title: "Looking at the app", text: "The empty app, the data file, and the design picture." },
  { id: "lists", title: "What Sterling has", text: "The list of components and the list of guidelines and patterns." },
  { id: "patterns", title: "The patterns", text: "Every pattern: how a screen like this one is put together." },
  { id: "guidelines", title: "The guidelines", text: "Every guideline section: the rules the components follow." },
  { id: "components", title: "The components", text: "Each component it expected to use: what it's for, and its React props." },
  { id: "tokens", title: "The tokens", text: "Color, spacing, size, density, and type." },
  { id: "package", title: "Reading the package", text: "The installed package's types and built code, through shell commands." },
  { id: "writing", title: "Writing the screen", text: "Six files: the data, the table, the summary, the screen, its styles, and the entry point." },
  { id: "checking", title: "Checking it", text: "A build, a check of the numbers against the request, and a scan for raw values." },
] as const;
type PhaseId = (typeof PHASES)[number]["id"];

const mcpPhase = (tool: string): PhaseId =>
  tool.startsWith("list_") ? "lists" : tool === "get_pattern" ? "patterns" : tool === "get_guideline" ? "guidelines" : tool.startsWith("get_token") ? "tokens" : "components";

/** Each event's phase, but a note's (which goes with what follows it): MCP calls by tool; other calls by when they happened. */
function phaseOf(events: DemoEvent[]): (e: DemoEvent) => PhaseId {
  const firstMcp = Math.min(...events.filter((e) => e.kind === "mcp").map((e) => e.at));
  const firstWrite = Math.min(...events.filter((e) => e.tool === "Write").map((e) => e.at));
  const firstCheck = Math.min(...events.filter((e) => e.kind === "tool" && e.at > firstWrite && /build/i.test(e.what ?? "")).map((e) => e.at));
  return (e: DemoEvent): PhaseId =>
    e.kind === "mcp" ? mcpPhase(e.tool ?? "")
    : e.at < firstMcp ? "app"
    : e.at < firstWrite ? "package"
    : e.at < firstCheck ? "writing"
    : "checking";
}

function demoPage(ctx: SiteContext): string {
  const base = "../";
  const VERSION = ctx.version;
  const data = JSON.parse(readFileSync(resolve(ctx.root, "docs/demo/session.json"), "utf8")) as DemoSession;
  const link = (url: string, label: string) => `<a href="${esc(local(url, base))}">${esc(label)}</a>`;
  const byPhase = phases(data.events, PHASES.map((p) => p.id), phaseOf(data.events));
  const mcpCount = data.events.filter((e) => e.kind === "mcp").length;
  const mcpTimes = data.events.filter((e) => e.kind === "mcp").map((e) => e.at);
  const mcpSpan = Math.max(...mcpTimes) - Math.min(...mcpTimes);
  const s = data.session;
  const date = new Date(`${s.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const steps = PHASES.filter((p) => byPhase.get(p.id)!.length).map((p, i) => {
    const events = byPhase.get(p.id)!;
    const calls = events.filter((e) => e.kind === "mcp").length;
    return stepItem({
      id: `step-${i + 1}`,
      title: p.title,
      text: `${esc(p.text)}${calls ? ` ${calls} ${calls === 1 ? "call" : "calls"} to the MCP server: open one to see its answer.` : ""}`,
      body: `<ol class="events">${events.map(demoEvent).join("\n")}</ol>`,
    });
  });
  const mode = (file: string, theme: string) => `<img class="for-${theme}" src="${file}" width="1440" height="915" alt="The Pool loans screen as delivered: the filter panel, the Harbor Point loans view with twelve loans and one exception flagged, the pool summary with its three issues, and the session's own demo settings panel at the bottom.">`;
  const main = `<div class="column">
<h1>The demo: an AI tool builds a screen with Sterling</h1>
<p class="first-build">This is the first build: the session that found the three problems. Five follow-up runs checked
the fixes: ${link(RUNS_PAGE_URL, "Follow-up runs")}. What the two builds are: ${link(TWO_BUILDS_URL, "Two builds")}.</p>
<p class="lead">Claude Code was asked to build the Pool loans screen of a loan pooling tool. Sterling supplied the
components and the guidance; the design and the sample data came from the user; Claude Code drafted the request, and the
user reviewed it; Claude Code did the building. This replays the session: the request, what it looked up, and what it
built.</p>
<ul class="facts">
  <li>${esc(s.tool)}, ${esc(s.model)}, ${esc(s.mode)} mode, ${esc(date)}</li>
  <li>${mcpCount} calls to Sterling's MCP server in ${mcpSpan} seconds</li>
  <li>${Math.round(s.durationSeconds / 60)} minutes from the request to a working screen</li>
</ul>
<p class="try-it"><a class="see-it__link" href="${esc(local(EXAMPLE_PAGE_URL, base))}">Try the live example</a></p>

<section class="panel" aria-labelledby="request-title">
  <h2 id="request-title">The request</h2>
  <blockquote class="request">${data.request.opening.split(/\n\s*\n/).map(requestParagraph).join("")}</blockquote>
  <p>${link(repositoryFileUrl(data.request.full), "The whole request")} goes on to the screen's parts, its rules, and what the
  trader can do. It describes them in product terms, not by Sterling's component names. With it, the session had an
  empty app, the pool's data (a sample of 21 of its 186 loans), and a picture of the design:</p>
  <figure class="shot">
    <div class="shot-frame"><img src="design.png" width="1440" height="900" alt="The design picture, the Pool loans screen as designed: a filter panel on the left, the pool's loans in a grid with one exception flagged, the bulk action bar, and a pool summary on the right listing the three issues that block submission."></div>
    <figcaption>The design picture: a PNG of the design from the Sterling Figma file's example page. <a href="design.png">Open it full size</a>.</figcaption>
  </figure>
</section>

<section class="panel" aria-labelledby="session-title">
  <h2 id="session-title">What it did</h2>
  <p>Step by step, in order. Times are from the request. Quotations are the session's own notes; where one of its words
  is replaced, the replacement is in square brackets. ${esc(data.answersLabel)}: they aren't regenerated from today's
  server.</p>
  <ol class="steps">
${steps.join("\n")}
  </ol>
</section>

<section class="panel" aria-labelledby="result-title">
  <h2 id="result-title">What it built</h2>
  <p>The session never looked at the app it built. Claude in Chrome, which drives the user's own browser on the open web,
  was turned off to keep the session to Sterling's package and MCP server; Chrome itself was installed and could have been
  started headless from the shell, as every follow-up run did, but the session didn't try. Its report began:</p>
  <blockquote class="request"><p>${withCode(data.report)}</p></blockquote>
  <figure class="shot">
    <div class="shot-frame">${mode("delivered-light.png", "light")}${mode("delivered-dark.png", "dark")}</div>
    <figcaption>The screen as delivered, in commit ${link(commitUrl(DELIVERED), DELIVERED)}, rendered from that commit's own
    Storybook. Two things corrected later show here: the Exception column is cut off at the right, and the session's own
    demo settings panel sits at the bottom. <a class="for-light" href="delivered-light.png">Open it full size</a><a class="for-dark" href="delivered-dark.png">Open it full size</a>.</figcaption>
  </figure>
</section>

<section class="panel" aria-labelledby="try-title">
  <h2 id="try-title">Try it</h2>
  <p>${link(`${STORYBOOK_URL}?path=/story/examples-pool-loans--pool-loans`, "Examples › Pool loans in Storybook")} is the
  same screen, working. It's today's version: corrected afterwards in six commits (a to f), made with Claude Code under
  my direction. ${link(historyUrl(DELIVERED_FOLDER), "The screen's history")} has every commit, and
  ${link(repositoryFileUrl("docs/case-study/pool-loans.md"), "the case study")} says what each correction was, and whose.</p>
</section>
</div>`;
  return renderPage({
    title: "The Sterling demo",
    description: "An AI tool builds a screen with Sterling: the request, every call to Sterling's MCP server, and the screen it built.",
    base,
    current: "demo",
    main,
    css: AI_CSS + DEMO_CSS + SEE_IT_CSS,
    script: STEPS_JS,
    version: VERSION,
    repositoryUrl: REPOSITORY_URL,
    releasesUrl: RELEASES_URL,
  });
}

/** The replay's own rules; with the events' (REPLAY_CSS), its CSS. */
const DEMO_PAGE_CSS = `
.facts { display: flex; flex-wrap: wrap; gap: 4px 24px; padding: 0; margin: 0 0 8px; list-style: none; color: var(--color-text-secondary); font-size: 13px; }
.request { margin: 0 0 16px; padding: 12px 16px; border-left: 3px solid var(--color-accent-default); background: var(--color-surface-hover); }
.request p { margin: 0 0 8px; }
.request p:last-child { margin: 0; }
.shot { margin: 16px 0 0; }
.shot-frame { overflow-x: auto; border: 1px solid var(--color-border-default); border-radius: var(--radius-md); }
.shot-frame:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
.shot img { display: block; width: 100%; height: auto; }
.shot figcaption { margin-top: 8px; font-size: 13px; color: var(--color-text-secondary); }
.shot .for-dark { display: none; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .shot .for-light { display: none; }
  :root:not([data-theme="light"]) .shot img.for-dark { display: block; }
  :root:not([data-theme="light"]) .shot a.for-dark { display: inline; }
}
:root[data-theme="dark"] .shot .for-light { display: none; }
:root[data-theme="dark"] .shot img.for-dark { display: block; }
:root[data-theme="dark"] .shot a.for-dark { display: inline; }
`;
const DEMO_CSS = cssRules(DEMO_PAGE_CSS, REPLAY_CSS);

const page: PageModule = {
  id: "demo",
  out: "demo/index.html",
  build: demoPage,
  copies: () => [
    ["docs/images/example-pool-loans.png", "demo/design.png"],
    ...["light", "dark"].map((theme): [string, string] => [`docs/demo/delivered-${theme}.png`, `demo/delivered-${theme}.png`]),
  ],
};
export default page;
