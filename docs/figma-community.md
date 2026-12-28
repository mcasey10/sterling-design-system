# Figma Community page

The text for Sterling's page on Figma Community. At each release, after the version bump, run
`npm run docs:sync`: it sets the version, the counts (contrast pairs, guideline sections, patterns, components,
icons), and the three addresses below, and `npm run check:docs-sync` fails while any is out of date. Then paste
everything under **Description** into the page's description, and set the category and the tags. The banned-terms check covers
this file.

## Description

Sterling Design System 1.3.0

A design system you can check, not just browse. Design tokens, this Figma library, and the same components in React, from one set of definitions: a plugin builds this file, the React components follow the same definitions, and a check fails if a component's variants or properties ever differ between Figma and code.

What sets Sterling apart

- One source, no drift. A plugin builds the variables, components and documentation pages in this file; they aren't drawn by hand. The React components (sterling-ui) use the same tokens and are checked against the same definitions.
- Checked on every build. Contrast for 124 text and background pairs, each in Light and Dark; automated accessibility tests on every component's stories, in Light and Dark; token-only CSS; design–code parity.
- Readable by AI tools. An MCP server and machine-readable files describe every component, token and guideline. Watch Claude Code build a screen with it: https://mcasey10.github.io/sterling-design-system/demo/
- Guidance included. 7 guideline sections and 9 patterns, with when to use each component and when not to.

What's inside: 24 components and 20 icons for data-dense screens, including a data grid built as a data table (read, sort, select, and act; no inline editing or column resizing).

Ways to use it

- In Figma: duplicate this file and use the components, variables and text styles directly, or publish them as your team's library. One manual step, to turn on tabular figures: edit the Numeric text style, open Type details (…) → Details → Numbers, and set Style to Monospace uppercase/lining.
- In code: install the sterling-ui package into a React project: https://mcasey10.github.io/sterling-design-system/install/
- With AI tools: connect Sterling's MCP server to your AI coding tool: https://mcasey10.github.io/sterling-design-system/ai-tools/#set-up

Every way in, for each kind of reader, starts here: https://mcasey10.github.io/sterling-design-system/

Changing Sterling itself is the design system owner's job: a plugin builds this file from the GitHub repository, so edits to Sterling's own values are reset on the next rebuild. See https://github.com/mcasey10/sterling-design-system

Built with Foundry, a framework for creating and maintaining design systems: https://mcasey10.github.io/foundry/

All example data is fictional.

## Category

UI kits

## Tags

Custom tags (Figma allows five): accessibility, data grid, design system, design tokens, mcp
