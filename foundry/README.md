# Foundry

Foundry is the set of tools that builds a design system from its tokens and component definitions: the token CSS,
the token reference, the checks, the files and MCP server for AI tools, the website, the code target's checks and
package, and the Figma plugin's machinery. A design system describes itself in one file, `foundry.config.json`, at
its root; Foundry's commands read it and never assume a name, a prefix, a collection, or a path.

Status: 0.1.0, private, in progress. The commands move in one area at a time; until an area moves, the design
system's own scripts still do that work.

## Commands

```
foundry [--config <file>] <command> [args]
```

`foundry` finds `foundry.config.json` by walking up from the working folder (or takes `--config`), validates it
against `config/schema.json`, and runs the command with every argument after its name. A config error stops a
command before it writes anything, and a command whose optional section is missing (`diagrams`, `release.replay`,
`release.demoKit`, a target's `storybook`) says so in one line. Paths in the config are relative to the folder that
holds it, so a command behaves the same from any folder of the design system.

| Command | Does |
|---|---|
| `check:config` | Validates `foundry.config.json` against the schema; exits 1 on any problem |
| `typecheck` | Type-checks Foundry's own code, then (inside a design system) the content modules its config names, against Foundry's formats |
| `tokens:css [file]` | Writes the token CSS: `dist/tokens.css` under the design system's root, or the file given (from the working folder). Text styles (`tokens.typography`) are optional |
| `contrast [--failures-only] [tokens.json]` | WCAG contrast of every pair in the token file's contrast rules, in every mode of the tested collection; exits 1 on a failure |
| `contrast:failures` | The same, listing only failing pairs |
| `check:tokens [tokens.json]` | Every published token has a description; the versions agree; the design system's copy of the name rule (`tokens.namesModule`) gives Foundry's names |
| `diagrams [file.mmd]` | Renders every Mermaid diagram under `docs/` to SVG with a stamp (themed ones once per color mode); uses the pinned Mermaid CLI through npx |
| `check:diagrams` | Every diagram's SVGs carry the stamp their source (and colors) give now |
| `export:ai` | Writes the AI export (`ai.out`): `index.json`, `components.json`, `tokens.dtcg.json`, `guidelines.json`, from the definitions and words the content module (`ai.content`) hands over |
| `check:ai` | The committed export is what the sources give; every component's entry is complete; llms.txt links every file and names every MCP tool |
| `mcp:build [--data-only]` | Copies the export into the server package (`mcp.folder`/data) and bundles the MCP server into `mcp.folder`/dist/server.js with the profile (`mcp.profile`) inside; `--data-only` copies only |
| `check:release-date` | The release placeholder (`release.placeholder`) is gone from every file and folder in `release.placeholderFiles` that exists |
| `check:urls` | Every address is written once, in the addresses module (`addresses.module`): code imports it; documents link only the pages it names; the view-only Figma file appears only in the maintainer documents |
| `check:decks [--banned <file>] [deck …]` | Every `.pptx` and `.pdf`, read in full: banned terms (when a list is given), local paths, author and company metadata, comment authors |
| `check:terms [--banned <file>] [--restricted <file>]` | Banned terms nowhere, restricted terms only in `checks.terms.restricted.allowedIn`, in every text file and the built site. Lists by argument or environment variable (`checks.terms`); a term is never printed |
| `tokens:site` | Writes the token reference (`site.out`/tokens/), the token CSS beside it and the font files, with the words of `site.tokenSite` |
| `site:pages` | Writes the design system's pages (`site.pages`) in the page shell, in order, and the files each page copies |
| `site` | Builds the whole website: `tokens:site`, `mcp:build`, `site:pages`, the code target's Storybook (`site.storybook`), the copied folders, deck PDFs and llms.txt |
| `site:serve [port]` | Serves the built site at http://localhost:6008 (or the port given) |
| `check:site` | Opens every page in `site.check.pages` in headless Chrome: axe in every color mode, as loaded and as without JavaScript; step-throughs by keyboard; no sideways scroll at `site.check.phoneWidth`; every internal link and anchor; links into Storybook (when the site has one, `site.storybook`); og:image files; each page's menu |
| `check:excerpts` | Runs the excerpt check of every page that has one (a page module's `excerpts`), without building the site |
| `docs:sync` | Writes the parts of documents that come from data: the design system's table (`docs.sync`) of blocks between markers, counts and addresses in sentences, and whole lines |
| `check:docs-sync` | The same, failing if any part is out of date |
| `check:paths [--allowed-folders <file>] [--user-name <name>] [--list]` | No local path in any text file or the built site: drive paths, shares, home and user folders (placeholders allowed), the user name when given; paths inside the allowed folders or a standard install folder are allowed (`checks.terms.paths`) |
| `check:demo-session` | The replay record (`release.replay.record`) has no local path, user folder, local server or email address, links only addresses in the AI export's `index.json`, and has the shape the replay page expects |
| `demo:kit` | Builds the demo kit (`release.demoKit`): runs its `prepare` scripts, copies the template to `out` with the package tarball (named like `release.assets.package`), the MCP server, the data and the image; local folders to deny come from `localSettings`, never committed |
| `demo:extract <transcript.jsonl> --banned <file> [--out <file>] [--answers <label>]` | Writes the replay record from a demo session's transcript: the request's opening, each call to the MCP server (`mcp.serverName`) with its answer shortened, the session's notes; no paths, no user messages. A banned term without a substitute stops it |
| `demo:transcript <transcript.jsonl> [--json]` | Prints a demo session's MCP calls and an isolation audit (files outside its folder, web and other MCP calls, shell commands that can reach the network, denied calls) |
| `figma:fingerprint <file key> \| compare <before.json> <after.json>` | Prints the `use_figma` call whose read-only code fingerprints the library pages (`figma.pages`), variables and text styles; `compare` compares two fingerprints row by row |
| `check:parity` | The React target's coded table (`targets.react.coded`) against the definitions and contract it names: each source file exists and types every variant axis with `VariantValue<"Name", "Axis">`; every State part maps (CSS, `disabled`, or a state input); every defined component is coded; no `state` prop; the contract's format rules |
| `check:css` | Every design value in the CSS under `targets.react.css.scan` (the token CSS and `skip` excepted) and in inline styles is a token: no raw color, fixed length or time, design number, opacity other than 0 or 1, or unknown custom property |
| `check:examples` | Every file in `targets.react.examples.folder` imports only what `allowImports` lists (a name, or `name/*`) and its own files, and uses no code-prefixed class name outside `allowClassPrefixes` |
| `check:a11y [part of a story id]` | axe on every story of the built Storybook (`targets.react.storybook`), in every mode of its color collection, at its viewport, with its disabled rules; writes the report |
| `check:interactions` | Every story tagged `storybook.interactionsTag`, in headless Chrome: fails if its play function throws, the story errors, or it doesn't finish in 60 seconds |
| `check:docs` | Every defined component, and the icons' page (`storybook.iconDocs`, when there is one), has the Storybook Docs page the documentation registry (`storybook.docs`) links to |
| `check:plugin` | The Figma plugin's committed manifest (`checks.plugin.manifest`) has `figma.plugin`'s name, id and menu commands, in order; `figma.pages`, `redrawnPages`, `componentsPage`, `examples` and `pinModes` agree with each other and the token file; no name is in two collections that one collection aliases, and every alias resolves |
| `package` | Builds the React target's package in `targets.react.package.out`: runs its `prepare` scripts, then its Vite and declaration configs with npx in the target's folder; joins the stylesheets; copies the fonts; writes `package.json` (name, words, types, peer and target dependencies from the config) and packs the tarball |

A design system calls Foundry from its own scripts, which keep their names, for example
`"check:tokens": "node foundry/bin/foundry.mjs check:tokens"`.

## Token names its renderers need

The token CSS takes every name from the config. Two things are code: font weights by Figma style name (Thin …
Extra Bold), and the folder diagram sources are found under (`docs/`).

## The website

`site/shell.mjs` is the page shell (head with the fonts and token CSS, the navigation from `site.nav`, the color switch
with the modes of `site.colorCollection`, the footer with `site.brand`). A design system's pages are page modules
(`site/types.ts`: `id`, `out`, `build(ctx)`, optional `copies` and `excerpts`), listed by the module `site.pages`
names; `site:pages` writes them. `site/render/` holds what pages share: text with relative links, the setup block
(HTML and Markdown), the audience matrix (HTML and Markdown), steps shown one at a time, excerpts, a diagram per color
mode, a replay of an AI session, and the script that keeps a framed story in the page's color mode; each comes with the
CSS its markup needs (`render/css.ts` joins blocks in order). `site/excerpts.ts` is the excerpt engine (selectors that
fail unless they match exactly once; code as delivered in a commit); `site/exchange.ts` runs a real exchange with the
built MCP server (`mcp/exchange.mjs`) for a page that shows one.

The shell's and renderers' CSS uses short token names (`var(--color-surface-panel)`, `var(--radius-sm)`) that the
shell prefixes with `tokens.prefix`, so a design system needs those token names: `color/` surface (background,
panel, raised, hover, disabled), text (primary, secondary, inverse, disabled), border (default, strong), accent
(default), focus (ring), status (positive-strong, critical-strong); `radius/` xs, sm, md, pill; `stroke/1`; and the
`font-family` variable. Its color modes are selected by the `data-theme` attribute values in `css`.

## Content formats

`format/` holds the shapes Foundry reads from a design system, as types: component definitions (`components.ts`),
the contract of events, inputs and slots (`contract.ts`), documentation entries (`docs.ts`, with the helpers that read
them: Storybook Docs ids, target labels and frame names, the one-sentence rule), guidelines and patterns
(`guidelines.ts`, with `sentence`), the AI export's content module (`ai.ts`), the MCP server's profile (`mcp.ts`), setup blocks
(`setup.ts`) and the audience matrix (`audiences.ts`). The docs-sentence table's format is `docs/types.ts`. A design system's
own tables may keep their own copies of these types (its package declarations then never import Foundry); Foundry reads
them structurally.

`targets/react/mapping.ts` is the React mapping: a definition and its contract become React props (camelCase names,
`on` + event, `children` for the default slot, State through CSS, `disabled` and the contract's state inputs).

## The config

`config/schema.json` is the format (format 1); `config/types.ts` is the same shape for TypeScript; `config/load.mjs`
finds, reads and validates the file. The main groups:

| Key | What it says |
|---|---|
| `designSystem` | Name, id, tagline, the file whose `version` is the design system's version, and the folders released with it |
| `tokens` | The token file, the code prefix, and one entry per collection in build order: shape, modes, default mode, what it may alias, whether it is published, Figma scopes |
| `css` | The token CSS: header, the order of groups in `:root`, each group's names and comment, how each non-default mode is selected |
| `figma` | Plugin identity and commands, pinned modes, pages, the screen grid, examples |
| `site`, `docs`, `addresses` | The website, the generated parts of documents, and where every address is written (with the names of the constants the address check reads) |
| `ai`, `mcp` | The export for AI tools and the MCP server |
| `targets` | Each code target (React today): its folder, the index whose exports are its API, the coded table, the definitions and contract it follows; the package it builds (name, words, files, the target's Vite and declaration configs, stylesheets, fonts); its Storybook (the built folder, the color collection and browser size the checks use, the a11y rules and report, the interactions tag, the documentation registry); what `check:css` scans and skips; what `check:examples` allows |
| `checks`, `diagrams`, `release` | Which checks run, where the term, folder and user-name lists come from and where a term or path is allowed, the plugin's manifest, diagram theming, release assets and placeholder, the demo kit and the replay record |

No addresses and no term lists go in the config: addresses stay in the design system's own modules, which the config
names, and term lists come from an argument or an environment variable.

## The MCP server

`mcp/src/` is a read-only server over the export: eight tools (`tool-names.ts`), no network, no file reads at run
time. It imports three things from the design system by alias, which `mcp:build` resolves with esbuild and the design
system's type-check and tests resolve with tsconfig paths: `@foundry-mcp/profile` (the profile, `mcp.profile`),
`@foundry-mcp/data/*` (the export copy) and `@foundry-mcp/config` (its `foundry.config.json`).

## The Figma plugin

`plugin/` is the plugin's machinery, bundled into the design system's own plugin: the design system's entry (its
`main.ts`, built with its own esbuild) calls `runPlugin` (`plugin/main.ts`) with its config's `designSystem`, `tokens`
and `figma` parts (only those keys are bundled), its token file and version, its component definitions, documentation
registry and icon glyphs, and the builders of its library pages (in build order) and examples. `core/` builds the
variables (one builder over `tokens.collections`), the text styles, and nodes in place by name (`ensure.ts`), and holds
the node and documentation helpers, the screen grid (`figma.screen`), the link check and the run report; `library/`
runs "Build library" (pages from `figma.pages`, then documentation links and the library checks, with the design
system's check rows), the icons, and the read-only loader an example uses. `check:plugin` compares the committed
manifest with `figma.plugin`.

## Rules

- Foundry imports nothing from the design system. It reaches the design system's content only through paths named in
  `foundry.config.json` or passed on the command line.
- Every output goes where the design system's config says, resolved from the config's folder, never from Foundry's.
- Dependencies are pinned to exact versions (`package.json`, `package-lock.json`).

## License

MIT (`LICENSE`).
