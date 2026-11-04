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
command before it writes anything. Paths in the config are relative to the folder that holds it, so a command
behaves the same from any folder of the design system.

| Command | Does |
|---|---|
| `check:config` | Validates `foundry.config.json` against the schema; exits 1 on any problem |
| `typecheck` | Type-checks Foundry's own code |

A design system calls Foundry from its own scripts, which keep their names, for example
`"check:config": "node foundry/bin/foundry.mjs check:config"`.

## The config

`config/schema.json` is the format (format 1); `config/types.ts` is the same shape for TypeScript; `config/load.mjs`
finds, reads and validates the file. The main groups:

| Key | What it says |
|---|---|
| `designSystem` | Name, id, tagline, the file whose `version` is the design system's version, and the folders released with it |
| `tokens` | The token file, the code prefix, and one entry per collection in build order: shape, modes, default mode, what it may alias, whether it is published, Figma scopes |
| `css` | The token CSS: header, the order of groups in `:root`, each group's names and comment, how each non-default mode is selected |
| `figma` | Plugin identity and commands, pinned modes, pages, the screen grid, examples |
| `site`, `docs`, `addresses` | The website, the generated parts of documents, and where every address is written |
| `ai`, `mcp` | The export for AI tools and the MCP server |
| `targets` | Each code target (React today) |
| `checks`, `diagrams`, `release` | Which checks run, where term lists come from, diagram theming, release assets |

No addresses and no term lists go in the config: addresses stay in the design system's own modules, which the config
names, and term lists come from an argument or an environment variable.

## Rules

- Foundry imports nothing from the design system. It reaches the design system's content only through paths named in
  `foundry.config.json` or passed on the command line.
- Every output goes where the design system's config says, resolved from the config's folder, never from Foundry's.
- Dependencies are pinned to exact versions (`package.json`, `package-lock.json`).

## License

MIT (`LICENSE`).
