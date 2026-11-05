# Changelog

All notable changes to Foundry are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0] - Unreleased

### Added

- The package: `bin/foundry.mjs` (finds, validates and loads `foundry.config.json`, then runs a command), the config
  format (`config/schema.json`, `config/types.ts`, `config/load.mjs`), and the commands `check:config` and
  `typecheck`. Dependencies pinned to exact versions.
- The token pipeline (`tokens/`): `tokens:css`, `contrast`, `contrast:failures`, `check:tokens`, `diagrams`,
  `check:diagrams`, with the shared loader (`load.mjs`), the CSS generator (`css.mjs`) and the name rule for any
  prefix (`names.mjs`). Everything the CSS, the checks and the diagrams name comes from the config.
- The content formats (`format/`: components, contract, docs, guidelines, the AI export's content, the MCP profile)
  and the React mapping (`targets/react/mapping.ts`). `typecheck` also checks the design system's content modules.
- The AI export (`ai/`: `export:ai`, `check:ai`, llms.txt rendering), the DTCG writer (`tokens/dtcg.ts`), and the MCP
  server with its build (`mcp/`: `mcp:build`).
- The checks (`checks/`): `check:release-date`, `check:urls`, `check:decks`, and two new ones, `check:terms` (banned
  and restricted terms) and `check:paths` (local paths and user folders), which read every text file and the built
  site. Their lists come from an argument or an environment variable, never from the repository. `pdfjs-dist` (for
  `check:decks`) and its optional `@napi-rs/canvas` are pinned to exact versions.
- The website (`site/`, `docs/`, `lib/chrome.mjs`): the page shell, the page-module format and runner (`site:pages`),
  the shared renderers, the excerpt engine and `check:excerpts`, the site build (`site`), `site:serve`, `check:site`,
  the token reference (`tokens:site`, words from `site.tokenSite`), `docs:sync` and `check:docs-sync` over the design
  system's table, and the MCP exchange (`mcp/exchange.mjs`) a page can show. The setup-block and audience formats
  (`format/setup.ts`, `format/audiences.ts`). The MCP server package's dependencies are now Foundry's alone.
- The release tools (`release/`, `checks/replay-record.mjs`): `demo:kit`, `demo:extract`, `demo:transcript`,
  `figma:fingerprint` and `check:demo-session`, reading `release.demoKit`, `release.replay`, `mcp.serverName` and
  `figma.pages`.
- The React target (`targets/react/`): `check:parity` (with the parity rules, `parity.ts`), `check:css`,
  `check:examples`, `check:a11y`, `check:interactions`, `check:docs` and `package`, reading `targets.react` (the
  definitions, contract and coded table; the package's fields; the Storybook's folder, color collection, viewport,
  a11y rules, interactions tag and documentation registry; what the CSS and examples checks scan and allow). The
  target's own Vite, tsc and Storybook still run in its folder.
- The Figma plugin's machinery (`plugin/`): `runPlugin` (`main.ts`), `core/` (the variable builder over
  `tokens.collections`, text styles, in-place builders, node and documentation helpers, the screen grid, the link
  check, the run report) and `library/` ("Build library", documentation links, the library checks, icons, the
  read-only loader), reading `figma` and `tokens` from the config and everything else from the design system's entry.
  `check:plugin` (`plugin/check.mjs`): the plugin's committed manifest against `figma.plugin`, and the parts of the
  config the plugin reads at run time (pages, examples, pinned modes, aliases). The documentation and guidelines
  formats gain their helpers (`format/docs.ts`, `format/guidelines.ts`) and type parameters for a design system's
  section and pattern names.

### Changed

- Text styles are optional: without `tokens.typography`, the token CSS has no font family and no text style classes,
  `check:tokens` checks no text style names, and the DTCG file has no typography group.
- Icons and the code target's Storybook are optional in the AI export and its checks: the shared Icon entry links a
  Storybook Docs page only when the target names one (`storybook.iconDocs`); `check:ai` checks that entry only when
  there are icons, with the target's `iconDocs` in place of a fixed page, and reads the built Storybook only when the
  target has one; `check:docs` adds the icons' page only when there is one.
- A command whose optional section of `foundry.config.json` is missing says which in one line and exits 1, instead
  of stopping with a TypeError: `diagrams` and `check:diagrams` (`diagrams`), `check:demo-session` and `demo:extract`
  (`release.replay`), `demo:kit` (`release.demoKit`), `check:a11y`, `check:interactions` and `check:docs`
  (`targets.react.storybook`). `check:site` asks for the built Storybook's index only when the site has a Storybook
  (`site.storybook`).
