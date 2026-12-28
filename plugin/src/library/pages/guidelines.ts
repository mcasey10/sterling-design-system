// Guidelines page: Sterling's design principles and rules — accessibility, data display, naming,
// states, color, icons, and component usage — with do / don't pairs built from Sterling instances. Domain-neutral.
// The text of each section comes from definitions/guidelines.ts; this file builds the examples. Foundry's scaffold
// (@mcasey10/foundry/plugin/library/pages/guidelines.ts) draws the page, each section's panel, the do / don't pairs,
// the "Related" rows, and Component usage (one entry per component in docRegistry.ts), with the page's words from
// content/figma.ts. Documentation only, so it is rebuilt on each run (at the same position). Each section is a frame
// named "Guideline/<section>"; each component's documentation link opens its "Component/<name>" entry
// under Component usage (library/docLinks.ts).

import { Kit, color, space, frame, text, setSize, density, bindFill } from "@mcasey10/foundry/plugin/core/helpers";
import { buildGuidelines as buildGuidelinesPage, type GuidelinesScaffold } from "@mcasey10/foundry/plugin/library/pages/guidelines";
import { definitions, docTable } from "@mcasey10/foundry/plugin/core/docBlocks";
import { variantOf, setProps } from "@mcasey10/foundry/plugin/core/ensure";
import type { Library } from "./componentsPage";
import { ICON_DOC } from "../../../../definitions/docRegistry";
import { guideline } from "../../../../definitions/guidelines";
import content from "../../../../content/figma";

/** A small row of grid cells, so do / don't examples look like the real thing. */
function cells(kit: Kit, lib: Library, name: string, type: string, values: string[], width = 120): FrameNode {
  const col = frame(name, {});
  for (const v of values) {
    const c = variantOf(lib.bodyCell, { Type: type, State: "default" }).createInstance();
    col.appendChild(c);
    setSize(c, width, density(kit, "row/height"));
    setProps(c, { Value: v });
  }
  return col;
}

/** Sterling's sections, in order, each with its rules and the do / don't examples built from Sterling instances. */
async function sections(kit: Kit, lib: Library, scaffold: GuidelinesScaffold) {
  // ---------------------------------------------------------------- Principles
  const principlesText = guideline("Principles");
  const principles = await scaffold.section(principlesText);
  if (principlesText.table) await docTable(kit, principles, "Principles table", principlesText.table.headers, principlesText.table.rows, [160, 420]);

  // ---------------------------------------------------------------- Accessibility
  const a11yText = guideline("Accessibility");
  const a11y = await scaffold.section(a11yText);
  await definitions(kit, a11y, a11yText.rules, 180);
  const colorOnly = cells(kit, lib, "Color only", "numeric", ["1.25%", "0.80%"]);
  const rows = colorOnly.children as InstanceNode[];
  for (const [i, inst] of rows.entries()) {
    const value = inst.findOne((n) => n.name === "Value" && n.type === "TEXT") as TextNode | null;
    if (value) bindFill(value, color(kit, i === 0 ? "finance/gain" : "finance/loss"));
  }
  const signed = frame("Glyph and sign", {});
  for (const [type, v] of [["gain", "+1.25%"], ["loss", "−0.80%"]]) {
    const c = variantOf(lib.bodyCell, { Type: type, State: "default" }).createInstance();
    signed.appendChild(c);
    setProps(c, { Value: v });
  }
  await scaffold.pair(a11y, a11yText, 0, signed, colorOnly);
  const labeled = variantOf(lib.textInput, { State: "default", Content: "value" }).createInstance();
  setProps(labeled, { Label: "Reference", Value: "REF-0042", "Show helper": false });
  const unlabeled = variantOf(lib.textInput, { State: "default", Content: "value" }).createInstance();
  setProps(unlabeled, { Label: "Reference", Value: "REF-0042", "Show label": false, "Show helper": false });
  await scaffold.pair(a11y, a11yText, 1, labeled, unlabeled);

  // ---------------------------------------------------------------- Data display
  const dataText = guideline("Data display");
  const data = await scaffold.section(dataText);
  await definitions(kit, data, dataText.rules, 180);
  await scaffold.pair(data, dataText, 0,
    cells(kit, lib, "Right aligned", "numeric", ["1,250.00", "84.50", "12,100.00"]),
    cells(kit, lib, "Left aligned", "text", ["1,250.00", "84.50", "12,100.00"]));
  await scaffold.pair(data, dataText, 1,
    cells(kit, lib, "Text truncates", "text", ["Item with a very long descriptive name"]),
    cells(kit, lib, "Number truncated", "text", ["12,345,678,901.25"]));

  // ---------------------------------------------------------------- Naming
  const namingText = guideline("Naming");
  const naming = await scaffold.section(namingText);
  await definitions(kit, naming, namingText.rules, 180);

  // ---------------------------------------------------------------- States
  const statesText = guideline("States");
  const states = await scaffold.section(statesText);
  await definitions(kit, states, statesText.rules, 180);

  // ---------------------------------------------------------------- Color
  const colorText = guideline("Color");
  const colorSection = await scaffold.section(colorText);
  await definitions(kit, colorSection, colorText.rules, 180);
  const danger = variantOf(lib.button, { Kind: "danger", Size: "md", State: "default" }).createInstance();
  setProps(danger, { Label: "Delete" });
  const sellColored = variantOf(lib.button, { Kind: "primary", Size: "md", State: "default" }).createInstance();
  setProps(sellColored, { Label: "Delete" });
  bindFill(sellColored, color(kit, "finance/sell"));
  await scaffold.pair(colorSection, colorText, 0, danger, sellColored);

  // ---------------------------------------------------------------- Icons
  const iconsText = guideline("Icons");
  const iconSection = await scaffold.section(iconsText);
  await definitions(kit, iconSection, iconsText.rules, 180);
  const iconRow = frame("Icon set", { direction: "HORIZONTAL", gap: space(kit, "space/16"), wrap: true });
  iconSection.appendChild(iconRow);
  iconRow.layoutSizingHorizontal = "FILL";
  for (const [name, icon] of lib.icons) {
    const cell = frame(name, { align: "CENTER", gap: space(kit, "space/4"), width: 88 });
    iconRow.appendChild(cell);
    cell.appendChild(icon.createInstance());
    cell.appendChild(await text(kit, name, "Caption", "text/secondary"));
  }
  await scaffold.related(iconSection, ICON_DOC.related);
}

export function buildGuidelines(kit: Kit, page: PageNode, lib: Library): Promise<FrameNode> {
  return buildGuidelinesPage(kit, page, content.guidelines, { icons: lib.icons, sections: (scaffold) => sections(kit, lib, scaffold) });
}
