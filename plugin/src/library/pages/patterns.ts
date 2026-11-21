// Patterns page: complete compositions built only from Sterling instances, with numbered notes and
// use / don't-use guidance — filters + grid + bulk actions, the bulk action bar's states, filter panel and
// chips, saved views, status chips, warning and exception cells, the confirmation dialog, form layout, and
// loading / empty / error states. Domain-neutral placeholder content. Documentation only, so it is rebuilt on each run (at the
// same position); instances here are recreated, not tracked by the link check.
// Each pattern's text (summary, use / don't use, step labels and notes) comes from definitions/guidelines.ts;
// this file builds the compositions. Foundry's scaffold (@mcasey10/foundry/plugin/library/pages/patterns.ts) draws the
// page with its words (content/figma.ts), each pattern's frame, the numbered markers, and the notes.

import { Kit, color, space, frame, rect, bindFill, text, setSize, density } from "@mcasey10/foundry/plugin/core/helpers";
import { buildPatterns as buildPatternsPage, type Pattern, type PatternsScaffold } from "@mcasey10/foundry/plugin/library/pages/patterns";
import { numericColumnWidth } from "../../../../definitions/grid";
import { para } from "@mcasey10/foundry/plugin/core/docBlocks";
import { variantOf, setProps, nested } from "@mcasey10/foundry/plugin/core/ensure";
import { GENERIC_DATA } from "../components/grid";
import type { Library } from "./componentsPage";
import { toolbar, filterPanel, viewMenu, dialogBody, FilterField, ViewGroup } from "../compositions";
import { DESCRIPTION_MENU_WIDTH } from "../components/menu";
import { patternDoc } from "../../../../definitions/guidelines";
import content from "../../../../content/figma";

function fill(node: SceneNode) {
  if ("layoutSizingHorizontal" in node && node.layoutSizingHorizontal !== "FILL") (node as FrameNode).layoutSizingHorizontal = "FILL";
}

/** Grid header row from header cells, matching the generic grid's columns. */
function headerRow(kit: Kit, lib: Library): FrameNode {
  const row = frame("Header", { direction: "HORIZONTAL" });
  for (const col of GENERIC_DATA.columns) {
    const cell = variantOf(lib.headerCell, {
      Sort: col.key === GENERIC_DATA.sortKey ? "asc" : "none",
      Align: col.type === "numeric" ? "right" : "left",
      State: "default",
    }).createInstance();
    row.appendChild(cell);
    setSize(cell, col.width, density(kit, "row/height"));
    setProps(cell, { Label: col.label, "Show sort": col.type !== "checkbox" });
  }
  return row;
}

// ------------------------------------------------------------ 1. Filters, grid, and bulk actions

async function filtersGrid(kit: Kit, lib: Library, p: Pattern, { marker }: PatternsScaffold) {
  const screen = frame("Screen", { direction: "HORIZONTAL", gap: space(kit, "space/16") });
  p.canvas.appendChild(screen);

  const filters = frame("Filters panel", {
    gap: space(kit, "space/12"),
    padding: space(kit, "space/16"),
    width: 240,
    fill: color(kit, "surface/panel"),
    stroke: color(kit, "border/default"),
    radius: space(kit, "radius/md"),
  });
  screen.appendChild(filters);
  await marker(p, filters, 1);
  filters.appendChild(await text(kit, "Filters", "Heading"));
  for (const [set, content, props] of [
    [lib.textInput, "placeholder", { Label: "Search", Placeholder: "ID or name", "Show helper": false }],
    [lib.select, "value", { Label: "Status", Value: "Open", "Show helper": false }],
    [lib.select, "value", { Label: "Owner", Value: "Team A", "Show helper": false }],
  ] as [ComponentSetNode, string, Record<string, string | boolean>][]) {
    const inst = variantOf(set, { State: "default", Content: content }).createInstance();
    filters.appendChild(inst);
    fill(inst);
    setProps(inst, props);
  }
  const actions = frame("Actions", { direction: "HORIZONTAL", gap: space(kit, "space/8"), justify: "MAX" });
  filters.appendChild(actions);
  fill(actions);
  for (const [kind, label] of [["ghost", "Reset"], ["primary", "Apply"]]) {
    const b = variantOf(lib.button, { Kind: kind, Size: "sm", State: "default" }).createInstance();
    actions.appendChild(b);
    setProps(b, { Label: label });
  }

  const main = frame("Main content", { gap: space(kit, "space/12") });
  screen.appendChild(main);
  // One dataset, so no tabs: the View dropdown picks a named filter set, and the filter set shows as chips.
  await marker(p, main, 2);
  const toolbar = frame("Toolbar", { direction: "HORIZONTAL", align: "CENTER", justify: "SPACE_BETWEEN", gap: space(kit, "space/8") });
  main.appendChild(toolbar);
  fill(toolbar);
  const left = frame("Filters", { direction: "HORIZONTAL", align: "CENTER", gap: space(kit, "space/8") });
  toolbar.appendChild(left);
  // Inline text label next to the select (Show label off), so the value is just the view name.
  left.appendChild(await text(kit, "View", "Label", "text/secondary"));
  const view = variantOf(lib.select, { State: "default", Content: "value" }).createInstance();
  left.appendChild(view);
  setSize(view, 200, view.height);
  setProps(view, { Label: "View", Value: "Open items", "Show label": false, "Show helper": false });
  for (const label of ["Status is Open", "Owner is Team A"]) {
    const c = variantOf(lib.filterChip, { State: "default" }).createInstance();
    left.appendChild(c);
    setProps(c, { Label: label });
  }
  const clear = variantOf(lib.button, { Kind: "ghost", Size: "sm", State: "default" }).createInstance();
  left.appendChild(clear);
  setProps(clear, { Label: "Clear all" });
  const save = variantOf(lib.button, { Kind: "ghost", Size: "sm", State: "default" }).createInstance();
  toolbar.appendChild(save);
  setProps(save, { Label: "Save view" });
  await marker(p, main, 3);
  main.appendChild(lib.bulkActionBar.createInstance());
  await marker(p, main, 4);
  main.appendChild(lib.exampleGrid.createInstance());
  await marker(p, main, 5);
  main.appendChild(lib.pagination.createInstance());
}

// ------------------------------------------------------------ 2. Form layout

async function formLayout(kit: Kit, lib: Library, p: Pattern, { marker }: PatternsScaffold) {
  const card = frame("Form", {
    gap: space(kit, "space/16"),
    padding: space(kit, "space/24"),
    width: 400,
    fill: color(kit, "surface/panel"),
    stroke: color(kit, "border/default"),
    radius: space(kit, "radius/md"),
  });
  p.canvas.appendChild(card);
  card.appendChild(await text(kit, "New item", "Heading"));

  const field = async (n: number, set: ComponentSetNode, variant: Record<string, string>, props: Record<string, string | boolean>) => {
    await marker(p, card, n);
    const inst = variantOf(set, variant).createInstance();
    card.appendChild(inst);
    fill(inst);
    setProps(inst, props);
  };
  await field(1, lib.textInput, { State: "default", Content: "value" },
    { Label: "Name", Value: "Quarterly review", "Show helper": false });
  await field(2, lib.select, { State: "default", Content: "placeholder" },
    { Label: "Category", Placeholder: "Select a category", "Show helper": false });
  await field(3, lib.textInput, { State: "error-focus", Content: "value" },
    { Label: "Amount", Value: "0.00", Helper: "Enter an amount greater than 0." });
  await field(4, lib.textInput, { State: "warning", Content: "value" },
    { Label: "Reference", Value: "REF-0042", Helper: "Matches an existing reference. Check before saving." });
  await marker(p, card, 5);
  const box = variantOf(lib.checkbox, { Checked: "on", State: "default" }).createInstance();
  card.appendChild(box);
  setProps(box, { Label: "Notify the owner", "Show label": true });
  await marker(p, card, 6);
  const actions = frame("Actions", { direction: "HORIZONTAL", gap: space(kit, "space/8"), justify: "MAX" });
  card.appendChild(actions);
  fill(actions);
  for (const [kind, label] of [["secondary", "Cancel"], ["primary", "Save"]]) {
    const b = variantOf(lib.button, { Kind: kind, Size: "md", State: "default" }).createInstance();
    actions.appendChild(b);
    setProps(b, { Label: label });
  }
}

// ------------------------------------------------------------ 3. Loading, empty, and error states

async function dataStates(kit: Kit, lib: Library, p: Pattern, { marker, stepLabel }: PatternsScaffold) {
  // Each block is named after its step's label.
  const block = async (n: number, body: (holder: FrameNode) => Promise<void>) => {
    const label = stepLabel(p, n);
    await marker(p, p.canvas, n);
    const grid = frame(label, { stroke: color(kit, "border/default") });
    p.canvas.appendChild(grid);
    grid.appendChild(headerRow(kit, lib));
    await body(grid);
    return grid;
  };

  const loadingRow = frame("Loading", { direction: "HORIZONTAL", gap: space(kit, "space/16"), align: "MIN" });
  await block(1, async (grid) => {
    for (let i = 0; i < 4; i++) {
      const row = lib.skeletonRow.createInstance();
      grid.appendChild(row);
      if (i === 0) setProps(row, { "Show label": true });
    }
  });
  // The summary metric's loading state, shown alongside the loading grid.
  const loadingGrid = p.canvas.children[p.canvas.children.length - 1] as FrameNode;
  p.canvas.insertChild(p.canvas.children.indexOf(loadingGrid), loadingRow);
  loadingRow.appendChild(loadingGrid);
  const metric = variantOf(lib.summaryMetric, { Status: "normal", State: "loading" }).createInstance();
  loadingRow.appendChild(metric);
  setProps(metric, { Label: "Total amount" });

  await block(2, async (grid) => {
    grid.appendChild(variantOf(lib.emptyState, { Tone: "neutral" }).createInstance());
  });
  await block(3, async (grid) => {
    const err = variantOf(lib.emptyState, { Tone: "critical" }).createInstance();
    grid.appendChild(err);
    const action = nested(err, "Action");
    if (action) setProps(action, { Label: "Retry" });
  });
}

// ------------------------------------------------------------ Bulk action bar

const BAR_WIDTH = 800;

async function bulkBar(kit: Kit, lib: Library, p: Pattern, { marker }: PatternsScaffold) {
  /**
   * A bar instance with a real verb on its primary action; `primaryState` disables it. Wider than the generic
   * grid, so the hint and every action fit on one line.
   */
  const bar = (props: Record<string, string | boolean>, primaryState = "default") => {
    const inst = lib.bulkActionBar.createInstance();
    p.canvas.appendChild(inst);
    inst.resize(BAR_WIDTH, inst.height);
    setProps(inst, props);
    const primary = nested(inst, "Primary");
    if (primary) setProps(primary, { Label: "Approve", State: primaryState });
    return inst;
  };
  await marker(p, p.canvas, 1);
  bar({ Count: "2 selected", "Select all": "Select all 120 matching" });
  await marker(p, p.canvas, 2);
  bar({ Count: "All 120 matching selected", "Show select all": false });
  await marker(p, p.canvas, 3);
  bar({ Count: "2 selected", "Select all": "Select all 120 matching", Hint: "No flagged items selected", "Show hint": true }, "disabled");
  await marker(p, p.canvas, 4);
  p.canvas.appendChild(await text(kit, "No checkboxes and no bar: there is nothing to select.", "Body", "text/secondary"));
}

// ------------------------------------------------------------ Filter panel and chips

const FILTER_FIELDS: FilterField[] = [
  { label: "Status", kind: "select", placeholder: "Any status" },
  { label: "Owner", kind: "select", placeholder: "Any owner" },
  { label: "Amount", kind: "text", placeholder: "e.g. > 1,000" },
  { label: "Updated", kind: "text", placeholder: "e.g. last 7 days" },
];

/** A fixed-width holder for a toolbar, which fills its parent. */
function toolbarHolder(parent: FrameNode, name: string): FrameNode {
  const holder = frame(name, { width: 640 });
  parent.appendChild(holder);
  return holder;
}

async function filterChips(kit: Kit, lib: Library, p: Pattern, { marker }: PatternsScaffold) {
  const screen = frame("Screen", { direction: "HORIZONTAL", gap: space(kit, "space/16") });
  p.canvas.appendChild(screen);
  const left = frame("Panel", { gap: space(kit, "space/8") });
  screen.appendChild(left);
  await marker(p, left, 1);
  await filterPanel(kit, lib, left, 1, "Filter items", FILTER_FIELDS, { Status: "Open", Owner: "Team A" }, 240);
  const right = frame("Applied filters", { gap: space(kit, "space/8") });
  screen.appendChild(right);
  await marker(p, right, 2);
  // The toolbar hugs its content here, so the composition is only as wide as what it shows.
  await toolbar(kit, lib, right, 1, "All items · edited", ["Status is Open", "Owner is Team A"], true);
}

// ------------------------------------------------------------ Saved views

const VIEW_GROUPS: ViewGroup[] = [
  {
    heading: "Predefined",
    views: [
      { name: "All items", filter: "No filters" },
      { name: "Open items", filter: "Status is Open" },
      { name: "Flagged", filter: "Status is Flagged · adds Reason column" },
    ],
  },
  { heading: "Saved by me", views: [{ name: "Team A, large", filter: "Owner is Team A · Amount ≥ 10,000", selected: true }] },
];

async function savedViews(kit: Kit, lib: Library, p: Pattern, { marker }: PatternsScaffold) {
  await marker(p, p.canvas, 1);
  const trigger = frame("Trigger", { direction: "HORIZONTAL", align: "CENTER", gap: space(kit, "space/8") });
  p.canvas.appendChild(trigger);
  trigger.appendChild(await text(kit, "View", "Label", "text/secondary"));
  const select = variantOf(lib.select, { State: "focus", Content: "value" }).createInstance();
  trigger.appendChild(select);
  setSize(select, 200, select.height);
  setProps(select, { Label: "View", Value: "Team A, large", "Show label": false, "Show helper": false });
  viewMenu(kit, lib, p.canvas, VIEW_GROUPS, DESCRIPTION_MENU_WIDTH + 80);
  await marker(p, p.canvas, 2);
  await toolbar(kit, lib, toolbarHolder(p.canvas, "Edited view"), 0, "Open items · edited", ["Status is Open", "Owner is Team A"], true);
  await marker(p, p.canvas, 3);
  await toolbar(kit, lib, toolbarHolder(p.canvas, "Unchanged view"), 0, "Open items", ["Status is Open"], false);
}

// ------------------------------------------------------------ Status chips

const STATUS_COLUMN_WIDTH = 120;
const STATUS_SAMPLES: [string, string][] = [
  ["Active", "positive"], ["Pending", "info"], ["Flagged", "warning"], ["Blocked", "critical"], ["Draft", "neutral"],
];

async function statusChips(kit: Kit, lib: Library, p: Pattern, { marker }: PatternsScaffold) {
  await marker(p, p.canvas, 1);
  const tones = frame("Tones", { direction: "HORIZONTAL", align: "CENTER", gap: space(kit, "space/12") });
  p.canvas.appendChild(tones);
  for (const [label, tone] of STATUS_SAMPLES) {
    const chip = variantOf(lib.chip, { Tone: tone }).createInstance();
    tones.appendChild(chip);
    setProps(chip, { Label: label });
  }
  await marker(p, p.canvas, 2);
  // A plain Status column: a header cell and one chip cell per state, with nothing else competing for attention.
  const column = frame("Status column", { stroke: color(kit, "border/default") });
  p.canvas.appendChild(column);
  const head = variantOf(lib.headerCell, { Sort: "none", Align: "left", State: "default" }).createInstance();
  column.appendChild(head);
  setSize(head, STATUS_COLUMN_WIDTH, density(kit, "row/height"));
  setProps(head, { Label: "Status" });
  for (const [label, tone] of STATUS_SAMPLES) {
    const cell = variantOf(lib.bodyCell, { Type: "chip", State: "default" }).createInstance();
    column.appendChild(cell);
    setSize(cell, STATUS_COLUMN_WIDTH, density(kit, "row/height"));
    const chip = nested(cell, "Chip");
    if (chip) setProps(chip, { Tone: tone, Label: label });
  }
  await marker(p, p.canvas, 3);
  const long = variantOf(lib.chip, { Tone: "info" }).createInstance();
  p.canvas.appendChild(long);
  setProps(long, { Label: "Awaiting secondary review by the operations team" });
}

// ------------------------------------------------------------ Warning and exception cells

async function flaggedCells(kit: Kit, lib: Library, p: Pattern, { marker }: PatternsScaffold) {
  const flagWidth = numericColumnWidth("21.0%", { icon: true });
  const cell = (type: string, state: string, value: string, width = flagWidth) => {
    const c = variantOf(lib.bodyCell, { Type: type, State: state }).createInstance();
    setProps(c, { Value: value });
    setSize(c, width, density(kit, "row/height"));
    return c;
  };
  const row = (name: string, cells: InstanceNode[]) => {
    const r = frame(name, { direction: "HORIZONTAL", gap: space(kit, "space/16") });
    p.canvas.appendChild(r);
    for (const c of cells) r.appendChild(c);
  };
  await marker(p, p.canvas, 1);
  row("States", [cell("numeric", "default", "18.5%"), cell("numeric", "warning", "21.0%"), cell("numeric", "error", "26.4%")]);
  await marker(p, p.canvas, 2);
  row("Focus", [cell("numeric", "warning-focus", "21.0%"), cell("numeric", "error-focus", "26.4%")]);
  await marker(p, p.canvas, 3);
  const reason = frame("Reason", { direction: "HORIZONTAL" });
  p.canvas.appendChild(reason);
  reason.appendChild(cell("numeric", "warning", "21.0%"));
  reason.appendChild(cell("text", "default", "Above the 20% limit", 200));
}

// ------------------------------------------------------------ Confirmation dialog

async function confirmation(kit: Kit, lib: Library, p: Pattern, { marker }: PatternsScaffold) {
  const dialog = async (parent: FrameNode, title: string, body: string, primary: string, kind: string) => {
    const d = lib.dialog.createInstance();
    parent.appendChild(d);
    setProps(d, { Title: title, "Show close": true });
    const action = nested(d, "Primary");
    if (action) setProps(action, { Kind: kind, Label: primary });
    const content = dialogBody(d);
    if (content) await para(kit, content, body, "Body", "text/primary"); // wraps at the dialog's width
    return d;
  };
  await marker(p, p.canvas, 1);
  await dialog(p.canvas, "Delete 2 items?", "This can't be undone.", "Delete 2 items", "danger");
  await marker(p, p.canvas, 2);
  await dialog(p.canvas, "Archive all 120 matching items?", "This includes items on other pages. You can restore them from the archive.", "Archive 120 items", "primary");

  // 3. The dialog in place: over the screen it was opened from, with the screen dimmed by surface/scrim.
  await marker(p, p.canvas, 3);
  const screen = frame("Screen behind the dialog", {
    gap: space(kit, "space/12"),
    padding: space(kit, "space/16"),
    fill: color(kit, "surface/background"),
    stroke: color(kit, "border/default"),
    radius: space(kit, "radius/sm"),
    clip: true,
  });
  p.canvas.appendChild(screen);
  screen.appendChild(lib.bulkActionBar.createInstance());
  screen.appendChild(lib.exampleGrid.createInstance());
  screen.appendChild(lib.pagination.createInstance());
  // The scrim and the dialog sit above the screen's layout, so they are positioned absolutely.
  const scrim = rect("Scrim", screen.width, screen.height);
  bindFill(scrim, color(kit, "surface/scrim"));
  screen.appendChild(scrim);
  scrim.layoutPositioning = "ABSOLUTE";
  scrim.x = 0;
  scrim.y = 0;
  scrim.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
  const over = await dialog(screen, "Delete 2 items?", "This can't be undone.", "Delete 2 items", "danger");
  over.layoutPositioning = "ABSOLUTE";
  over.x = Math.round((screen.width - over.width) / 2);
  over.y = Math.round((screen.height - over.height) / 2);
  over.constraints = { horizontal: "CENTER", vertical: "CENTER" };
}

/** The patterns, in page order: each pattern's words from definitions/guidelines.ts and the composition built here. */
export function buildPatterns(kit: Kit, page: PageNode, lib: Library): Promise<FrameNode> {
  return buildPatternsPage(kit, page, content.patterns, [
    { doc: patternDoc("Filters, grid, and bulk actions"), draw: (p, s) => filtersGrid(kit, lib, p, s) },
    { doc: patternDoc("Bulk action bar"), draw: (p, s) => bulkBar(kit, lib, p, s) },
    { doc: patternDoc("Filter panel and chips"), draw: (p, s) => filterChips(kit, lib, p, s) },
    { doc: patternDoc("Saved views"), draw: (p, s) => savedViews(kit, lib, p, s) },
    { doc: patternDoc("Status chips"), draw: (p, s) => statusChips(kit, lib, p, s) },
    { doc: patternDoc("Warning and exception cells"), draw: (p, s) => flaggedCells(kit, lib, p, s) },
    { doc: patternDoc("Confirmation dialog"), draw: (p, s) => confirmation(kit, lib, p, s) },
    { doc: patternDoc("Form layout"), draw: (p, s) => formLayout(kit, lib, p, s) },
    { doc: patternDoc("Loading, empty, and error states"), draw: (p, s) => dataStates(kit, lib, p, s) },
  ]);
}
