// Sterling's profile for its MCP server: every sentence a client reads that is Sterling's own: the instructions it
// gets on connecting, each tool's title, description and argument descriptions, the --version label, and the reply
// texts that name Sterling's things. The server's code (Foundry's) reads it, named in foundry.config.json
// `mcp.profile`, and the build bundles it into the released file.

import type { McpProfile } from "@mcasey10/foundry/format/mcp";

const list = (names: string[]) => names.join(", ");

const profile: McpProfile = {
  versionLabel: "Sterling MCP server",

  instructions: (INDEX, META) => [
    `${INDEX.summary} This server answers from Sterling ${META.exportVersion} (released ${META.released}).`,
    "Start with list_components and list_guidelines, or search. When generating designs or code with Sterling:",
    ...INDEX.llmsTxt.guidance.map((rule) => `- ${rule}`),
    `In code, the React components come from the ${INDEX.package.name} package: ${INDEX.package.components} ${INDEX.package.stylesNote}`,
    `Color mode: ${INDEX.package.colorMode} Density: ${INDEX.package.density}`,
  ],

  tools: ({ categories: CATEGORIES, collections: COLLECTIONS, modesOf, sections: SECTIONS, patterns: PATTERNS, iconCount, searchLimit: SEARCH_LIMIT }) => {
    const example = <T extends { name: string }>(items: T[]) => list(items.map((item) => item.name));
    const patternNames = PATTERNS.map((p) => p.name).join("; ");
    return {
      list_components: {
        title: "List Sterling components",
        description:
          "List Sterling's components with a one-line description of each. Call this first to see what exists before designing or coding " +
          "a screen: Sterling has no components beyond these. Optional `category` narrows the list to one folder: " +
          `${list(CATEGORIES.slice(0, -1))}, or ${CATEGORIES[CATEGORIES.length - 1]}. Returns each component's Figma name, React component ` +
          "name, and description, and, with no category, how to install the React package and import its components and styles. Use " +
          "get_component for the full entry.",
        args: { category: `One of: ${list(CATEGORIES)}. Leave out for every component.` },
      },
      get_component: {
        title: "Get a Sterling component",
        description:
          "Get everything about one Sterling component: what it is for, when to use it and when not to, its Figma variant and component " +
          "properties, its React props (each with the Figma property it stands for), how each state is expressed in code, and links to " +
          'Storybook and Figma. `name` accepts the Figma name ("Grid/Data grid"), the React name ("DataGrid"), or an icon ("Icon/search"), ' +
          `in any letter case. All ${iconCount} icons share one entry. An unknown name returns an error listing the closest matches.`,
        args: { name: 'A Figma name ("Grid/Data grid"), a React component name ("DataGrid"), or an icon ("Icon/search").' },
      },
      get_tokens: {
        title: "List Sterling design tokens",
        description:
          `List Sterling's design tokens. With no arguments, returns the collections (${list(COLLECTIONS)}), how many tokens each has, ` +
          "and their modes. With `collection`, returns every token in it: name, CSS custom property or class, value, and description. " +
          `Optional \`mode\` gives values for one mode: ${modesOf("color").join(" or ")} for color; ${list(modesOf("density").slice(0, -1))}, or ` +
          `${modesOf("density").slice(-1)[0]} for density. Use semantic color tokens, not primitives, in designs and code.`,
        args: {
          collection: `One of: ${list(COLLECTIONS)}. Leave out for an overview of the collections.`,
          mode: `${list(modesOf("color"))} (color) or ${list(modesOf("density"))} (density). Leave out for every mode.`,
        },
      },
      get_token: {
        title: "Get a Sterling design token",
        description:
          "Get one Sterling design token: its type, description, CSS custom property or class, the token it aliases, and its value in every " +
          'mode with the value it resolves to. `name` accepts the Figma name ("surface/background"), the CSS name ' +
          '("--stl-color-surface-background"), the DTCG path ("color.surface.background"), or a text style ("Body"). An unknown name ' +
          "returns an error listing the closest matches.",
        args: { name: 'A token name in any of its forms: "surface/background", "--stl-color-surface-background", "color.surface.background", or "Body".' },
      },
      list_guidelines: {
        title: "List Sterling guidelines and patterns",
        description:
          `List Sterling's ${SECTIONS.length} guideline sections (the rules) and ${PATTERNS.length} patterns (complete compositions), each with a ` +
          "one-line summary. Call this to see which rules and patterns exist before reading one with get_guideline or get_pattern.",
      },
      get_guideline: {
        title: "Get a Sterling guideline section",
        description:
          `Get one section of Sterling's design guidelines: its rules, and its do / don't pairs. Sections: ${example(SECTIONS)}. Call this ` +
          "before making a decision the section covers, for example Accessibility for focus and contrast, or Data display for numbers, " +
          "column widths, and sorting.",
        args: { section: `One of: ${example(SECTIONS)}.` },
      },
      get_pattern: {
        title: "Get a Sterling pattern",
        description:
          "Get one Sterling pattern: a complete composition, with when to use it, when not to, and its numbered steps. Patterns: " +
          `${patternNames}. Call this before building a screen or a flow the pattern covers.`,
        args: { name: `One of: ${patternNames}.` },
      },
      search: {
        title: "Search Sterling",
        description:
          'Search Sterling\'s components, guidelines, patterns, and tokens for a word or phrase, for example "sort", "disabled", or ' +
          '"empty state". Use this when you don\'t know which component, guideline section, pattern, or token covers a question. Returns ' +
          `the best matches (up to ${SEARCH_LIMIT}) with their type, name, a short excerpt, and the tool to call for the full entry.`,
        args: { query: 'A word or short phrase, for example "sort" or "empty state".' },
      },
    };
  },

  messages: {
    iconCount: (count) => `Sterling has ${count} icons; get_component("Icon") lists them.`,
    iconSnippet: (icon) => `<Icon name="${icon}" />`,
    searchEmpty: "Give search a word or phrase of two or more letters, for example \"sort\" or \"empty state\".",
  },

  // The component folders, alphabetically after Controls, with Icon last.
  categories: { first: "Controls", last: "Icon" },
};

export default profile;
