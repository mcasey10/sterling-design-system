// Sterling's words for the machine-readable export (ai/), and the definitions it is built from. The export's code
// (Foundry's) reads this module, named in foundry.config.json `ai.content`, and writes no sentence of its own:
// every description, note and instruction in ai/ and llms.txt is here.

import type { AiContent } from "@mcasey10/foundry/format/ai";
import { COMPONENTS } from "../definitions/components";
import { CONTRACT } from "../definitions/contract";
import { ICON_DOC, docFor, storybookDocsId, storybookDocsUrl } from "../definitions/docRegistry";
import { GUIDELINES, PATTERNS, sentence } from "../definitions/guidelines";
import { ICONS } from "../definitions/icons";
import {
  AI_FILES_URL, AI_PAGE_URL, FIGMA_COMMUNITY_URL, INSTALL_PACKAGE_URL, LLMS_TXT_URL, MCP_SERVER_DOWNLOAD_URL, MCP_SETUP_URL, RAW_URL,
  RELEASES_URL, REPOSITORY_URL, STORYBOOK_URL, TOKENS_URL, WEBSITE_URL, packageUrl,
} from "../definitions/site";

/** A file on the repository's main branch as plain text, which is what a tool reading llms.txt wants. */
const rawUrl = (file: string) => `${RAW_URL}${file}`;
const FICTIONAL = "All sample data in Sterling is fictional. Keep it that way in anything generated from these files.";

const content: AiContent = {
  sources: {
    components: COMPONENTS,
    contract: CONTRACT,
    docFor,
    iconDoc: ICON_DOC,
    icons: ICONS,
    guidelines: GUIDELINES,
    patterns: PATTERNS,
    sentence,
    storybookDocsUrl,
    storybookDocsId,
  },

  // Where the export is published: the ai/ folder of the site, beside Storybook.
  urls: { export: AI_FILES_URL, figmaFile: FIGMA_COMMUNITY_URL, raw: RAW_URL },

  guidelinesDescription:
    "Sterling's design rules and patterns. Sections are the rules components and screens follow; patterns are complete " +
    "compositions with numbered steps. Components point here from components.json (related).",

  componentsDescription:
    "Every published Sterling component. `figma` lists the properties as the Figma library names them; `react` lists the " +
    "coded component's props, each with the Figma property it stands for. Figma names are sentence case and map one to " +
    "one to camelCase props (Show icon ↔ showIcon). Code has no `state` prop: hover, pressed, and focus are CSS, and the " +
    "rest are props (see each component's `states`). `related` points into guidelines.json.",

  // The 20 icons share one entry: one Figma component each (Icon/<name>), one React component for all.
  icon: { component: "Icon", source: "ui/src/components/Icon.tsx", note: "Which icon: the part of the Figma name after Icon/." },

  dtcg: {
    description: ({ defaultModes, extensionKey }) =>
      "Sterling's design tokens in the Design Tokens (DTCG) format, version 2025.10. Group paths follow the token names " +
      "(surface/background is color.surface.background). The format has no modes, so each Color and Density token's $value " +
      `is its default mode (${defaultModes.color}, ${defaultModes.density}) and every mode is listed under $extensions["${extensionKey}"].modes, ` +
      "with the value it resolves to. The same block gives the name in Figma and the CSS custom property or class.",
    groups: {
      primitives: () => "The raw color ramps. Hidden in Figma: components use the semantic Color tokens, never these.",
      color: ({ defaultMode }) => `Semantic colors. $value is the ${defaultMode} mode; every mode is in $extensions.`,
      density: ({ defaultMode }) => `Sizes that follow the Density mode. $value is the ${defaultMode} mode; every mode is in $extensions. Every value is an alias of a Size or Spacing step.`,
      typography: () => "Text styles. Each is a class in tokens.css, named in $extensions.",
    },
    css: "tokens.css sets the default modes on :root, the other color mode under prefers-color-scheme and [data-theme], and each other density under a class (.stl-density-compact).",
  },

  contains: (counts) => ({
    "components.json": `${counts.components} components and the ${counts.icons} icons: what each is for, when to use it, its Figma properties, its React props, and its links.`,
    "tokens.dtcg.json": "Every token in the Design Tokens (DTCG) format: colors in Light and Dark, spacing, sizes, the three densities, and the text styles, each with its CSS name.",
    "guidelines.json": `${counts.sections} guideline sections (the rules) and ${counts.patterns} patterns (complete compositions with numbered steps).`,
  }),

  index: ({ version, files, tools, packageName: PACKAGE }) => ({
    description:
      "A design system for data-dense applications: design tokens, a Figma library, the same components in React, and files " +
      "and an MCP server for AI tools, all from one set of definitions.",
    summary:
      "Sterling is a design system for data-dense applications: design tokens, a Figma library, the same components in React " +
      "(the sterling-ui package), and files and an MCP server for AI tools, all from one set of definitions.",
    links: {
      website: WEBSITE_URL,
      export: AI_FILES_URL,
      llmsTxt: LLMS_TXT_URL,
      repository: REPOSITORY_URL,
      releases: RELEASES_URL,
      storybook: STORYBOOK_URL,
      tokenReference: TOKENS_URL,
      aiTools: AI_PAGE_URL,
      figmaCommunity: FIGMA_COMMUNITY_URL,
    },
    // How an application gets and uses the React components.
    package: {
      install: `npm install ${packageUrl(version)}`,
      note: "Not on a package registry: npm installs it from the GitHub Release. It needs React 19 or newer.",
      setup: INSTALL_PACKAGE_URL,
      styles: [`import "${PACKAGE}/styles.css";`, `import "${PACKAGE}/fonts.css";`],
      stylesNote: "Import styles.css once: it holds the tokens (--stl-… custom properties), the text style classes (.stl-text-…), and every component's CSS. fonts.css loads Inter.",
      components: `import { Button, DataGrid, type Column, type GridRow } from "${PACKAGE}";`,
      types: "Every component has a props type named after it (ButtonProps). The declarations are in the package's dist/types folder.",
      colorMode: 'Follows the operating system. To set it, put data-theme="light" or data-theme="dark" on the root element.',
      density: "Default unless a parent has the class stl-density-compact or stl-density-comfortable.",
    },
    // The MCP server: the same information, as tools an MCP client calls.
    mcpServer: {
      download: MCP_SERVER_DOWNLOAD_URL,
      setup: MCP_SETUP_URL,
      note:
        "One file, sterling-mcp.js, on the GitHub Release. It needs Node.js 20 or later, runs on your machine, and makes no " +
        "network requests. Register it with any MCP client: command node, argument the file's full path.",
    },
    howToUse: [
      "If the Sterling MCP server is connected, call its tools: they answer from these same files.",
      "Choose components from components.json: match the task to `description`, `useWhen`, and `dontUseWhen`. Use only components and icons that are listed; Sterling has no others.",
      "Follow a component's `related` entries into guidelines.json (by `id`) for the rules and patterns that apply to it.",
      "Build screens from the patterns in guidelines.json. Each pattern says when to use it and explains its parts step by step.",
      "In code, import the React component from the package (`react.import`) and use the props under `react`. Prop values are the strings listed; there is no `state` prop (see `states`).",
      "Style only with tokens from tokens.dtcg.json, through the CSS custom property or class named in each token's $extensions. Never write a raw color, size, or font value.",
      "Use the semantic color tokens (color.*), never the primitives, and never rely on color alone for meaning: pair it with an icon, a sign, or a label.",
      FICTIONAL,
    ],
    // The content of llms.txt at the site root (Foundry's llms.mjs renders it). A section has a title and
    // any of `text` (paragraphs) and `links`; add a section here and it appears in llms.txt.
    llmsTxt: {
      intro: "When generating designs or code with Sterling:",
      guidance: [
        "Use only the components and icons listed in components.json. Sterling has no others.",
        "Style only with tokens, through the CSS custom property or class named for each token. Never write a raw color, size, or font value.",
        "Use the semantic color tokens, never the primitives, and never rely on color alone for meaning: pair it with an icon, a sign, or a label.",
        FICTIONAL,
      ],
      sections: [
        {
          title: "Machine-readable export",
          links: [
            { title: "index.json", url: `${AI_FILES_URL}index.json`, note: "What the export contains, its version, and how to use the files. Start here." },
            ...files.map((f) => ({ title: f.file, url: f.url, note: f.contains })),
          ],
        },
        {
          title: "MCP server",
          text: [
            "Sterling has a small read-only MCP server with the same information as these files. An MCP client calls it as a " +
              "tool; it doesn't read this file. It is one file, `sterling-mcp.js`, on the GitHub Release, and it needs Node.js 20 " +
              "or later. It runs on your machine and makes no network requests.",
            "Download it, then register it with any MCP client: command `node`, argument the file's full path. In Claude Code: " +
              '`claude mcp add --scope user sterling -- node "/full/path/to/sterling-mcp.js"`.',
            `Tools: ${tools.join(", ")}.`,
          ],
          links: [
            { title: "Download", url: MCP_SERVER_DOWNLOAD_URL, note: "The server, latest version." },
            { title: "Setup", url: MCP_SETUP_URL, note: "Every step, with how to check each one." },
            { title: "Tools", url: rawUrl("mcp/README.md"), note: "What each tool takes and returns." },
          ],
        },
        {
          title: "Documentation",
          links: [
            { title: "README", url: rawUrl("README.md"), note: "What Sterling is, what it includes, and where to start." },
            { title: "Architecture", url: rawUrl("ARCHITECTURE.md"), note: "How the tokens, definitions, Figma plugin, and coded components fit together, and where Figma and code differ." },
            { title: "Reference", url: rawUrl("docs/reference.md"), note: "Every variable collection, component, property, and tool option." },
          ],
        },
        {
          title: "Optional",
          links: [
            { title: "Storybook", url: STORYBOOK_URL, note: "The React components running in the browser, with a Docs page for each. An interactive site, not plain text." },
            { title: "Website", url: WEBSITE_URL, note: "Start here: every way into Sterling, for each kind of reader." },
            { title: "Token reference", url: TOKENS_URL, note: "Every token with its value in both color modes, and the contrast of every text and background pair." },
            { title: "Sterling and AI tools", url: AI_PAGE_URL, note: "How the MCP server and these files are built and used, followed for one component." },
            { title: "Figma Community", url: FIGMA_COMMUNITY_URL, note: "Open or duplicate the library." },
            { title: "Changelog", url: rawUrl("CHANGELOG.md"), note: "What changed in each release." },
          ],
        },
      ],
    },
  }),
};

export default content;
