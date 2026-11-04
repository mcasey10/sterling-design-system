// The profile of Quill, the made-up design system Foundry's MCP tests run on. Its descriptions are long enough to
// pass the same rule a real profile's must (more than 80 characters).

import type { McpProfile } from "../../../format/mcp";

const list = (names: string[]) => names.join(", ");

const profile: McpProfile = {
  versionLabel: "Quill MCP server",
  instructions: (index, meta) => [`${index.summary} Export ${meta.exportVersion}.`, ...index.llmsTxt.guidance.map((rule) => `- ${rule}`)],
  tools: ({ categories, collections, modesOf, sections, patterns, iconCount, searchLimit }) => ({
    list_components: {
      title: "List Quill components",
      description: `List every Quill component with a one-line description. Optional category: ${list(categories)}. Use get_component for the full entry.`,
      args: { category: `One of: ${list(categories)}.` },
    },
    get_component: {
      title: "Get a Quill component",
      description: `Get one Quill component by its Figma name, React name or id, in any letter case. All ${iconCount} icon(s) share one entry.`,
      args: { name: "A Figma name, a React name, or an icon." },
    },
    get_tokens: {
      title: "List Quill tokens",
      description: `List Quill's token collections (${list(collections)}), or every token in one, optionally in one mode (${list(modesOf("color"))} for color).`,
      args: { collection: `One of: ${list(collections)}.`, mode: `${list(modesOf("color"))}.` },
    },
    get_token: {
      title: "Get a Quill token",
      description: "Get one Quill token by its Figma name, CSS name or DTCG path, with its value in every mode and what it aliases.",
      args: { name: "A token name in any of its forms." },
    },
    list_guidelines: {
      title: "List Quill guidelines",
      description: `List Quill's ${sections.length} guideline section(s) and ${patterns.length} pattern(s), each with a one-line summary, before reading one.`,
    },
    get_guideline: {
      title: "Get a Quill guideline",
      description: `Get one section of Quill's guidelines with its rules and do / don't pairs. Sections: ${list(sections.map((s) => s.name))}.`,
      args: { section: `One of: ${list(sections.map((s) => s.name))}.` },
    },
    get_pattern: {
      title: "Get a Quill pattern",
      description: `Get one Quill pattern with when to use it and its numbered steps. Patterns: ${list(patterns.map((p) => p.name))}.`,
      args: { name: `One of: ${list(patterns.map((p) => p.name))}.` },
    },
    search: {
      title: "Search Quill",
      description: `Search Quill's components, guidelines, patterns and tokens for a word or phrase; returns up to ${searchLimit} matches with the tool to call.`,
      args: { query: "A word or short phrase." },
    },
  }),
  messages: {
    iconCount: (count) => `Quill has ${count} icon(s).`,
    iconSnippet: (icon) => `<Icon name="${icon}" />`,
    searchEmpty: "Give search a word of two or more letters.",
  },
  categories: { first: "Actions", last: "Icon" },
};

export default profile;
