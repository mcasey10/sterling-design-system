// Sterling's words on its Figma documentation pages (Foundry's format/figma.ts, FigmaContent): Foundations, Read me,
// Cover, Components, Guidelines and Patterns. The plugin passes them to Foundry's page builders, which draw them with
// foundry.config.json's roles; Sterling's own drawing on those pages (the density sample, the cover's montage, the
// components, the do / don't examples, the pattern compositions) is in plugin/src/library/pages/. Each sentence is the
// page's own, verbatim. The guidelines' and patterns' rules and notes are in definitions/guidelines.ts, the components'
// usage notes in definitions/docRegistry.ts, and the addresses in definitions/pluginAddresses.ts.

import type { FigmaContent } from "@mcasey10/foundry/format/figma";
import { DOCS_TARGET } from "../definitions/docRegistry";
import { CONTRIBUTING_URL, REPOSITORY_URL, STORYBOOK_URL, WEBSITE_URL } from "../definitions/pluginAddresses";

/** The example's page (built by "Build example"); named here only in the Read me's words. */
const EXAMPLE_PAGE = "Example: Loan pooling";

const content = {
  foundations: {
    title: "Foundations",
    intro: "Generated from tokens/tokens.json. Edit the tokens and rerun the plugin — changes made here by hand are overwritten.",
    sections: [
      {
        kind: "colors",
        collection: "color",
        title: "Color",
        description:
          "Semantic tokens, each aliasing a primitive. Buy/Sell (blue/coral) are actions; Gain/Loss (green/crimson) are data. Never rely on color alone.",
        groups: [
          { label: "Surface", prefixes: ["surface/"] },
          { label: "Border", prefixes: ["border/"] },
          { label: "Text", prefixes: ["text/"] },
          { label: "Accent, focus, selection", prefixes: ["accent/", "focus/", "selection/"] },
          { label: "Status", prefixes: ["status/"] },
          { label: "Finance", prefixes: ["finance/"] },
        ],
      },
      {
        kind: "ramps",
        collection: "primitives",
        title: "Primitives",
        description: "Raw ramps. Hidden from property pickers; use semantic Color tokens in designs.",
      },
      {
        kind: "typography",
        title: "Typography",
        description: ({ fontFamily }) => `${fontFamily} (Code: Roboto Mono). Line heights tuned for dense tables.`,
        samples: {
          Display: "Portfolio overview",
          Title: "Account summary",
          Heading: "Open items",
          Body: "Item one was updated and moved to review.",
          "Body-strong": "12 items need review before submitting.",
          Label: "Unpaid principal balance",
          Caption: "Updated 09:42 ET · hypothetical data",
          Numeric: "412,500.00   6.125%   742   78.5%",
          Code: '<Button kind="primary" size="md" label="Save" />',
        },
        note:
          "Numeric: enable tabular figures manually (Type settings → Details → Numbers → Style → Monospace uppercase/lining). The plugin API cannot set OpenType features.",
      },
      {
        kind: "scales",
        title: "Spacing, size, and radius",
        description:
          "Spacing (gap and padding, 4px base with 2px half-steps) and Size (fixed widths and heights) are the scales Density aliases. " +
          "Bars, squares, and corners are bound to the variables they show.",
        row: "Spacing/Row",
        panels: [
          { name: "Spacing/Scale", label: "Spacing · gap and padding", collection: "spacing", match: "^space/" },
          { name: "Size/Scale", label: "Size · width and height", collection: "size", row: { name: "Size/Row", align: "MAX" } },
          { name: "Radius/Scale", collection: "spacing", match: "^radius/", row: { name: "Radius/Row" } },
        ],
      },
      {
        kind: "modes",
        collection: "density",
        title: "Density",
        description:
          "Switch a frame's Density mode (Compact / Default / Comfortable) to resize rows, cells, and controls. Every value aliases the Size or Spacing scale.",
      },
    ],
  },

  readme: {
    title: "Read me",
    width: 960,
    subtitle: ({ version }) => `Version ${version}`,
    intro: ({ tagline }) =>
      `${tagline}. Everything in this file ` +
      "is generated from tokens/tokens.json by a local plugin. All data is hypothetical: names, IDs, and figures are fictional.",
    sections: [
      // Where Sterling is outside this file: each address is a link.
      {
        kind: "links",
        title: "Sterling elsewhere",
        rows: [
          { term: "Website", url: WEBSITE_URL, note: "Every way into Sterling, for designers, developers, and AI tools." },
          { term: "Storybook", url: STORYBOOK_URL, note: "The same components in React, with a Docs page each." },
          { term: "GitHub", url: REPOSITORY_URL, note: "The source this file is generated from." },
        ],
      },
      {
        kind: "definitions",
        title: "What's in Sterling",
        rows: [
          ["Cover", "The file's cover and thumbnail: name, tagline, and version, beside a montage of live components."],
          ["Variables", "Primitives (color ramps) · Color (Light, Dark) · Spacing (space, radius) · Size (fixed widths and heights) · Density (Compact, Default, Comfortable). Color aliases Primitives; Density aliases Size and Spacing, so sizes stay on-scale. Every Color, Spacing, Size, and Density variable has a description saying what it's for; Primitives are hidden."],
          ["Text styles", "Inter: Display, Title, Heading, Body, Body-strong, Body-link, Label, Label-link, Caption, Numeric. Roboto Mono: Code."],
          ["Foundations", "Color swatches for both modes, primitive ramps, type specimens, spacing, radius, and density panels."],
          ["Components", `Icons, Button, Icon button, Status chip, Side chip, Checkbox, data grid (header cell, body cell with gain / loss, row, grid, pagination, skeleton row, empty state), bulk action bar, filter chip, summary metric, text input, select with menu and options, and tabs — with neutral placeholder content, every interactive state, loading and empty states, and an Edge cases section. Each has a one-sentence description (click a component in the Assets panel to see it in Details), a usage note (details, when to use it, and when not), and a documentation link to ${DOCS_TARGET === "storybook" ? "its Docs page in Storybook" : "its entry on the Guidelines page"}.`],
          ["Guidelines", "Design principles (good vs bad), accessibility, data display, naming, states, color, and icon rules, with do / don't pairs built from Sterling instances, plus Component usage: one entry per component."],
          ["Patterns", "Complete compositions from Sterling instances, with numbered notes and use / don't-use guidance: filters + grid + bulk actions, the bulk action bar's states, filter panel and chips, saved views, status chips, warning and exception cells, the confirmation dialog, form layout, and loading / empty / error states."],
          ["Template", "A blank 1440px desktop skeleton on a 12-column grid: app bar plus empty slots for filters | main content | summary."],
          ["Component architecture", "A reference on variants, component properties, slots, and component hierarchy, with working examples."],
          [EXAMPLE_PAGE, "An example built with Sterling: a loan pooling screen for a mortgage guarantor's trading desk, with business context, workflows, and eligibility rules documented on the page. Two screens (Pool loans, Add loans), state frames (filtered view, View menu, Sign off dialog), and an \"About this example\" frame with the workflows, rules, filter model, and steps."],
        ],
      },
      {
        kind: "steps",
        title: "Starting a new screen",
        items: [
          "Go to the Template page and duplicate Template/Desktop 1440 (Ctrl/Cmd + D). Work in the copy; the plugin never touches copies.",
          "Set the copy's Color mode (Light / Dark) and Density mode (Compact / Default / Comfortable) in the right panel to fit the product.",
          "Fill the slots with instances from the Assets panel: inputs and filter chips in Filters; tabs, bulk action bar, grid, and pagination in Main content; summary metrics in Summary. Then delete the slot placeholders. Tip: turn on Show subfolders in the Assets panel's settings menu to browse components by group (Controls, Chip, Grid, Icon, Input, Overlay, Summary, Tabs).",
          "Override labels and values on the instances, and swap variants. For a custom grid, override Grid/Data grid's cell values or build rows from Grid/BodyCell. Don't edit the main components on the Components page.",
          `See ${EXAMPLE_PAGE} for a finished screen built this way.`,
        ],
      },
      {
        kind: "steps",
        title: "After the first build",
        items: [
          "Turn on tabular figures for the Numeric text style, so digits line up in columns: select the Numeric style, open " +
            "Type settings → Details → Numbers, and set Style to Monospace uppercase/lining. Do this once per file; builds " +
            "leave it alone. The plugin API can't set it, so Build library reminds you in its run report until it's on.",
        ],
      },
      {
        kind: "paragraph",
        title: "Changing Sterling (maintainers)",
        text:
          "This file is generated from the GitHub repository by a local plugin, so restyling Sterling is maintainer work: " +
          "change tokens/tokens.json there, build the plugin, and run Build library (Plugins → Development → Sterling). " +
          "Instances keep their overrides; edits made by hand to Sterling's own values are reset. Build example rebuilds " +
          "only the example page. Every step is in CONTRIBUTING.md.",
        links: [{ part: "CONTRIBUTING.md", url: CONTRIBUTING_URL }],
      },
      {
        kind: "definitions",
        title: "Rules",
        rows: [
          ["Hypothetical data", "No real company names, logos, tickers, or people in data. Public industry background may name real organizations, with a source note. Use obviously fictional names."],
          ["Not color alone", "Status, errors, selection, and gain/loss always pair color with an icon, sign, or label."],
          ["Buy / Sell", "Actions: blue / coral. Gain / Loss (data): green / crimson. Destructive buttons use critical red, never Sell coral."],
          ["Contrast", "Every text/background pair is checked against WCAG (npm run contrast): 4.5:1 for text, 3:1 for UI graphics — including hover, pressed, and selected states."],
          ["Property names", "Figma names are sentence case and map 1:1 to camelCase code props (Show icon ↔ showIcon). Kind = visual style · Tone = semantic color · Size = dimensions · State = the element's UI state (interaction, plus selection and validation where it has them) · Status = a condition of the data · Checked = checkbox value · Show … = every boolean."],
          ["Focus", "Every interactive control has a focus variant with a 2px focus/ring outline. Use it to show keyboard focus in flows and specs."],
          ["More icons", "Sterling's Icon/* set is small. If an icon library is enabled in the file (e.g. Material Symbols), use its icons too: size them to 16 (or bind to icon/size) and bind their color to a Color variable such as text/secondary so they follow Light/Dark. Button's Icon property can swap to any icon via the instance swap menu."],
        ],
      },
      {
        kind: "definitions",
        title: "Known limitations",
        rows: [
          ["Tabular figures", "The plugin API can't enable OpenType features on a text style, so tabular figures on Numeric are a one-time manual step (see After the first build)."],
          ["Generated pages", "Cover, Read me, Foundations, Guidelines, Patterns, the Component architecture reference sheet, and the example's About frame are redrawn on every run; edits made there by hand are lost."],
        ],
      },
    ],
    footer: "Generated from tokens/tokens.json. Rerun: Plugins → Development → Sterling → Build library.",
  },

  // The cover is pinned to the Dark color mode. Its type is larger than any text style in tokens.json (those are sized
  // for product UI), so each line sets its own size. The name moves 8px left so the round "S" lines up optically with
  // the straight edges above and below it; the tagline breaks after "for", so its two lines are even and no word is
  // left alone. The montage of components is drawn by plugin/src/library/pages/cover.ts.
  cover: {
    title: "Cover",
    width: 1920,
    height: 960,
    padding: 96,
    titleWidth: 760,
    pinModes: { color: "Dark", density: "Default" },
    eyebrow: { text: "TOKENS · COMPONENTS · GUIDELINES", size: 28, style: "Semi Bold", letterSpacing: 12 },
    name: { size: 200, style: "Semi Bold", letterSpacing: -4, nudge: 8 },
    tagline: { size: 44, style: "Regular", breakAfter: "for" },
    version: { text: ({ version }) => `Version ${version}`, size: 28, style: "Medium" },
    // The website, where every way into Sterling starts.
    link: { url: WEBSITE_URL, size: 28, style: "Regular" },
    // Author credit, bottom left.
    credit: { text: "Michael Casey · 2026", size: 24, style: "Regular", offset: 24 },
  },

  components: {
    title: "Components",
    description:
      "Generated from tokens/tokens.json and updated in place on each run — instances stay linked. " +
      "Switch this frame's Color or Density mode to preview Dark or Compact/Comfortable.",
    sections: {
      Icons: "16px outline glyphs. Parent components recolor the Glyph layer and size instances with icon/size.",
      Button: "Kind (primary / secondary / ghost / danger) × Size (sm / md) × State (default / hover / pressed / focus / disabled).",
      "Icon button":
        "Square, icon-only actions for dense rows and toolbars. Label is the accessible name (hidden layer). Danger for destructive row actions.",
      Link: "Inline text link, always underlined so it doesn't rely on color. For navigation and shortcuts such as \"Filter: Status is Exception\".",
      "Status chip": "Positive / warning / critical / info / neutral. The icon keeps status from relying on color alone.",
      "Side chip": "Buy / sell side of an order or trade. The label carries the meaning; Buy/Sell hues stay distinct from Gain/Loss.",
      Checkbox: "Checked: off / on / indeterminate. Show label adds a label for use outside the grid.",
      "Data grid":
        "Header cell, body cell (including gain / loss), a generic row and data grid (placeholder data), pagination, and the loading " +
        "(skeleton row) and empty / error states. Row height and cell padding follow Density. " +
        "For a new screen, override Grid/Data grid's cell values or build rows from Grid/BodyCell.",
      "Bulk action bar":
        "N selected · Select all matching, plus actions. Rename the action buttons from the instance; Show destructive toggles the danger action.",
      "Filter chip": "Applied filter; Show remove toggles the x icon.",
      "Summary metric":
        "Label, value, and progress vs. target. Over-target adds a warning icon and text; State = loading shows a skeleton and \"Loading…\".",
      Inputs:
        "Text input and select: default / hover / focus / error / error-focus / warning / warning-focus / disabled × value / placeholder. " +
        "Select adds open, with Input/Menu (a list of Input/Option) under the field. Option with description and Menu heading " +
        "build grouped menus (e.g. saved views).",
      Tabs: "View switcher with a count badge. Selected adds an underline and bold label; selected-focus adds the focus ring.",
      Dialog: "Modal container: Title, a Body slot for each instance's content, and Cancel / Primary actions.",
      "Edge cases":
        "Test instances for long text, negative and large numbers, and empty values. Labels and values truncate with an ellipsis instead of overflowing.",
    },
    usage: { use: "Use when", dont: "Don't use when", guidance: "Full guidance" },
  },

  guidelines: {
    title: "Guidelines",
    width: 1120,
    intro:
      "The rules Sterling's components follow, and that screens built from them should follow too. " +
      (DOCS_TARGET === "storybook"
        ? "Each component has an entry under Component usage that links to the rules that apply to it. " +
          "The component's documentation link in Assets opens the same guidance in Storybook. "
        : "Each component's documentation link opens its entry under Component usage, which links to the rules that apply to it. ") +
      "For complete compositions, see the Patterns page.",
    related: "Related",
    // One entry per published component, named "Component/<name>": each component's documentation link opens its own
    // entry here when DOCS_TARGET is "figma".
    componentUsage: {
      title: "Component usage",
      summary:
        "One entry per component: what it is, when to use it, when to use something else, and the rules that apply. " +
        (DOCS_TARGET === "storybook"
          ? "Each component's documentation link opens its Docs page in Storybook, with the same guidance."
          : "Each component's documentation link opens its entry here."),
      use: "Use when",
      dont: "Don't use when",
    },
    footer: "Text from definitions/guidelines.ts, drawn by the plugin. Redrawn on every run — change the source, not this frame.",
  },

  patterns: {
    title: "Patterns",
    width: 1600,
    intro:
      "Complete compositions built only from Sterling instances. Numbers in each composition match its notes. Copy a pattern " +
      "into a Template copy as a starting point. The rules behind them are on the Guidelines page.",
    use: "Use when",
    dont: "Don't use when",
    notesWidth: 480,
    footer: "Text from definitions/guidelines.ts; examples built by the plugin from Sterling instances. Redrawn on every run — change the source, not this frame.",
  },
} satisfies FigmaContent;

export default content;
