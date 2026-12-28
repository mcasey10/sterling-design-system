// Components page. Unlike Foundations, nothing here is deleted and redrawn: the page
// frame, sections, and component sets are matched by name and updated in place so
// instances used elsewhere stay linked and keep their overrides. Foundry's scaffold
// (@mcasey10/foundry/plugin/library/pages/components.ts) draws the page frame, its header, each section's title and
// description (content/figma.ts), and each component's usage note from docRegistry.ts; Sterling builds its components
// into the sections, in order, and adds the Edge cases section.

import { Kit, space, frame, text, setSize, density } from "@mcasey10/foundry/plugin/core/helpers";
import { buildComponentsPage as buildComponentsScaffold, type ComponentsScaffold } from "@mcasey10/foundry/plugin/library/pages/components";
import { numericColumnWidth } from "../../../../definitions/grid";
import { ensureFrame, ensureComponentSet, variantOf, setProps } from "@mcasey10/foundry/plugin/core/ensure";
import { buildIcons, IconIndex } from "@mcasey10/foundry/plugin/library/icons";
import { buttonSpec } from "../components/button";
import { statusChipSpec } from "../components/statusChip";
import { checkboxSpec } from "../components/checkbox";
import {
  headerCellSpec, bodyCellSpec, rowSpec, buildGrid, buildPagination, buildSkeletonRow, emptyStateSpec, GENERIC_DATA, gridWidth,
} from "../components/grid";
import { iconButtonSpec } from "../components/iconButton";
import { sideChipSpec } from "../components/sideChip";
import { optionSpec, buildMenu, optionDescriptionSpec, buildMenuHeading } from "../components/menu";
import { linkSpec } from "../components/link";
import { buildDialog } from "../components/dialog";
import { tabSpec } from "../components/tabs";
import { buildBulkActionBar, GENERIC_BAR } from "../components/bulkActionBar";
import { filterChipSpec } from "../components/filterChip";
import { summaryMetricSpec } from "../components/summaryMetric";
import { textInputSpec, selectSpec } from "../components/inputs";
import { describe } from "../../../../definitions/docRegistry";
import content from "../../../../content/figma";

interface EdgeSets {
  headerCell: ComponentSetNode;
  checkbox: ComponentSetNode;
  button: ComponentSetNode;
  chip: ComponentSetNode;
  filterChip: ComponentSetNode;
  tab: ComponentSetNode;
  bodyCell: ComponentSetNode;
  textInput: ComponentSetNode;
  select: ComponentSetNode;
  summaryMetric: ComponentSetNode;
}

async function setLayerText(inst: InstanceNode, layer: string, chars: string) {
  const t = inst.findOne((n) => n.type === "TEXT" && n.name === layer) as TextNode | null;
  if (!t || t.characters === chars) return;
  await figma.loadFontAsync(t.fontName as FontName);
  t.characters = chars;
}

/**
 * Edge-case test instances: long labels, long / negative / large / empty values. They show the
 * truncation and max-width rules working. Rebuilt each run (instances only, nothing references them).
 */
async function buildEdgeCases(kit: Kit, scaffold: ComponentsScaffold, index: number, sets: EdgeSets) {
  const section = await scaffold.section(index, "Edge cases");
  for (const c of [...section.children]) if (c.name === "Cases") c.remove();
  const cases = frame("Cases", { gap: space(kit, "space/16") });
  section.appendChild(cases);
  const row = async (title: string) => {
    const r = frame(title, { gap: space(kit, "space/8") });
    cases.appendChild(r);
    r.appendChild(await text(kit, title, "Label", "text/secondary"));
    const items = frame("Items", { direction: "HORIZONTAL", align: "CENTER", gap: space(kit, "space/16") });
    r.appendChild(items);
    return items;
  };

  const labels = await row("Long labels");
  const btn = variantOf(sets.button, { Kind: "primary", Size: "md", State: "default" }).createInstance();
  labels.appendChild(btn);
  setProps(btn, { Label: "Apply changes to all selected items" });
  const chip = variantOf(sets.chip, { Tone: "info" }).createInstance();
  labels.appendChild(chip);
  setProps(chip, { Label: "Awaiting counterparty confirmation" });
  const filterChip = variantOf(sets.filterChip, { State: "default" }).createInstance();
  labels.appendChild(filterChip);
  setProps(filterChip, { Label: "Owner: Operations and Settlement Team (West region)" });
  const tab = variantOf(sets.tab, { State: "default" }).createInstance();
  labels.appendChild(tab);
  setProps(tab, { Label: "Items awaiting secondary review", Count: "1,204" });
  const box = variantOf(sets.checkbox, { Checked: "on", State: "default" }).createInstance();
  labels.appendChild(box);
  setProps(box, { Label: "Include items from archived accounts", "Show label": true });

  const header = await row("Header cells: long labels truncate at the cell width (200px); the sort icon sits at the cell edge");
  for (const align of ["left", "right"]) {
    const headCell = variantOf(sets.headerCell, { Sort: "asc", Align: align, State: "default" }).createInstance();
    header.appendChild(headCell);
    setSize(headCell, 200, density(kit, "row/height"));
    setProps(headCell, { Label: align === "left" ? "Average days since last review" : "Average outstanding balance" });
  }

  // Each sample gets a caption so the rule it shows is explicit.
  const sample = async (parent: FrameNode, caption: string, node: SceneNode) => {
    const f = frame(caption, { gap: space(kit, "space/4") });
    parent.appendChild(f);
    f.appendChild(await text(kit, caption, "Caption", "text/secondary"));
    f.appendChild(node);
  };
  const cell = (type: string, state: string, value: string, width = 120) => {
    const c = variantOf(sets.bodyCell, { Type: type, State: state }).createInstance();
    setProps(c, { Value: value });
    setSize(c, width, density(kit, "row/height"));
    return c;
  };

  const texts = await row("Text cells truncate");
  texts.counterAxisAlignItems = "MIN";
  await sample(texts, "Long text (120)", cell("text", "default", "Item with a very long descriptive name"));
  await sample(texts, "Empty value", cell("text", "default", "—"));

  const numbers = await row("Numeric cells never truncate — size the column: width = characters × 7.5 + 24, rounded up to 8");
  numbers.counterAxisAlignItems = "MIN";
  const large = "12,345,678,901.25";
  await sample(numbers, "Negative (fits 120)", cell("numeric", "default", "-1,250,000.00"));
  await sample(numbers, `Large in 120 — don't: digits spill out`, cell("numeric", "default", large));
  await sample(numbers, `Large, column sized by rule (${numericColumnWidth(large)})`, cell("numeric", "default", large, numericColumnWidth(large)));
  await sample(numbers, "Warning, icon stays next to the number", cell("numeric", "warning", "-35.00"));

  const deltas = await row("Gain and loss cells: ▲ / ▼ plus the sign, never color alone; flagged cells use the -strong ink");
  deltas.counterAxisAlignItems = "MIN";
  await sample(deltas, "Gain", cell("gain", "default", "+1.25%"));
  await sample(deltas, "Loss", cell("loss", "default", "−0.80%"));
  await sample(deltas, "Large loss, column sized by rule", cell("loss", "default", "−1,250,000.00", numericColumnWidth("−1,250,000.00", { icon: true })));
  await sample(deltas, "Loss with error-focus", cell("loss", "error-focus", "−12.40%"));

  const inputs = await row("Inputs: long values");
  inputs.counterAxisAlignItems = "MIN";
  const textInput = variantOf(sets.textInput, { State: "default", Content: "value" }).createInstance();
  inputs.appendChild(textInput);
  setProps(textInput, { Label: "Reference", Value: "A value much longer than the field can show", "Show helper": false });
  const selectInput = variantOf(sets.select, { State: "default", Content: "value" }).createInstance();
  inputs.appendChild(selectInput);
  setProps(selectInput, { Label: "Category", Value: "An option with a very long name", "Show helper": false });
  const emptyInput = variantOf(sets.textInput, { State: "default", Content: "placeholder" }).createInstance();
  inputs.appendChild(emptyInput);
  setProps(emptyInput, { Label: "Search", Placeholder: "Search by ID, name, or a long description", "Show helper": false });

  const metrics = await row("Summary metric: the value never truncates — use compact notation, full value in Detail");
  metrics.counterAxisAlignItems = "MIN";
  const bigMetric = variantOf(sets.summaryMetric, { Status: "normal", State: "default" }).createInstance();
  metrics.appendChild(bigMetric);
  setProps(bigMetric, { Label: "Total amount across all open items" });
  await setLayerText(bigMetric, "Value", "$12.35B");
  await setLayerText(bigMetric, "Detail", "Full value: $12,345,678,901.25");
  const negative = variantOf(sets.summaryMetric, { Status: "normal", State: "default" }).createInstance();
  metrics.appendChild(negative);
  setProps(negative, { Label: "Change since last period", "Show progress": false });
  await setLayerText(negative, "Value", "−3.2%");
  await setLayerText(negative, "Detail", "▼ Down from 4.1%");
  const loadingMetric = variantOf(sets.summaryMetric, { Status: "normal", State: "loading" }).createInstance();
  metrics.appendChild(loadingMetric);
  setProps(loadingMetric, { Label: "Total amount across all open items" });
}

/** Reusable components that the Template and example pages instance or build on. */
export interface Library {
  icons: IconIndex;
  button: ComponentSetNode;
  chip: ComponentSetNode;
  checkbox: ComponentSetNode;
  headerCell: ComponentSetNode;
  bodyCell: ComponentSetNode;
  row: ComponentSetNode;
  filterChip: ComponentSetNode;
  summaryMetric: ComponentSetNode;
  textInput: ComponentSetNode;
  select: ComponentSetNode;
  bulkActionBar: ComponentNode;
  exampleGrid: ComponentNode;
  pagination: ComponentNode;
  tab: ComponentSetNode;
  iconButton: ComponentSetNode;
  sideChip: ComponentSetNode;
  option: ComponentSetNode;
  menu: ComponentNode;
  skeletonRow: ComponentNode;
  emptyState: ComponentSetNode;
  link: ComponentSetNode;
  optionDescription: ComponentSetNode;
  menuHeading: ComponentNode;
  dialog: ComponentNode;
}

/** Sterling's sections and components, in order. Each component is followed by its usage note. */
async function buildSections(kit: Kit, page: PageNode, scaffold: ComponentsScaffold): Promise<Library> {
  // Icons first: the other components instance them.
  const iconSection = await scaffold.section(1, "Icons");
  const grid = ensureFrame(iconSection, "Icons/Grid", { direction: "HORIZONTAL", gap: space(kit, "space/24"), wrap: true, width: 960 }, 1);
  const icons = await buildIcons(kit, page, grid);
  await scaffold.usage(iconSection, 2, "Icon/*");

  // Each component is followed by its usage note (use / don't use, link to the full guidance; plus details
  // in sections with several components, added by Foundry's scaffold).
  const buttonSection = await scaffold.section(2, "Button");
  const button = await ensureComponentSet(kit, page, buttonSection, 1, buttonSpec(kit, icons));
  await scaffold.usage(buttonSection, 2, button.name);
  const iconButtonSection = await scaffold.section(3, "Icon button");
  const iconButton = await ensureComponentSet(kit, page, iconButtonSection, 1, iconButtonSpec(kit, icons));
  await scaffold.usage(iconButtonSection, 2, iconButton.name);
  const linkSection = await scaffold.section(4, "Link");
  const link = await ensureComponentSet(kit, page, linkSection, 1, linkSpec(kit));
  await scaffold.usage(linkSection, 2, link.name);
  const chipSection = await scaffold.section(5, "Status chip");
  const chip = await ensureComponentSet(kit, page, chipSection, 1, statusChipSpec(kit, icons));
  await scaffold.usage(chipSection, 2, chip.name);
  const sideChipSection = await scaffold.section(6, "Side chip");
  const sideChip = await ensureComponentSet(kit, page, sideChipSection, 1, sideChipSpec(kit));
  await scaffold.usage(sideChipSection, 2, sideChip.name);
  const checkboxSection = await scaffold.section(7, "Checkbox");
  const checkbox = await ensureComponentSet(kit, page, checkboxSection, 1, checkboxSpec(kit, icons));
  await scaffold.usage(checkboxSection, 2, checkbox.name);

  // Data grid: cells first, then a generic row and grid built from them. Worked examples
  // build their own rows and grids from the same cells (see src/example/).
  const gridSection = await scaffold.section(8, "Data grid");
  const deps = { icons, chip, checkbox };
  const headerCell = await ensureComponentSet(kit, page, gridSection, 1, headerCellSpec(kit, deps));
  await scaffold.usage(gridSection, 2, headerCell.name);
  const bodyCell = await ensureComponentSet(kit, page, gridSection, 3, bodyCellSpec(kit, deps));
  await scaffold.usage(gridSection, 4, bodyCell.name);
  const row = await ensureComponentSet(kit, page, gridSection, 5, rowSpec(kit, bodyCell, {
    name: "Grid/Row",
    description: describe("Grid/Row"),
    data: GENERIC_DATA,
  }));
  await scaffold.usage(gridSection, 6, row.name);
  const exampleGrid = await buildGrid(kit, page, gridSection, 7, { header: headerCell, row, checkbox }, {
    name: "Grid/Data grid",
    description: describe("Grid/Data grid"),
    data: GENERIC_DATA,
  });
  await scaffold.usage(gridSection, 8, exampleGrid.name);
  const width = gridWidth(GENERIC_DATA);
  const pagination = await buildPagination(kit, page, gridSection, 9, button, width);
  await scaffold.usage(gridSection, 10, pagination.name);
  const skeletonRow = await buildSkeletonRow(kit, page, gridSection, 11, GENERIC_DATA);
  await scaffold.usage(gridSection, 12, skeletonRow.name);
  const emptyState = await ensureComponentSet(kit, page, gridSection, 13, emptyStateSpec(kit, { icons, button }, width));
  await scaffold.usage(gridSection, 14, emptyState.name);

  const bulkSection = await scaffold.section(9, "Bulk action bar");
  const bulkActionBar = await buildBulkActionBar(kit, page, bulkSection, 1, { button, icons }, width, GENERIC_BAR);
  await scaffold.usage(bulkSection, 2, bulkActionBar.name);
  const filterChipSection = await scaffold.section(10, "Filter chip");
  const filterChip = await ensureComponentSet(kit, page, filterChipSection, 1, filterChipSpec(kit, icons));
  await scaffold.usage(filterChipSection, 2, filterChip.name);
  const summarySection = await scaffold.section(11, "Summary metric");
  const summaryMetric = await ensureComponentSet(kit, page, summarySection, 1, summaryMetricSpec(kit, icons));
  await scaffold.usage(summarySection, 2, summaryMetric.name);
  const inputs = await scaffold.section(12, "Inputs");
  const textInput = await ensureComponentSet(kit, page, inputs, 1, textInputSpec(kit, icons));
  await scaffold.usage(inputs, 2, textInput.name);
  const option = await ensureComponentSet(kit, page, inputs, 3, optionSpec(kit, icons));
  await scaffold.usage(inputs, 4, option.name);
  const menu = await buildMenu(kit, page, inputs, 5, option);
  await scaffold.usage(inputs, 6, menu.name);
  const select = await ensureComponentSet(kit, page, inputs, 7, selectSpec(kit, icons, menu));
  await scaffold.usage(inputs, 8, select.name);
  const optionDescription = await ensureComponentSet(kit, page, inputs, 9, optionDescriptionSpec(kit, icons));
  await scaffold.usage(inputs, 10, optionDescription.name);
  const menuHeading = await buildMenuHeading(kit, page, inputs, 11);
  await scaffold.usage(inputs, 12, menuHeading.name);
  const tabSection = await scaffold.section(13, "Tabs");
  const tab = await ensureComponentSet(kit, page, tabSection, 1, tabSpec(kit));
  await scaffold.usage(tabSection, 2, tab.name);

  const dialogSection = await scaffold.section(14, "Dialog");
  const dialog = await buildDialog(kit, page, dialogSection, 1, { button, iconButton, icons });
  await scaffold.usage(dialogSection, 2, dialog.name);

  return {
    icons, button, chip, checkbox, headerCell, bodyCell, row, filterChip, summaryMetric, textInput, select,
    bulkActionBar, exampleGrid, pagination, tab, iconButton, sideChip, option, menu, skeletonRow, emptyState,
    link, optionDescription, menuHeading, dialog,
  };
}

export async function buildComponentsPage(kit: Kit, page: PageNode): Promise<{ root: FrameNode; lib: Library }> {
  const { root, built } = await buildComponentsScaffold(kit, page, content.components, {
    sections: (scaffold) => buildSections(kit, page, scaffold),
    // After each usage note has its details line.
    after: (scaffold, lib) => buildEdgeCases(kit, scaffold, 15, lib),
  });
  return { root, lib: built };
}
