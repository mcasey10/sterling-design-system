# Sterling architecture

Sterling is a design system for data-dense applications. One Figma file holds it, generated
by a local Figma plugin from one token file (`tokens/tokens.json`). The same file also holds
**an example built with Sterling**: a loan pooling workflow on its own page at the end.

Since 1.1 Sterling also exists in code: React components documented in Storybook (`ui/`), which
follow the same tokens and component definitions as the Figma library. Since 1.2 it also publishes what it
contains for AI tools: files, llms.txt, and an MCP server (see [section 13](#13-sterling-for-ai-tools)).

This document is written for designers first. Code paths are given so you can find things,
but you don't need to read code to follow it.

---

## 1. The one idea: the file is generated

Figma is the **output**, not the source. Colors, sizes, components, and documentation pages
all come from files in this repo:

| You want to change… | Edit this | Then |
|---|---|---|
| A color, spacing step, size, density value, or text style | `tokens/tokens.json` | build, then run **Build library** |
| A component's variants, properties, or their defaults | `definitions/components.ts` (one table) | build, then run **Build library** |
| How a component is drawn (layers, layout, which tokens it uses) | `plugin/src/library/components/<name>.ts` | build, then run **Build library** |
| A component's description or documentation link | `definitions/docRegistry.ts` (one table) | build, then run **Build library** |
| An icon's glyph | `definitions/icons.ts` | build, then run **Build library** |
| Guidelines or Patterns text | `definitions/guidelines.ts` (one table) | build, then run **Build library** |
| Guidelines or Patterns examples (the instances shown) | `plugin/src/library/pages/guidelines.ts` / `patterns.ts` | build, then run **Build library** |
| Example data, rules, or counts | `plugin/src/example/loan-pooling/loanData.ts` | build, then run **Build example** |

If you change something in Figma by hand that the plugin owns, the next build puts it
back. See [section 5](#5-what-you-can-and-cant-edit-in-figma).

Since 1.1 the same sources build Sterling twice: once as the Figma library, and once as React
components documented in Storybook. The tokens, the component definitions, the documentation
table, and the icon glyphs are shared, so the two can't drift apart without a check failing. See
[section 10](#10-sterling-in-code).

---

## 2. Folder structure

```
sterling-design-system/
├── README.md               What Sterling is, how to view and run it (public front page)
├── ARCHITECTURE.md         This file: how it fits together
├── CONTRIBUTING.md         Propose → build → check → release
├── CHANGELOG.md            Every release, starting at 1.0.0
├── CLAUDE.md               Rules for Claude Code when working in this repo
├── LICENSE, LICENSE-docs.md   MIT for code; CC BY 4.0 for documentation and design content
├── package.json            Repo version (the single source of the version number), scripts, and the one
│                           dev dependency, Foundry (@mcasey10/foundry), which holds the commands, the
│                           checks, and the plugin's machinery (see Foundry's author guide,
│                           docs/author-guide.md in Foundry)
├── foundry.config.json     What Foundry's commands need to know about Sterling: collections, pages,
│                           website, AI export, MCP server, React target, checks, release
├── content/                Sterling's words for what Foundry writes: the AI export, the MCP server's
│                           profile, the generated parts of docs, the website's pages
│
├── tokens/
│   └── tokens.json         SOURCE OF TRUTH: primitives, semantic colors (Light/Dark), spacing,
│                           size, density (Compact/Default/Comfortable), type, contrast rules,
│                           and a description for every published variable
│
├── definitions/            What each component is, as plain data (no Figma code)
│   ├── components.ts       ONE TABLE: every published component's variant properties, values,
│   │                       and component properties with their defaults
│   ├── docRegistry.ts      ONE TABLE: every published component's description,
│   │                       usage note, and documentation link
│   ├── site.ts             Sterling's public addresses (website, repository, Figma Community, the
│   │                       Release downloads)
│   ├── audiences.ts        The audience matrix the website's Start here draws
│   ├── guidelines.ts       The text of the Guidelines sections and the Patterns
│   └── icons.ts            The 20 icon glyphs (SVG path data)
│
├── plugin/                 The Figma plugin that generates the file
│   ├── manifest.json       Plugin name ("Sterling"), menu commands, no network access
│   ├── package.json        build / watch / typecheck
│   └── src/
│       ├── main.ts         Entry point: hands Foundry's runPlugin Sterling's config, tokens, tables,
│       │                   and page builders; runs "Build library" or "Build example"
│       ├── meta.ts         Name, tagline, and version (read from package.json)
│       ├── tokens.ts       Reads tokens.json
│       ├── layout.ts       1440 × 900 screen, 12-column grid
│       │                   The shared machinery is Foundry's (@mcasey10/foundry/plugin/): variables, text
│       │                   styles, the "update in place" builders, the link check, the run report, Build
│       │                   library, the library loader, documentation links, the library checks, and the
│       │                   Icon/* components; see Foundry's author guide, "The Figma plugin"
│       ├── library/        Everything that is Sterling itself
│       │   ├── checkRows.ts      Sterling's rows of the library checks (link text, grid layout)
│       │   ├── loadLibrary.ts    Finds Sterling's components without changing them (used by Build example)
│       │   ├── compositions.ts   Reusable layouts used by Patterns and the example
│       │   │                     (filter panel, view toolbar, view menu, card, link row)
│       │   ├── components/       One file per component (button.ts, grid.ts, inputs.ts, …)
│       │   └── pages/            cover, readme, foundations, components, guidelines,
│       │                         patterns, template, componentArchitecture, and names.ts
│       └── example/
│           └── loan-pooling/     Everything for the example, nothing else imports it
│               ├── buildExample.ts   Runs the example build
│               ├── loanData.ts       Sample data, eligibility rules, counts, views
│               ├── loanPooling.ts    Screens, states, About frame, example components
│               ├── annotations.ts    Developer annotations on the Pool loans screen (one table)
│               └── checks.ts         Data consistency, action triggers, grid layout, annotation targets
│
├── ui/                     Sterling in code: React components documented in Storybook
│   ├── .storybook/         Storybook setup: token CSS, Theme and Density toolbar, accessibility
│   │                       checks, forced hover / focus / pressed states
│   ├── scripts/            Sterling's own scripts (the demo data, the AI page's excerpts); the checks
│   │                       (check:parity, check:css, check:a11y, …) are Foundry commands
│   └── src/
│       ├── tokens.ts         Reads tokens/tokens.json for the Foundations pages and the toolbar
│       ├── styles/           base.css, fonts.css (Inter 3.19, the version Figma renders), and
│       │                     tokens.css (generated by `npm run tokens`, never edited
│       │                     or committed)
│       ├── foundations/      Color, Spacing and size, Density, Typography pages, drawn from tokens.json
│       ├── components/       One component per file with its CSS and stories (Button.tsx, Button.css,
│       │                     Button.stories.tsx); props are typed from definitions/components.ts
│       ├── stories/          What every story takes from the definitions: Docs text, controls,
│       │                     and the "All variants" grid
│       └── parity/           The coded components (coded.ts); how a definition maps to code is
│                             Foundry's (@mcasey10/foundry/targets/react/)
│
├── scripts/
│   └── lib/token-names.mjs    How a token name becomes a CSS name (shared with ui/). The Node tools that
│                              need no Figma (contrast, token checks, token CSS, the website, the demo kit)
│                              are Foundry commands, run through Sterling's npm scripts
│
├── ai/                     The machine-readable export for AI tools (generated; committed): index.json,
│                           components.json, tokens.dtcg.json, guidelines.json. Published at /ai/
│
├── mcp/                    A read-only MCP server over the export: Foundry's server with Sterling's profile
│                           (content/mcp.ts), built into one file (dist/server.js) and attached to each
│                           Release as sterling-mcp.js. Own package.json and test fixture; npm run check:mcp
│
├── demo/                   The demo kit: an empty app, the session's rules, the loan example's data, and the
│                           product request, for testing what Sterling publishes from outside the repository
│
├── docs/
│   ├── reference.md           Every collection, component, property, and tool option
│   ├── images/                Screenshots used by the README
│   ├── manual-walkthrough.md  How a designer would build variables/variants by hand
│   └── examples/loan-pooling/ Planning diagrams (.mmd source, .svg rendered)
│
└── .github/workflows/
    ├── ci.yml                 Plugin and token checks, and the coded layer's checks, on every push
    └── pages.yml              Publishes the site from a release tag: the website, Storybook, the AI files, and llms.txt
```

**The one-way rule:** `example/` may use `library/` and Foundry's machinery. `library/` and the
machinery never use `example/`. `definitions/` uses nothing: it is plain data with no Figma code, so anything
else that builds Sterling's components can read the same tables. The plugin creates each
component's variants and properties from `definitions/components.ts`, and Build library fails
its checks if a built component doesn't match. That keeps Sterling usable without the loan example, and lets another
example be added beside it.

---

## 3. Build and run cycle

### One-time setup

1. Install Node 20.19 or newer.
2. In a terminal, at the repository's root: `npm install` (it installs Foundry, which the plugin builds
   on). Then `cd plugin`, then `npm install`.
3. In the Figma desktop app, open the Sterling file, then **Plugins → Development → Import
   plugin from manifest…** and choose `plugin/manifest.json`. Figma now lists **Sterling**
   under Plugins → Development. (This is a new plugin entry. It is separate from any older
   plugin you have imported, and it never touches other files.)

### After the first Build library (one time per file)

Turn on **tabular figures** for the **Numeric** text style, so digits line up in columns:
edit the Numeric text style, open **Type details (…) → Details → Numbers**, and set **Style**
to **Monospace uppercase/lining**. The plugin API can't set OpenType features on a text style,
so this is the only manual step. Builds never undo it, and until it's done **Build library**
adds a reminder to its run report (it reads the setting from a Numeric text on the
Components page). The Read me page lists the same step.

### Every time you change something

```
cd plugin
npm run build        # bundles the code and tokens into plugin/dist/code.js
```

Then in Figma: **Plugins → Development → Sterling → Build library** (or **Build example**).

`npm run watch` rebuilds automatically on every save, so you only rerun the menu command.

Figma loads `plugin/dist/code.js` fresh each time you run a command, so there is no
"reload plugin" step. Just build, then run.

### Menu commands

| Command | What it does | What it never does |
|---|---|---|
| **Build library** | Variables, text styles, then the library pages in order: Cover, Read me, Foundations, Components, Guidelines, Patterns, Template, Component architecture. Runs the link check across every page that uses library components, including the example's. Then runs the library checks. | Touch the example's screens or data |
| **Build example** | Reads the existing library (fails with a clear message if it isn't there), then builds the example page: example components, the Pool loans and Add loans screens, Example states, and the About frame. Runs the link check on the example page, the data consistency check, and the action-trigger check. | Write variables, text styles, or any library page |

The notification at the end summarizes the run, in this shape:

> Sterling N.N.N library: N variables, N text styles, N pages · links: N kept, 0 changed · library checks: pass

> Sterling example: loan pooling · links: N kept, 0 changed · example checks: pass

Details (every item created, updated, and every warning) are in **Plugins → Development →
Show/Hide console**.

### Node checks (no Figma needed)

From the repo root:

| Command | Checks |
|---|---|
| `npm run contrast` | Every text/background pair in both color modes meets WCAG (4.5:1 text, 3:1 large text and UI). 248 pairs today, 0 failures. |
| `npm run check:tokens` | Every published token has a description, no description is left over for a removed token, and the version in tokens.json matches package.json. |
| `npm run tokens:css` | Writes the token CSS to `dist/tokens.css` |
| `npm run tokens:site` | Writes the token reference to `site/tokens/` (and the token CSS to `site/tokens.css`) |
| `npm run site` | Builds the whole website into `site/`: Start here at the root, Install sterling-ui under `install/`, the token reference under `tokens/`, Sterling and AI tools under `ai-tools/`, the demo replay under `demo/`, the live example under `example/`, the follow-up runs under `runs/`, Storybook under `storybook/`, the export under `ai/`, and `llms.txt` (written from `ai/index.json`). `npm run site:serve` shows it locally |
| `npm run check:site` | Every website page passes axe in Light and Dark (as loaded, and as without JavaScript), fits a phone's width without scrolling sideways, and every internal link and anchor goes somewhere; the AI page's steps work by keyboard. Needs `npm run site` first |
| `npm run check:excerpts` | Every excerpt on the AI page can still be read from its source, and its code excerpts are identical to the commit they were delivered in. Needs the repository's history and the built MCP server |
| `npm run diagrams` / `check:diagrams` | Renders every Mermaid diagram in `docs/` to SVG beside it (website diagrams once per color mode, in Sterling's colors from the tokens) / fails if a source or a color changed without a re-render |
| `npm run check:docs` | Every published component has the Storybook Docs page its documentation link can open. Needs a Storybook build |
| `npm run export:ai` | Writes the machine-readable export to `ai/`: components, tokens (DTCG format), guidelines, and an index, all from the sources |
| `npm run check:ai` | The committed `ai/` files match the sources, every published component has a complete entry, and `llms.txt` links every file |
| `npm run package` | Builds the `sterling-ui` package into `ui/package/` and packs it into a tarball: components, type declarations, the token CSS, and Inter. Not published to a registry |
| `npm run demo:kit` | Builds the demo kit into `demo/kit/`: the package, the MCP server, the loan example's data, and an empty app (see `demo/README.md`) |
| `npm run check:mcp` | Type-checks, builds, and tests the MCP server in `mcp/`: every tool, its bundled copy of the export, and that it has no network code. Needs `npm install` in `mcp/` first |
| `npm run check:parity` | Every published component except the icons has a coded counterpart in `ui/` (24 of 24), and each one follows its definition. Needs `npm install` in `ui/` first. |
| `npm run check:css` | No raw values in the coded layer's CSS: every color, length, and font value is a token, and every `var(--stl-…)` names a real one. |
| `npm run check:a11y` | Builds Storybook, then runs axe on every story in Light and Dark with headless Chrome. Fails on any violation or any story that doesn't render. |
| `npm run storybook` | Starts Storybook for `ui/` at http://localhost:6006 (regenerates the token CSS first) |

GitHub runs the same checks on every push (`ci.yml`).

---

## 4. Figma file structure

Library first, example last, separated by a divider in the page list:

| # | Page | Built by | Contents |
|---|---|---|---|
| 1 | Cover | Build library | Sterling name, tagline, version. Set as the file thumbnail. |
| 2 | Read me | Build library | What Sterling is, version, how to use it, rules |
| 3 | Foundations | Build library | Color (Light/Dark), primitives, type, spacing, radius, density |
| 4 | Components | Build library | Every component: main component and variants, usage note, link to full guidance, and Edge cases |
| 5 | Guidelines | Build library | Principles, accessibility, data display, naming, states, color, icons |
| 6 | Patterns | Build library | Compositions with neutral data (see below) |
| 7 | Template | Build library | Blank 1440 × 900 skeleton on a 12-column grid |
| 8 | Component architecture | Build library | Reference on variants, properties, slots, and hierarchy (uses hidden `_Demo/*` components) |
| — | *Example* (divider) | Build example | |
| 9 | Example: Loan pooling | Build example | "An example built with Sterling": screens, states, About frame, example components |

**Patterns:** Filters, grid, and bulk actions · Bulk action bar (states) · Filter panel and
chips · Saved views · Status chips · Warning and exception cells · Confirmation dialog ·
Form layout · Loading, empty, and error states.

---

## 5. What you can and can't edit in Figma

Think of each generated thing as one of four kinds:

| Kind | What's in it | What a build does | Safe to edit by hand? |
|---|---|---|---|
| **Redrawn** | Cover, Read me, Foundations, Guidelines, Patterns, the Component architecture reference sheet, the Components page's Edge cases, the example's Example states and About frame | Deleted and drawn again at the same position | **No.** Any edit is lost. You *can* move the frame; it's redrawn where you left it. |
| **Updated in place** | Components (library, `_Demo/*`, and `Example/*`), Components page sections | Matched by name; properties, layers, fills, and sizes are set back to what the code says. Layers the code doesn't know are removed from components. | **No.** Change the code instead. Moving a component set on the page is fine. |
| **Updated in place, additions kept** | The Template frame and the two example screens | The plugin's own layers are reset. Layers you add at the top level of the frame are kept. Found by node ID, so **duplicates are never touched**. | Duplicate first, then edit the copy freely. |
| **Values from tokens** | Variables and text styles | Values and descriptions are reset from tokens.json. Extra variables or styles you add are kept and listed as warnings. | Add new ones freely; don't edit Sterling's. One exception: the Numeric style's tabular figures setting (the one-time step after the first build), which the API can't set, survives builds. |

**Rule of thumb:** if the plugin made it, change it in code. If you made it (a duplicate, a
new page, a new frame), it's yours and builds leave it alone.

---

## 6. How rebuilds keep instances linked

A Figma instance stays connected to its main component through the component's internal ID.
If a build deleted a component and made a new one with the same name, every instance in the
file would break. They'd keep their look but lose the link, so future changes wouldn't
reach them.

Sterling never does that. For every component, the plugin:

1. **Finds** the existing component set by name (or by an old name listed in
   `previousNames`, then renames it in place).
2. **Finds each variant** by its name, e.g. `Kind=primary, Size=md, State=hover`.
   Renamed variants are renamed in place via `legacyVariantName`.
3. **Finds each layer** inside by name and type (`Label`, `Icon`, `Glyph`, …) and
   **updates** it: text, fill, size, padding. New layers are added; layers the code no
   longer has are removed.
4. **Finds each property** (Label, Show icon, …) by name and updates it. Renamed properties
   keep their internal ID (`previousNames` in `ensureProp`), so overrides on instances survive.

Because IDs never change, instances keep their link **and** their overrides (a button
instance whose label you changed to "Submit" stays "Submit").

That's why **layer names are an API**. Renaming `Label` to `Text` in code would reset that
override on every instance. Treat it as a breaking change (see CONTRIBUTING.md).

### What the link check verifies

At the start of each build, the plugin records every top-level instance on the pages it checks:
its ID and the exact variant it points to. **Build library** checks every page it doesn't redraw
(Template, Component architecture, the example page, and any page you add yourself); **Build
example** checks the example page. At the end, it checks again:

| Result | Meaning |
|---|---|
| **kept** | Same instance, same main component variant. Good. |
| **kept (renamed)** | Same variant, but a property or value was renamed in place. Still good. |
| **changed** | The instance now points to a different variant or component. **Warning**: something was rebuilt instead of updated. |
| **missing main** | The instance has lost its main component. **Warning.** |
| **rebuilt** | The instance was inside a redrawn frame, so it's new. Expected, not compared. |

**Build library** also checks the example page, because the example's screens are built
from library components. A library change that breaks them shows up there.

---

## 7. How loanData.ts feeds the example

`plugin/src/example/loan-pooling/loanData.ts` is the only place the example's facts live.
Everything else reads from it, so the screens, the state frames, and the About text can't
disagree.

```
                           loanData.ts
   ┌────────────────────────────────────────────────────────────┐
   │ POOL          Pool 2026-07, $50.0M target, $42.6M UPB, criteria
   │ COUNTS        186 pool loans (181 Ready, 2 Exception, 3 Signed off),
   │               62 candidates (56 Eligible, 4 Exception, 2 Ineligible), 1 limit breach
   │ RULES +       FICO/LTV thresholds; classify() turns a loan's FICO and LTV
   │ classify()    into Eligible / Exception / Ineligible and the failing reason
   │ POOL_LOANS,   Sample rows (fictional lenders, LN-2043xx IDs)
   │ CANDIDATES
   │ VIEWS,        Saved views and their filters; each filter has a test function
   │ filters
   │ fitColumns()  Column widths that exactly fill the 8-column grid area
   │ BAR_STATE_A…  Which rows are selected in bulk-bar states a, b, d
   │ ACTIONS       Every action the docs may mention + the visible label that triggers it
   │ CONTEXT       Business context text for the About frame
   └────────────────────────────────────────────────────────────┘
        │                   │                    │                    │
        ▼                   ▼                    ▼                    ▼
  Grid datasets       Screens (Pool loans,   Example states       About frame
  POOL_DATA, …        Add loans): counts,    (filtered, View      (rules table,
  → Example/* rows    tab badges, footers,   menu, bar states     workflows, steps,
  and grids, each     chips, summary panel,  a–d, Sign off and    glossary): every
  row's status and    preview               confirm dialogs)     number and name
  flags derived from                                              read from data
  classify()
```

**Derived, not typed:** a loan's status chip, its warning or error cells, and its
"Exception" text ("FICO 672 — below 680") are all computed from its FICO and LTV by
`classify()`. Change a loan's FICO and its row, chip, and flags all follow.

**Per-state grids:** bar states a and b need different rows selected. Selecting rows by
overriding instances would drop the rows' other overrides, so each state gets its own grid
component built from data that already has that selection.

### The example checks

Each **Build example** run starts with these, and failures appear in the notification as
"example checks: N FAILED":

1. **Data consistency** (`consistencyProblems()`): the totals add up (181 + 2 + 3 = 186;
   56 + 4 + 2 = 62; 60 addable; 2 + 1 = 3 issues); every visible row matches its view's
   filters; sample rows never exceed the totals; the Harbor Point share is plausible; the
   preview's UPB equals pool UPB plus the selected loans; each grid's columns fill the grid
   area exactly; each bar state selects what its caption says.
2. **Action trigger** (`actionTriggerFailures()`): every action named in the About frame,
   a state caption, or an example or dialog description (Sign off, Remove from pool, Save
   view, …) must have a **visible** button or link with that label on a screen or state
   frame, and in the right place (e.g. Sign off must be in a bulk action bar, not only in a
   dialog). Adding an action to the docs without a trigger fails the build.
3. **Grid layout:** in every example grid, right-aligned header labels end exactly where their values
   end, every numeric cell's content fits its column, and the header shows at most one sort icon.
4. **Annotations:** the Pool loans screen carries developer annotations (press Shift+Y in Figma to
   show or hide them). They come from one table, `annotations.ts`; the check fails if an
   annotation's target layer is missing after the build.
5. **Grid chips read-back:** after filling each grid row, the plugin reads every status
   chip back and warns if its label or tone doesn't match the data.

---

## 8. Documentation links

Every published component's documentation comes from one table,
`definitions/docRegistry.ts`. Each entry has:

| Field | Shown where |
|---|---|
| `description`: exactly one sentence | The component's Figma description: select an instance, then click the component's description in the right-hand panel; a "Component documentation" popup opens with it and the link. Also in Dev Mode |
| `details`: variants, properties, rules | The component's entry under Guidelines › Component usage, and its usage note on the Components page when its section holds more than one component (a single-component section already says it in its description) |
| `use` / `dont` | The usage note, and the component's entry under Guidelines › Component usage |
| `related`: Guidelines sections and Patterns that apply | "Related" links in the component's entry |
| `docs` (optional): where the documentation link goes | By default it follows `DOCS_TARGET` (below) |

Every component has its own entry on the Guidelines page (a frame named `Component/<name>`
under Component usage) with a live preview, its details, when to use it, and links to the
related rules. Its documentation link opens its Docs page in the published Storybook
(`DOCS_TARGET`, below); icons share one page. The related rules and patterns are named as places,
not URLs: at the end of each Build library run, after the Guidelines and Patterns pages are redrawn
(their frames get new IDs), the plugin turns each one into a link to that frame in this file. An
entry can set `docs` to send one component's documentation link somewhere else, without touching
the component.
Descriptions are for people: no check or build logic parses them.

Every published variable in Color, Spacing, Size, and Density has a description, written in
`tokens.json` in that group's `"$descriptions"` map (next to the values, so adding a token and
describing it happen in the same place). In Figma, it's the Description field in a variable's
edit window (Variables panel), and it appears as a tooltip when you point at the variable where
it's applied, such as a Fill row in the right panel. Primitives are hidden from publishing and
from property pickers, so designers reach for semantic tokens. `npm run check:tokens` fails
if a published token has no description, before anything reaches Figma.

**Library checks** (run by Build library; failures show as "library checks: N FAILED"):
a published component with no registry entry, no description, a description that isn't exactly
one sentence, or no documentation link fails; a registry entry with no matching component fails;
a published variable without a description fails; a visible Primitive fails; and the generic grid
must follow the layout rules (right-aligned headers flush with their values, content that fits its
column, at most one sort icon).

Components whose names start with `_` (`_Demo/*`, `_Example/*`) are hidden from publishing,
so they don't need entries.

### Where the links point: `DOCS_TARGET`

One setting in `definitions/docRegistry.ts` decides where every component's documentation link goes:

| `DOCS_TARGET` | The link opens | Use it when |
|---|---|---|
| `"storybook"` (the setting since 1.1.1) | The component's Docs page in the published Storybook, which shows the same guidance beside the coded component | The site is public. Without it the links are dead |
| `"figma"` | The component's own entry under Guidelines › Component usage, in the same file | The site isn't published: it works for anyone who can open the file |

To switch, change the setting, build the plugin, and run **Build library**. `npm run check:docs` fails
if any published component has no Storybook Docs page for its link to open, whichever way the
setting points.

---

## 9. Naming and code prefix

- **Figma names** stay unprefixed and use slash folders (`Controls/Button`, `Grid/BodyCell`).
  The library name, Sterling, is the namespace in the Assets panel.
- **Code prefix `stl-`** applies to everything that shares a global namespace in code:
  - **in the token site:** CSS custom properties and classes (`--stl-color-text-primary`,
    `--stl-space-8`, `.stl-density-compact`, `.stl-text-body`);
  - **in Storybook and the package:** the same, and component CSS classes (`.stl-button`).
- **No prefix** for component and prop names in code: they mirror Figma 1:1 (`Show icon` ↔ `showIcon`).
  Story titles take none either (`Components/Controls/Button`). The plugin's data key in the Figma file
  is `sterling`.

---

## 10. Sterling in code

`ui/` holds Sterling as React components, documented in Storybook. It follows the same
sources as the Figma library, not the Figma file.

| Shared source | The plugin uses it to… | The coded layer uses it to… |
|---|---|---|
| `tokens/tokens.json` | create variables and text styles | generate `tokens.css` (custom properties and text classes with the `stl-` prefix) |
| `definitions/components.ts` | create each component's variants and properties | type each component's props, and build its controls and "All variants" story |
| `definitions/docRegistry.ts` | write descriptions, usage notes, and documentation links | write each Docs page |
| `definitions/guidelines.ts` | write the Guidelines sections and the Patterns' text (it builds the examples itself) | (not used: Docs pages take their guidance from `docRegistry.ts`) |
| `definitions/icons.ts` | draw the `Icon/*` components | render icons inline |
| `definitions/grid.ts` | draw the generic data grid | render the Data grid, with the same placeholder data and column width rule |

**How a definition becomes a component.** A property name becomes camelCase (`Show icon` →
`showIcon`), and its values stay the same strings. Every variant property except State is a prop.
State is handled differently: see [States](#states). A slot is `children`. Anything a component
adds or leaves out is listed with its reason in `definitions/contract.ts` (`notInCode`, `members`),
and components that exist only in code in `ui/src/parity/coded.ts` (`CODE_ONLY_COMPONENTS`); section 11
explains the differences.

**Styling.** Components use only Sterling's tokens: `var(--stl-…)` custom properties and the
`stl-text-…` classes. Class names are `stl-<component>` with `--<value>` modifiers. The Theme
toolbar sets `data-theme` on the page; the Density toolbar sets a class on the body. An application
does the same.

**The checks.** They run in CI on every push, and from the repo root:

| Check | Fails when |
|---|---|
| `npm run check:parity` | a defined component has no coded counterpart, or a coded component's props don't match its definition |
| `npm run check:css` | a color, length, or font value in the CSS isn't a token, or a `var(--stl-…)` names no token |
| `npm run check:a11y` | any story has an axe violation, in Light or Dark, or doesn't render |
| `npm run check:docs` | a published component has no Storybook Docs page for its documentation link |
| `npm run check:ai` | the export in `ai/` differs from what the sources give, or a published component has no complete entry in it |
| `npm run check:examples` | an example screen (`ui/src/examples/`) imports anything but `sterling-ui`, React, and its own files, or uses a component's internal class names |
| `npm run check:mcp` | an MCP tool returns the wrong result, the server's copy of the export is stale, or the built server contains network code |

**Dependencies.** React, and for the Select only, React Aria (`react-aria`, `react-stately`), which
supplies its keyboard behavior and screen-reader semantics. Inter 3.19 is bundled (`inter-ui`).

**The website.** `npm run site` builds `site/`: Start here at the root (who Sterling is for, and where
each reader starts, drawn from `definitions/audiences.ts`), How Sterling is built under `how-its-built/`,
Install sterling-ui under `install/` (from
`definitions/setup.ts`), the token reference under `tokens/`, Sterling and AI tools under `ai-tools/` (one
component followed from its sources to code an AI tool wrote, with every excerpt read from the real files when
the site builds and a real exchange with the built MCP server), the demo replay under `demo/`, the live example
under `example/`, the five follow-up runs under `runs/`, and Storybook under `storybook/`, all in one page shell with
the same navigation: two groups, Sterling and Build with AI, then the pages of the current group. `npm run site:serve` shows it at
http://localhost:6008, and `npm run check:site` checks it. The Pages workflow publishes it from a release tag
(`v*`).

---

## 11. Where Figma and code differ

Figma and code follow the same definitions, but they are different materials. Each
difference below is deliberate, and each has a reason. Per-component details (a property with no
prop, or a prop with no property) are also listed in `definitions/contract.ts`.

### States

Figma shows each state as a variant (`State=hover`). Code has no `state` prop: hover,
pressed, and focus come from CSS (`:hover`, `:active`, `:focus-visible`), and disabled is the
`disabled` prop. The mapping is written down once, in Foundry's parity rules
(`@mcasey10/foundry/targets/react/parity.ts`), and
`npm run check:parity` applies it to every coded component. Storybook's "All variants" stories
force the CSS states so they can be compared with the Figma variant set.

### Fonts change together

Figma renders Inter 3.19, and the coded layer bundles the same version
(`inter-ui`, loaded in `ui/src/styles/fonts.css`), so text has the same width on both sides. Inter 4
is about 2% narrower at Medium and Semi Bold, which is enough to change the width of every button.
If the Figma text styles move to another Inter version, change the package in the same release.
(Figma also rounds each text box up to a whole pixel, so a text-sized control can still be up to
1px wider in Figma.)

### Links and shared text properties

A text property stores styling along with
its characters. When several variants bind a layer to the same text property, a text style or
decoration written on one variant's layer is copied to every variant that shares the property: an
underline written on the small Link made the medium Link small as well. Rewriting the property's
default returns each layer to its own text style and drops anything written on the layer itself.
Unbinding, styling, and rebinding doesn't help; rebinding re-applies the shared styling.

So Sterling never writes a decoration on a bound text layer. A link's underline is part of its text
style (`Label-link`, `Body-link`), which each variant keeps and instances follow, and the plugin
rewrites every text property default before rebuilding a component set and again when wiring it.
Code has no such constraint; it uses the same two styles so the names match.

The same care applies to instances. A decoration or text style written straight on an instance's
text pins its styling: the text stops following the component, Figma doesn't list it as an override,
and resetting the instance's overrides doesn't clear it. Writing the component's own text style on
that text releases it. Both builds fail their checks if a Link or bulk action bar instance's link
text differs from its component's.

### Right-aligned grid headers

The rule is: the header label is flush with the numbers below it,
and the sort icon sits immediately to the label's left. In code that's one flex row: the label
shrinks and truncates when the column is narrow, and the icon stays beside it at any width.

Figma auto layout has no equivalent of flex-shrink. A text layer either **fills** its container
(it truncates at the container's width, but then the icon sits at the far edge) or **hugs** its
text (the icon stays beside it, but it only truncates at a fixed max width). And an instance can't
change the max width of a layer nested inside it: Figma rejects it with "This property cannot be
overridden in an instance: max-size" (tested October 2026). So a hugging label's max width can't
follow each column's width.

Sterling's Figma component therefore keeps what matters most for data: the label **fills** the
cell, so it is always flush with the values and always truncates correctly. To keep the sort icon
beside the label, numeric columns are sized to their values (`numericColumnWidth()`), and the
example's column fitting gives extra width only to descriptive text columns (identifier columns
such as Loan ID stay value-sized too). Both builds check that every
right-aligned header label ends exactly where its values end, in every row, and that every numeric
cell's content fits its column.

The coded `HeaderCell` implements the rule exactly, at any column width: the label ends where the
values end, the icon sits 4px to its left, and a label longer than its column truncates while the
icon keeps its place (the "Right-aligned at any width" story shows all three).

The intent, as Guidelines states it, is that **the sort icon always sits next to its label**. Code
does that for both alignments. Figma approximates it: a left-aligned header's icon sits at the
cell's right edge, away from a short label, because the label fills the cell.

### Grids are data tables

Sterling's grids are used to read and compare rows, sort them, select
some, and act on the selection. Nothing is edited in place, and a row holds one control (its
checkbox). So the coded Data grid is a native `<table>`, not an interactive grid (`role="grid"`):

- Tab moves between the header sort buttons and the row checkboxes; there is no cell-by-cell focus.
- Screen readers keep their own table commands (move by row and column, hear the header with each
  cell), which `role="grid"` would replace with navigation Sterling had to build and maintain.
- The cost is one Tab stop per row. The offsets are a select-all checkbox in the header,
  "Select all N matching" in the bulk action bar, and Shift+click or Shift+Space to select a range.

Sterling would move to `role="grid"` when cells become editable or hold more than one control: then
arrow keys between cells are worth their cost. Until then the body cell's focus variants in Figma
(`focus`, `warning-focus`, `error-focus`) have no trigger in code. Focus variants are for future editable cells; read-only grids show focus on header buttons and row checkboxes only.

### Data grid and bulk action bar

The coded Data grid is driven by data (`columns`, `rows`, `sort`,
`selected`), using the same dataset shape and placeholder data as the plugin (`definitions/grid.ts`);
in Figma a grid is instances with overridden values. It reports what the person asks for and leaves
sorting, paging, and storing the selection to the application. In the bulk action bar:

- The actions are `children`; Figma exposes four button instances and a Show destructive toggle.
- The count is a status that screen readers announce. The bar is rendered all the time: with an
  empty count it shows nothing, but the status region stays in the page, so the first selection is
  announced as reliably as later ones. In Figma the bar is simply placed or not.
- Focus is never dropped: after "Select all N matching" it moves to the count, and when clearing the
  selection removes the bar, the screen moves it to the grid's select-all checkbox.

### Loading, empty, and paging

In Figma, skeleton rows and the empty state are instances placed under
the header. In code they are the Data grid's `loading` and `empty` props: `loading` shows skeleton
rows, marks the table busy, and hides the skeleton rows from assistive technology, and a status
region that is always in the page says "Loading rows…", then why the grid is empty if it is.
Pagination's Previous and Next, which Figma exposes as button instances, are props; its range is
announced when the page changes, and focus moves to the other button when the one in use becomes
disabled. A skeleton bar is half its column's width (60% for numbers) rather than a fixed size.

### Grid cells

The coded cells are table cells (`<th>`, `<td>`), so they only work inside a table.
In a chip or checkbox cell, the chip or checkbox is `children`; in Figma it is an exposed nested
instance. Error and warning are one prop, `validation`, as on the inputs.

### Input content

Figma's Input/Text has a Content property (value / placeholder) so a mockup can show
either. In code there is nothing to choose: the field shows its placeholder whenever its value is
empty. Error and warning are one prop, `validation`.

### Select and its menu

The coded Select gets its keyboard behavior, typeahead, and screen-reader
semantics from React Aria (`react-aria` and `react-stately`, hooks only), because a custom listbox
is easy to get subtly wrong. The look is Sterling's own CSS. It is the only component with a
runtime dependency besides React. The choices are an `options` prop; in Figma they are the Option
instances inside Input/Menu. While the menu is open React Aria treats it as modal, its default: the
rest of the page is hidden from assistive technology and can't be scrolled until the menu closes.

### Tab list

Code has a `TabList` with no Figma component. It gives its tabs the tablist role, an
accessible name, and arrow-key navigation; in Figma, tabs are placed side by side in a frame.
Differences like these are recorded with their reasons in `definitions/contract.ts` (`notInCode`,
`members`) and, for components with no Figma counterpart, in `ui/src/parity/coded.ts`
(`CODE_ONLY_COMPONENTS`).

### Dialog

The coded Dialog is a native `<dialog>` opened as a modal, so the browser keeps focus
inside it, makes the page behind inert, closes on Escape, and returns focus. Figma's Body slot is
`children`; the Cancel and Primary buttons, which Figma exposes as nested instances, are props
(`cancelLabel`, `primaryLabel`, `primaryKind`, `primaryDisabled`). The backdrop is `surface/scrim`.

### Chips, summary metric, and grouped menus

- *Filter chip:* with Show remove on, the whole chip is the button that removes the filter, named
  "Remove filter: …" for screen readers. With it off, the chip is plain text. Figma draws both the
  same way, with or without the ×.
- *Side chip and Summary metric:* the texts Figma keeps as layers to override (the chip's label; the
  metric's value and detail) are props, and the metric's bar takes a `progress` from 0 to 1 where
  Figma resizes a layer. The bar is a progress bar to screen readers, described by the detail.
- *Menu heading:* code adds a `MenuGroup` with no Figma component. It puts a heading above its
  options and names the group for screen readers; in Figma they are placed one after another.
- *Option with description* has the keyboard focus look of Option; Figma has no focus variant for it.

### Icon button tooltip

In Figma an icon button's Label is a hidden layer: its accessible name. In
code the label is the `aria-label` and, for now, the browser's own tooltip (`title`). A Sterling
Tooltip component is on the backlog ([reference](docs/reference.md#backlog)); when it exists, the
icon button will use it instead.

---

## 12. Versioning

The version number lives in the root `package.json`. The plugin reads it at build
time and prints it on the Cover and Read me pages and in the run notification; Storybook shows it
in its title. `check:tokens` fails if `tokens.json`, `plugin/package.json`, `ui/package.json`, or
`mcp/package.json` says otherwise. CHANGELOG.md records every release;
CONTRIBUTING.md defines what counts as major, minor, or patch for a design system (renaming
a layer or property is breaking).

## 13. Sterling for AI tools

Since 1.2, Sterling also publishes what it contains for AI tools, so an AI tool that writes a screen uses
Sterling's components, tokens, and rules instead of inventing its own. `npm run export:ai` writes the files
from the sources the Figma library and the React components follow, and `check:ai` fails if they differ.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/ai-layer.dark.svg">
  <img src="docs/diagrams/ai-layer.svg" alt="Sterling's sources generate the AI files and the sterling-ui package. The AI files reach your AI tool two ways: read by URL from the website (llms.txt and /ai/), or through calls to the MCP server. Your AI tool writes your code, which imports sterling-ui.">
</picture>

- **The AI files** (`ai/`). `npm run export:ai` writes four JSON files from the tokens, `definitions/`, and the
  coded components: every component with its guidance, Figma properties, and React props; every token in the
  Design Tokens (DTCG) format; and the guidelines and patterns. They're committed, and `check:ai` fails if they
  no longer match their sources.
- **llms.txt**, at the website's root, is the plain-text entry point for tools that read by URL. It's written
  from `ai/index.json`.
- **The MCP server** (`mcp/`) answers the same questions as tools: eight read-only tools over a copy of the AI
  files, in one file with no network access. Each Release attaches it as `sterling-mcp.js`; any MCP client can
  register it. An MCP client calls the server and doesn't read llms.txt: they are two routes to the same files.
- **The sterling-ui package** is what the code an AI tool writes imports: the React components and the token
  CSS, attached to each Release.
- **The website's AI page** (`/ai-tools/`) follows one component, Chip/Status, through all of this. Its
  excerpts are read from the real files when the site builds, and its MCP exchange comes from the built server,
  so the page can't drift from what it describes. Its last step shows code an AI session wrote with the package
  and the MCP server as its only sources for Sterling: the Pool loans screen in `ui/src/examples/pool-loans/`, as
  delivered.

The diagram's source is `docs/diagrams/ai-layer.mmd`, rendered in Sterling's Light and Dark colors by
`npm run diagrams`.
