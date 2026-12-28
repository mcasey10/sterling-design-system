// Sterling's generated documentation: for each file, what docs:sync writes into it, in order (the format and the
// engine: @mcasey10/foundry/docs/types.ts, @mcasey10/foundry/docs/sync.ts). Named in foundry.config.json `docs.sync`.
//   README.md                 the Start here table, from AUDIENCES in definitions/audiences.ts (the website's matrix),
//                             the component and icon counts ("24 components and 20 icons"), and the contrast pair
//                             count ("124 pairs, each in Light and Dark")
//   mcp/README.md             the setup block, from definitions/setup.ts (the website's #set-up), and the icon count
//   docs/reference.md         the icon count ("Sterling's `Icon/*` set has 20 icons")
//   docs/figma-community.md   the version; the counts of contrast pairs, guideline sections, patterns, components, and
//                             icons; and the website, install, MCP setup, demo page, and repository addresses
//                             (definitions/site.ts)

import { AUDIENCES, HOW, NO_SETUP } from "../definitions/audiences";
import { mcpServer } from "../definitions/setup";
import { DEMO_PAGE_URL, INSTALL_PACKAGE_URL, MCP_SETUP_URL, REPOSITORY_URL, WEBSITE_URL } from "../definitions/site";
import { audienceMarkdown, type Matrix } from "@mcasey10/foundry/site/render/audiences";
import { setupMarkdown } from "@mcasey10/foundry/site/render/setup";
import type { DocsFile } from "@mcasey10/foundry/docs/types";

const MATRIX: Matrix = { audiences: AUDIENCES, how: HOW, noSetup: NO_SETUP };

const files: DocsFile[] = [
  {
    file: "README.md",
    rules: [
      {
        kind: "block",
        name: "start-here",
        render: () =>
          `${audienceMarkdown(MATRIX)}\n\n` +
          `**Set up:** [Install sterling-ui](${INSTALL_PACKAGE_URL}) to add the components to a React project · ` +
            `[Set up the MCP server](${MCP_SETUP_URL}) to connect Sterling to your AI tool.`,
      },
      { kind: "every", pattern: /\b\d+ components and \d+ icons\b/g, wording: ({ counts }) => `${counts.components} components and ${counts.icons} icons`, least: 2 },
      { kind: "every", pattern: /\b\d+ pairs, each in Light and Dark/g, wording: ({ counts }) => `${counts.contrastPairs} pairs, each in Light and Dark`, least: 1 },
    ],
  },
  {
    file: "mcp/README.md",
    rules: [
      { kind: "block", name: "setup", render: ({ version }) => setupMarkdown(mcpServer(version), 3) },
      { kind: "every", pattern: /The \d+ icons share one entry/g, wording: ({ counts }) => `The ${counts.icons} icons share one entry`, least: 1 },
    ],
  },
  {
    file: "docs/reference.md",
    rules: [{ kind: "every", pattern: /`Icon\/\*` set has \d+ icons/g, wording: ({ counts }) => `\`Icon/*\` set has ${counts.icons} icons`, least: 1 }],
  },
  {
    file: "docs/figma-community.md",
    rules: [
      { kind: "line", pattern: /^Sterling Design System \d+\.\d+\.\d+$/, wording: ({ version }) => `Sterling Design System ${version}` },
      { kind: "every", pattern: /Contrast for \d+ text and background pairs/g, wording: ({ counts }) => `Contrast for ${counts.contrastPairs} text and background pairs`, least: 1 },
      { kind: "every", pattern: /\d+ guideline sections and \d+ patterns/g, wording: ({ counts }) => `${counts.guidelineSections} guideline sections and ${counts.patterns} patterns`, least: 1 },
      { kind: "every", pattern: /What's inside: \d+ components and \d+ icons\b/g, wording: ({ counts }) => `What's inside: ${counts.components} components and ${counts.icons} icons`, least: 1 },
      { kind: "every", pattern: /build a screen with it: \S+/g, wording: () => `build a screen with it: ${DEMO_PAGE_URL}`, least: 1 },
      { kind: "every", pattern: /into a React project: \S+/g, wording: () => `into a React project: ${INSTALL_PACKAGE_URL}`, least: 1 },
      { kind: "every", pattern: /to your AI coding tool: \S+/g, wording: () => `to your AI coding tool: ${MCP_SETUP_URL}`, least: 1 },
      { kind: "every", pattern: /for each kind of reader, starts here: \S+/g, wording: () => `for each kind of reader, starts here: ${WEBSITE_URL}`, least: 1 },
      { kind: "every", pattern: /Sterling's own values are reset on the next rebuild\. See \S+/g, wording: () => `Sterling's own values are reset on the next rebuild. See ${REPOSITORY_URL}`, least: 1 },
    ],
  },
];

export default files;
