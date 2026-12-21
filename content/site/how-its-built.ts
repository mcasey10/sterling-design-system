// How Sterling is built (how-its-built/index.html): an article page (@mcasey10/foundry/format/article.ts) with three
// diagrams, in this order: 1, the concept, the two builds side by side: the build that makes Sterling, and a screen built
// with it (the Two builds picture, docs/demo/runs/images/V0-two-builds.png); 2, Build 1 in detail; and 3, Build 2 in
// detail, whose last box, the product
// screen, is a link to the live example. Build 1 and Build 2 are Foundry's drawings (site/build-diagrams.ts), from
// foundry.config.json (site.buildDiagrams), with every name they show checked against the repository: see
// sterlingBuildDiagrams below for the one way Sterling's differ from what Foundry reads by itself. The method itself is
// Foundry's, on Foundry's site. Start here keeps a one-sentence section with the id two-builds that links here, since
// the published deck links /#two-builds. A page module (@mcasey10/foundry/site/types.ts), listed in pages.ts.

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  AI_PAGE_URL, COPPER_SITE_URL, DEMO_PAGE_URL, EXAMPLE_PAGE_URL, FOUNDRY_SITE_URL, INSTALL_PACKAGE_URL, RELEASES_URL, REPOSITORY_URL,
  RUNS_PAGE_URL,
} from "../../definitions/site";
import type { ArticlePage } from "@mcasey10/foundry/format/article";
import { renderPage } from "@mcasey10/foundry/site/shell.mjs";
import { articleCss, articleHtml } from "@mcasey10/foundry/site/render/article";
import { drawnNameProblems, readBuildDiagramFacts, readWorkflow } from "@mcasey10/foundry/site/build-diagrams";
import { CHECKED_IN_CI, FOUNDRY_COMMAND, buildOneFigure, buildTwoFigure, type CheckedInCi } from "@mcasey10/foundry/site/render/build-diagrams";
import type { PageModule, SiteContext } from "@mcasey10/foundry/site/types";
import { RUNS_IMAGES, VISUALS } from "../../ui/scripts/lib/repeat-runs";
import { buildTwoLinked } from "./figures";

/** A line that runs one of Foundry's commands itself (not with options such as --data-only), as a package.json script may. */
const runsFoundry = (line: string, command: string) =>
  new RegExp(`^(?:npx\\s+)?foundry\\s+${command.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\\s+(?!--)\\S.*)?$`).test(line.trim());

/**
 * Every command a CI step's line comes to, following the npm scripts of the folder it runs in: "npm run package" in
 * ui/ is ui/package.json's "foundry package"; "npm test" in mcp/ is "npm run build && foundry mcp:test", and its
 * "npm run build" is "foundry mcp:build". One level of "npm run" inside a script is followed.
 */
function stepCommands(root: string, folder: string, line: string): string[] {
  const file = resolve(root, folder, "package.json");
  const scripts: Record<string, string> = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")).scripts ?? {}) : {};
  const script = (l: string) => /^npm (?:run (\S+)|(test))$/.exec(l.trim());
  const expand = (l: string, depth: number): string[] => {
    const m = script(l);
    const body = m ? scripts[m[1] ?? m[2]] : undefined;
    if (!m || body === undefined || depth > 1) return [l.trim()];
    return [l.trim(), ...body.split("&&").flatMap((part) => expand(part, depth + 1))];
  };
  return expand(line, 0);
}

/**
 * Build 1 and Build 2 in detail, drawn by Foundry from foundry.config.json, with one difference. Foundry draws a build
 * that is one of its own commands as run from the repository's root, and checks the line against the root's
 * package.json; Sterling runs several in ui/ and mcp/ (their package.json's scripts), and its `commands` name them as
 * typed there ("npm run build" in mcp/), which the root's package.json doesn't have. So the drawings name each of
 * Foundry's own builds by the command itself, "foundry <command>", as Foundry does for a design system that gives no
 * line (every one of Sterling's scripts for it runs exactly that command), and every name the drawings show is checked
 * as Foundry checks it. For the same reason Foundry, reading CI's steps, would find only the builds CI runs at the root;
 * so a build is counted as run in CI, and a check as made there, also when a step in its folder runs a script that runs
 * the command (CI's "npm run package" in ui/, its "npm test" in mcp/). Each such finding is returned in `found`.
 */
export function sterlingBuildDiagrams(ctx: SiteContext) {
  const own = new Set(Object.values(FOUNDRY_COMMAND));
  const commands = Object.fromEntries(Object.entries(ctx.config.commands ?? {}).filter(([k]) => !own.has(k)));
  const { facts, names } = readBuildDiagramFacts({ root: ctx.root, config: { ...ctx.config, commands } });
  const problems = drawnNameProblems(names);
  if (problems.length) throw new Error(`build diagrams: a name the drawings show isn't there: ${problems.join("; ")}`);
  const found: string[] = [];
  const ci = ctx.config.site?.buildDiagrams?.ci;
  if (ci && facts.ci) {
    const workflow = readWorkflow(readFileSync(resolve(ctx.root, ci), "utf8"));
    const steps = workflow.runs.map((r) => ({ ...r, commands: stepCommands(ctx.root, r.folder, r.line) }));
    for (const b of facts.builds) {
      const command = FOUNDRY_COMMAND[b.id];
      if (b.inCi || !command) continue;
      const step = steps.find((s) => s.commands.some((c) => runsFoundry(c, command)));
      if (step) {
        b.inCi = true;
        found.push(`${b.id}: CI's "${step.line}"${step.folder ? ` in ${step.folder}/` : ""} runs foundry ${command} (${step.commands.join(" → ")})`);
      }
    }
    for (const c of Object.keys(CHECKED_IN_CI) as CheckedInCi[]) {
      if (facts.ci.checks.includes(c)) continue;
      const step = steps.find((s) => s.commands.some((l) => l.split(/\s+/).includes(CHECKED_IN_CI[c])));
      if (step) {
        facts.ci.checks.push(c);
        found.push(`check ${c}: CI's "${step.line}"${step.folder ? ` in ${step.folder}/` : ""} runs ${CHECKED_IN_CI[c]} (${step.commands.join(" → ")})`);
      }
    }
    // In the order Foundry lists them, so the band's words read as Foundry writes them.
    const order = Object.keys(CHECKED_IN_CI) as CheckedInCi[];
    facts.ci.checks.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }
  return { buildOne: buildOneFigure(facts), buildTwo: buildTwoFigure(facts), facts, names, found };
}

function article(ctx: SiteContext): ArticlePage {
  const drawn = sterlingBuildDiagrams(ctx);
  // When CI runs, in the CI band's own words (Foundry's, from .github/workflows/ci.yml), for the page's text.
  const when = drawn.facts.ci?.when;
  if (!when) throw new Error("how-its-built: no CI band (site.buildDiagrams.ci), so the page can't say when CI runs");
  return {
    title: "How Sterling is built",
    lead:
      "Sterling's Figma library and its React components work from one set of definitions, and checks fail if either " +
      "drifts from them. This page shows Sterling's part: the build that makes Sterling, and a screen built with it. The " +
      "method itself, and how a team keeps a design system with it, is on Foundry's site.",
    contents: "On this page",
    collapseContents: true,
    sections: [
      {
        id: "two-builds",
        heading: "Two builds",
        blocks: [
          {
            kind: "paragraph",
            text:
              "Sterling involves two different builds, and knowing which is which makes the demo and the example easier " +
              "to read. Build 1 makes Sterling: the Figma library, the sterling-ui package, and the files for AI tools " +
              "with the sterling MCP server each follow Sterling's specifications and are checked against them. Build 2 " +
              "builds a screen with Sterling: an AI coding tool, or a developer, takes what the user brings, a design " +
              "mockup, a request and sample data, and builds the screen, and a review of it reports gaps to Sterling's " +
              "backlog, which feeds the next version of the specifications. The two figures after this one show each " +
              "build in detail.",
          },
          {
            kind: "figure",
            image: { src: `how-its-built/${VISUALS.twoBuilds.file}`, width: VISUALS.twoBuilds.width, height: VISUALS.twoBuilds.height },
            caption:
              "One build makes Sterling. In the other, a screen is built with it, and what the review finds goes back into " +
              "Sterling. In a team, the people building with Sterling refine the AI's draft and report gaps; the design system's " +
              "owners decide what goes into the next version.",
            alt: VISUALS.twoBuilds.alt,
          },
          {
            kind: "paragraph",
            text:
              "Where the two meet in the demo: its mockup is a picture of Sterling's own Figma example, the Pool loans " +
              "screen, which the plugin draws in the Figma library file. That makes the demo a best case: the screen " +
              "Sterling's components were designed around. A screen Sterling wasn't designed for is the next test.",
          },
        ],
      },
      {
        id: "build-1",
        heading: "Build 1: Sterling itself",
        blocks: [
          {
            kind: "paragraph",
            text:
              "Build 1 starts from Sterling's specifications: the token file and the definitions, plain data with no " +
              "Figma or React code in them. Design writes the Figma drawing code, one file for each component. " +
              "Sterling's own build script bundles the plugin, with esbuild, and a person runs its Build library command " +
              "in Figma, where Foundry's machinery inside the run builds the Figma library: its variables, text styles, " +
              "components and documentation pages. Engineering writes the React components and their stories, and " +
              "checks hold them to the same definitions: each component types its variant props from them, and its " +
              "stories, controls and Docs text come from them. Storybook's own builder builds Storybook, on Foundry's " +
              "Storybook setup. Foundry's commands build the rest: the files for AI tools, the sterling MCP server, the " +
              `sterling-ui package, the token CSS and this website. CI runs the builds again ${when}, apart from the run ` +
              "in Figma, and checks the files for AI tools rather than rebuilding them. People review the Figma library " +
              "and Storybook, and compare them, before anything is merged; then the change is merged and released. " +
              "Sterling itself was designed and built with Claude Code, under my direction.",
          },
          drawn.buildOne,
          {
            kind: "list",
            items: [
              "`check:parity` fails if a React component doesn't follow its definition and contract.",
              "The plugin's library checks fail if a built Figma component doesn't match its definition.",
              "`npm run contrast` checks every text and background pair in Light and Dark, and `check:a11y` runs axe on every story in both.",
              "`check:ai` fails if the files for AI tools no longer match the sources.",
            ],
          },
          {
            kind: "note",
            label: "By hand",
            text:
              "Figma plugins don't run in CI, so a person builds the library by running the plugin in Figma, and its " +
              `library checks run there. The other checks above run in CI ${when}.`,
          },
        ],
      },
      {
        id: "build-2",
        heading: "Build 2: a screen built with Sterling",
        blocks: [
          {
            kind: "paragraph",
            text:
              "Build 2 uses what Sterling releases, with what the product's people bring: the request, the design and " +
              "the sample data. An AI tool, or a developer, builds the screen with them. The review sorts what it finds: " +
              "fixes are rework on the screen, and gaps go to the product's backlog or to Sterling's. The product owner " +
              "accepts the screen.",
          },
          {
            kind: "paragraph",
            text:
              "Pool loans, Sterling's sample product, was built this way. Sterling supplied the components and the " +
              "guidance. The request, the design and the sample data came from the user, and Claude Code did the " +
              "building. Review of that first build found three problems in Sterling, which were fixed, and five " +
              "follow-up runs checked the fixes.",
          },
          buildTwoLinked(drawn.buildTwo, EXAMPLE_PAGE_URL, "The product screen: Pool loans, the live example"),
          {
            kind: "links",
            links: [
              { label: "Watch it build", url: DEMO_PAGE_URL, note: "The session that built the Pool loans screen, step by step." },
              { label: "The live example", url: EXAMPLE_PAGE_URL, note: "The Pool loans screen, working, from Sterling's Storybook." },
              { label: "Five follow-up runs", url: RUNS_PAGE_URL, note: "The same build, repeated five times after the fixes." },
              { label: "Sterling and AI tools", url: AI_PAGE_URL, note: "Set up the sterling MCP server, and see the files AI tools read." },
              { label: "Install sterling-ui", url: INSTALL_PACKAGE_URL, note: "The package in a React project." },
            ],
          },
        ],
      },
      {
        id: "method",
        heading: "The method",
        blocks: [
          {
            kind: "paragraph",
            text:
              "How Foundry turns a token file and a set of definitions into a library, components and checks, how a team " +
              "keeps a design system with it, and why, are on Foundry's site.",
          },
          {
            kind: "links",
            links: [
              { label: "Foundry's site", url: FOUNDRY_SITE_URL, note: "The method Sterling and Copper are built with." },
              { label: "Copper's site", url: COPPER_SITE_URL, note: "The other design system built with Foundry, in Angular." },
              { label: "Sterling's repository", url: REPOSITORY_URL, note: "Every file this page names." },
            ],
          },
        ],
      },
    ],
  };
}

function howItsBuiltPage(ctx: SiteContext): string {
  const base = "../";
  const page = article(ctx);
  return renderPage({
    title: "How Sterling is built",
    description: "How Sterling is built: the build that makes Sterling from one set of definitions, and a screen built with it.",
    base,
    current: "built",
    main: articleHtml(page, { base }),
    css: articleCss(page),
    version: ctx.version,
    repositoryUrl: REPOSITORY_URL,
    releasesUrl: RELEASES_URL,
  });
}

const page: PageModule = {
  id: "built",
  out: "how-its-built/index.html",
  build: howItsBuiltPage,
  copies: () => [[`${RUNS_IMAGES}/${VISUALS.twoBuilds.file}`, `how-its-built/${VISUALS.twoBuilds.file}`]],
};
export default page;
