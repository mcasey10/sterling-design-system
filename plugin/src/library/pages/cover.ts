// Cover page: Foundry's builder (@mcasey10/foundry/plugin/library/pages/cover.ts) draws one 1920 × 960 frame with
// Sterling's name, tagline, and version and an author credit, pinned to the Dark color mode and set as the file's
// thumbnail, with Sterling's words and sizes (content/figma.ts). Sterling's own part is the montage of live components
// beside them (summary metrics, bulk action bar, data grid, pagination). Rebuilt on each run (at the same position).

import { buildCover as buildCoverPage } from "@mcasey10/foundry/plugin/library/pages/cover";
import { Kit, color, space, frame } from "@mcasey10/foundry/plugin/core/helpers";
import { variantOf, setProps, nested } from "@mcasey10/foundry/plugin/core/ensure";
import type { Library } from "./componentsPage";
import content from "../../../../content/figma";

/** Components in the montage are shown larger than life, so they read at thumbnail size. */
const MONTAGE_SCALE = 1.25;
/** Neutral placeholder metrics for the montage: label, value, detail. */
const METRICS: [string, string, string][] = [
  ["Open items", "1,204", "Across 14 owners"],
  ["Total amount", "$12.35B", "Full value: $12,348,206,417.63"],
  ["Flagged", "37", "3% of open items"],
];

/**
 * Right: a montage of live components on a panel — summary metrics, then a bulk action bar, data grid, and
 * pagination.
 */
async function montage(kit: Kit, root: FrameNode, lib: Library) {
  const montage = frame("Montage", {
    gap: space(kit, "space/24"),
    padding: space(kit, "space/32"),
    fill: color(kit, "surface/panel"),
    stroke: color(kit, "border/default"),
    radius: space(kit, "radius/md"),
  });
  root.appendChild(montage);
  const metrics = frame("Metrics", { direction: "HORIZONTAL", gap: space(kit, "space/24") });
  montage.appendChild(metrics);
  // The three metrics share the grid's width, so the panel's right edge is one clean line.
  const metricWidth = (lib.exampleGrid.width * MONTAGE_SCALE - 24 * (METRICS.length - 1)) / METRICS.length;
  for (const [label, value, detail] of METRICS) {
    const metric = variantOf(lib.summaryMetric, { Status: "normal", State: "default" }).createInstance();
    metrics.appendChild(metric);
    setProps(metric, { Label: label, "Show progress": false });
    for (const [layer, chars] of [["Value", value], ["Detail", detail]]) {
      const t = metric.findOne((n) => n.type === "TEXT" && n.name === layer) as TextNode | null;
      if (!t) continue;
      await figma.loadFontAsync(t.fontName as FontName);
      t.characters = chars;
    }
    metric.scaleFactor = MONTAGE_SCALE;
    metric.resize(metricWidth, metric.height);
  }
  for (const main of [lib.bulkActionBar, lib.exampleGrid, lib.pagination]) {
    const inst = main.createInstance();
    montage.appendChild(inst);
    // The bar's primary action gets a real verb here; in the library it stays a placeholder.
    const primary = main === lib.bulkActionBar ? nested(inst, "Primary") : undefined;
    if (primary) setProps(primary, { Label: "Approve" });
    inst.scaleFactor = MONTAGE_SCALE;
  }
}

export function buildCover(kit: Kit, page: PageNode, lib: Library): Promise<FrameNode> {
  return buildCoverPage(kit, page, content.cover, { montage: (kit, root) => montage(kit, root, lib) });
}
