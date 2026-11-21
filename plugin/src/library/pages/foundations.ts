// Foundations page: Foundry's builder (@mcasey10/foundry/plugin/library/pages/foundations.ts) draws the color swatches
// (every Color mode side by side), primitive ramps, type specimens, spacing/size/radius scales and density modes from
// the tokens, with Sterling's words (content/figma.ts). Sterling's own part is the sample in each Density mode's panel:
// a small grid and a control, bound to the Density variables, so switching a frame's mode resizes them.

import { buildFoundations as buildFoundationsPage } from "@mcasey10/foundry/plugin/library/pages/foundations";
import { Kit, color, space, density, frame, append, text, rect, bindFill, bindStroke, bindRadius, setNum } from "@mcasey10/foundry/plugin/core/helpers";
import content from "../../../../content/figma";

// ---------------------------------------------------------------- Density sample

const SAMPLE_ROWS = [
  ["ID", "Name", "Amount"],
  ["ID-0001", "Item one", "1,250.00"],
  ["ID-0002", "Item two", "840.00"],
  ["ID-0003", "Item three", "2,100.00"],
];
const COL_WIDTHS = [104, 176, 112];

async function sampleRow(kit: Kit, cells: string[], header: boolean): Promise<FrameNode> {
  const row = frame(header ? "Row/Header" : "Row/Body", {
    direction: "HORIZONTAL",
    fill: color(kit, header ? "surface/background" : "surface/panel"),
    align: "CENTER",
  });
  bindStroke(row, color(kit, "border/default"), { bottom: 1 });
  row.counterAxisSizingMode = "FIXED";
  setNum(row, "height", density(kit, "row/height"));
  for (const [i, value] of cells.entries()) {
    const numeric = i === 2;
    const cell = frame(`Cell/${i}`, {
      direction: "HORIZONTAL",
      width: COL_WIDTHS[i],
      padding: { x: density(kit, "cell/padding-x"), y: density(kit, "cell/padding-y") },
      align: "CENTER",
    });
    cell.primaryAxisAlignItems = numeric ? "MAX" : "MIN";
    cell.appendChild(
      await text(kit, value, header ? "Label" : numeric ? "Numeric" : "Body", header ? "text/secondary" : "text/primary")
    );
    row.appendChild(cell);
    cell.layoutSizingVertical = "FILL";
  }
  return row;
}

/** The sample grid and control in a Density mode's panel. */
async function densitySample(kit: Kit, p: FrameNode, _mode: string): Promise<void> {
  const grid = frame("Sample grid", { stroke: color(kit, "border/default") });
  for (const [i, cells] of SAMPLE_ROWS.entries()) grid.appendChild(await sampleRow(kit, cells, i === 0));
  p.appendChild(grid);

  const control = frame("Sample control", {
    direction: "HORIZONTAL",
    gap: density(kit, "control/gap"),
    padding: { x: density(kit, "control/padding-x") },
    fill: color(kit, "surface/panel"),
    stroke: color(kit, "border/strong"),
    radius: space(kit, "radius/sm"),
    align: "CENTER",
  });
  control.counterAxisSizingMode = "FIXED";
  setNum(control, "height", density(kit, "control/height"));
  const icon = rect("Icon", 16, 16);
  bindFill(icon, color(kit, "text/secondary"));
  bindRadius(icon, space(kit, "radius/xs"));
  setNum(icon, "width", density(kit, "icon/size"));
  setNum(icon, "height", density(kit, "icon/size"));
  append(control, icon, await text(kit, "Select option", "Body"));
  p.appendChild(control);
}

// ---------------------------------------------------------------- Page

export function buildFoundations(kit: Kit, page: PageNode): Promise<FrameNode> {
  return buildFoundationsPage(kit, page, content.foundations, { modeSample: { density: densitySample } });
}
