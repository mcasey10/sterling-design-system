// Sterling's excerpts for the website's AI page: one component, Chip/Status, followed from Sterling's sources to code
// an AI tool wrote. Every excerpt is read from the real file when the site builds, with the selectors in
// ui/scripts/site/excerpts.ts (the engine): this file holds only Sterling's choices: the component, token and pattern
// followed, what each step shows, the commit the screen was delivered in, and how the MCP exchange is shortened.
// The code excerpts (step 7) are read from the commit the screen was delivered in, and must be identical in the
// current files: the page says the lines are as delivered. That needs the repository's history (a CI checkout
// with fetch-depth: 0).
//
// `npm run check:excerpts` runs every selector without building the site.

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderLlmsTxt } from "../../../foundry/ai/llms.mjs";
import { asDelivered, codeSymbol, fail, findOne, readText, runExcerpts, shortJson, someLines, stringify, tsEntry, type Excerpt, type Shape } from "../site/excerpts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const read = (path: string) => readText(root, path);
const json = (path: string) => JSON.parse(read(path));

/** The commit the Pool loans screen was delivered in, by the AI session that built it. */
export const DELIVERED = "2872cf0";
export const DELIVERED_FOLDER = "ui/src/examples/pool-loans";

// ------------------------------------------------------------------ the seven steps

const COMPONENT = "Chip/Status";
const TOKEN = "status/warning-subtle";
const PATTERN = "status-chips";

export function sourceExcerpts(): Excerpt[] {
  const what = (file: string) => `${file} (${COMPONENT})`;
  return [
    {
      source: "definitions/components.ts",
      label: "Its variants and component properties",
      language: "ts",
      text: tsEntry(read("definitions/components.ts"), COMPONENT, what("definitions/components.ts")),
    },
    {
      source: "definitions/docRegistry.ts",
      label: "What it's for, and when to use it",
      language: "ts",
      text: tsEntry(read("definitions/docRegistry.ts"), COMPONENT, what("definitions/docRegistry.ts")),
    },
    {
      source: "tokens/tokens.json",
      label: `One of its tokens, ${TOKEN}: description and values`,
      language: "json",
      text: someLines(read("tokens/tokens.json"), [new RegExp(`^\\s*"${TOKEN}": "`), new RegExp(`^\\s*"${TOKEN}":\\s+\\{`)], `tokens/tokens.json (${TOKEN})`),
    },
  ];
}

export function componentsJsonExcerpt(): Excerpt {
  const entry = findOne(json("ai/components.json").components as { name: string }[], (c) => c.name === COMPONENT, `ai/components.json (${COMPONENT})`);
  return {
    source: "ai/components.json",
    label: "Its entry",
    language: "json",
    text: shortJson(
      entry,
      {
        name: true,
        description: true,
        useWhen: true,
        dontUseWhen: true,
        related: true,
        figma: { name: true, variantProperties: true },
        react: { component: true, import: true, props: true },
      },
      `ai/components.json (${COMPONENT})`
    ),
  };
}

export function tokenExcerpt(): Excerpt {
  const [group, name] = TOKEN.split("/");
  const token = json("ai/tokens.dtcg.json").color?.[group]?.[name] ?? fail(`ai/tokens.dtcg.json: no color.${group}.${name}`);
  const mode = { $value: true, resolved: { hex: true } } as const;
  return {
    source: "ai/tokens.dtcg.json",
    label: TOKEN,
    language: "json",
    text: shortJson(
      { [name]: token },
      {
        [name]: {
          $type: true,
          $value: true,
          $description: true,
          $extensions: { "io.github.mcasey10.sterling": { cssVar: true, modes: { Light: mode, Dark: mode } } },
        },
      },
      `ai/tokens.dtcg.json (${TOKEN})`
    ),
  };
}

export function patternExcerpt(): Excerpt {
  const pattern = findOne(json("ai/guidelines.json").patterns as { id: string }[], (p) => p.id === PATTERN, `ai/guidelines.json (${PATTERN})`);
  return {
    source: "ai/guidelines.json",
    label: "The Status chips pattern",
    language: "json",
    text: shortJson(pattern, { name: true, summary: true, useWhen: true, steps: { $first: 1 } }, `ai/guidelines.json (${PATTERN})`),
  };
}

export function llmsExcerpt(): Excerpt {
  const text = renderLlmsTxt(json("ai/index.json")).replace(/\r\n/g, "\n");
  return {
    source: "llms.txt",
    label: "Where it points a tool",
    language: "text",
    text: someLines(
      text,
      [/^# Sterling$/, /^> /, /^## Machine-readable export$/, /^- \[components\.json\]/, /^- \[guidelines\.json\]/, /^## MCP server$/, /^Sterling has a small read-only MCP server/, /^Tools: /],
      "llms.txt"
    ),
  };
}

export interface Exchange {
  server: { name: string; version: string };
  tools: string[];
  getComponent: { name: string; description: string };
  calls: { request: { name: string; arguments: Record<string, string> }; result: unknown }[];
}

/** The MCP exchange (from mcp/scripts/exchange.mjs), shortened for the page. */
export function exchangeExcerpts(exchange: Exchange): { description: string; calls: { request: string; result: string }[] } {
  const call = (tool: string) => findOne(exchange.calls, (c) => c.request.name === tool, `the MCP exchange (${tool})`);
  const shapes: Record<string, Shape> = {
    get_component: { name: true, description: true, useWhen: true, related: true, react: { component: true, import: true } },
    get_pattern: { name: true, summary: true, steps: { $first: 1 } },
  };
  return {
    description: exchange.getComponent.description ?? fail("the MCP exchange: get_component has no description"),
    calls: Object.entries(shapes).map(([tool, shape]) => {
      const { request, result } = call(tool);
      return { request: stringify({ name: request.name, arguments: request.arguments }, ""), result: shortJson(result, shape, `the MCP exchange (${tool})`) };
    }),
  };
}

export function codeExcerpts(): Excerpt[] {
  return [
    asDelivered(root, DELIVERED, `${DELIVERED_FOLDER}/src/LoanTable.tsx`, "Each loan status, and its chip tone", (text) => codeSymbol(text, "export const TONES", "LoanTable.tsx (TONES)")),
    asDelivered(root, DELIVERED, `${DELIVERED_FOLDER}/src/App.tsx`, "The pool's status, in the page header", (text) =>
      someLines(text, [/^\s*<StatusChip\b/], "App.tsx (<StatusChip)")
    ),
  ];
}

/** Runs every selector; the messages of any that fail. */
export function excerptProblems(exchange?: Exchange): string[] {
  const steps: (() => unknown)[] = [sourceExcerpts, componentsJsonExcerpt, tokenExcerpt, patternExcerpt, llmsExcerpt, codeExcerpts];
  if (exchange) steps.push(() => exchangeExcerpts(exchange));
  return runExcerpts(steps);
}
