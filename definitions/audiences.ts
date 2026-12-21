// The audience matrix: who Sterling is for, why each would use it, and where each should go. The website's
// Start here draws it (content/site/start-here.ts), and the README's table is generated from it. Plain data on
// top of the addresses in site.ts.

import type { Audience as AudienceOf, Link, Place as PlaceOf } from "@mcasey10/foundry/format/audiences";
import { AI_FILES_URL, BUILT_URL, DEMO_PAGE_URL, EXAMPLE_PAGE_URL, FIGMA_COMMUNITY_URL, INSTALL_PACKAGE_URL, LLMS_TXT_URL, MCP_SETUP_URL, REPOSITORY_URL, STORYBOOK_URL, TOKENS_URL } from "./site";

/** How a reader gets something: the pill beside each place on Start here. */
export type How = "Browser" | "Duplicate" | "Read by URL" | "Install" | "Download and register once" | "Clone";

/** The hows that need nothing set up first; the rest need some setup, once. */
export const NO_SETUP: readonly How[] = ["Browser", "Duplicate", "Read by URL"];

export type { Link };
/** Somewhere to go, with how Sterling's readers get it (Foundry's format, with How). */
export type Place = PlaceOf<How>;
export type Audience = AudienceOf<How>;

const sterlingUi: Place = {
  links: [{ label: "sterling-ui from the GitHub Release", url: INSTALL_PACKAGE_URL }],
  note: "Components and token CSS",
  how: "Install",
};

/** Who Sterling is for, and where each should go. Start here draws this table. */
export const AUDIENCES: Audience[] = [
  {
    id: "evaluator",
    role: "Evaluator",
    why: "You want to see what Sterling covers and how it's built, without setting anything up.",
    places: [
      { links: [{ label: "Try the live example", url: EXAMPLE_PAGE_URL }], note: "A working screen built from Sterling's components", how: "Browser" },
      {
        links: [
          { label: "Token reference", url: TOKENS_URL },
          { label: "Storybook", url: STORYBOOK_URL },
        ],
        note: "Tokens, components, guidance",
        how: "Browser",
      },
      { links: [{ label: "Figma Community preview", url: FIGMA_COMMUNITY_URL }], note: "The Figma library", how: "Browser" },
      { links: [{ label: "How Sterling is built", url: BUILT_URL }], note: "The build that makes Sterling, and a screen built with it", how: "Browser" },
    ],
  },
  {
    id: "designer",
    role: "Product designer",
    why: "You design screens in Figma. Start from components, variables and guidance that match the code, so what you hand off is what gets built.",
    places: [
      {
        links: [{ label: "Figma library on Figma Community", url: FIGMA_COMMUNITY_URL }],
        note: "Variables, components, guideline and pattern pages",
        how: "Duplicate",
      },
    ],
  },
  {
    id: "developer",
    role: "Developer",
    why: "You build screens in React. Use the same components and tokens as the designs, with props named after the Figma properties.",
    places: [sterlingUi, { links: [{ label: "Storybook Docs", url: STORYBOOK_URL }], note: "Guidance for each component", how: "Browser" }],
  },
  {
    id: "ai-developer",
    role: "AI-assisted developer",
    why: "You build with an AI coding tool. Give it Sterling's components, tokens and rules, so the code it writes follows the system instead of inventing its own.",
    places: [
      { links: [{ label: "Watch it build", url: DEMO_PAGE_URL }], note: "An AI tool building a screen with Sterling", how: "Browser" },
      sterlingUi,
      {
        links: [{ label: "MCP server from the GitHub Release", url: MCP_SETUP_URL }],
        note: "Guidance and token lookup for your AI tool",
        how: "Download and register once",
      },
      {
        links: [
          { label: "llms.txt", url: LLMS_TXT_URL },
          { label: "the AI files", url: `${AI_FILES_URL}index.json` },
        ],
        note: "The same information, for tools that read web pages",
        how: "Read by URL",
        or: true,
      },
    ],
  },
  {
    id: "maintainer",
    role: "Design system owner",
    why: "You change Sterling itself. Edit the definitions, the Figma drawing code or the components, and checks fail if any drifts from the definitions.",
    places: [
      { links: [{ label: "How Sterling is built", url: BUILT_URL }], note: "What each build makes, what runs it, and what is checked", how: "Browser" },
      { links: [{ label: "GitHub repository", url: REPOSITORY_URL }], note: "Every source file, the checks and the changelog", how: "Clone" },
    ],
  },
];

/** What each "how" means, in a line: Start here prints these under the table as its key, in this order. */
export const HOW: Record<How, string> = {
  Browser: "Open it in a web browser.",
  Duplicate: "Open the Community page and choose Open in Figma. You need a Figma account.",
  "Read by URL": "Give your AI tool the address.",
  Install: "Install the package into a React project: see Install sterling-ui.",
  "Download and register once": "Download one file and register it with your AI tool: see Set up the MCP server.",
  Clone: "Clone the repository: see its CONTRIBUTING file.",
};
