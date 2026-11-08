// Sterling's rows of the library checks ("Build library"; @mcasey10/foundry/plugin/library/checks.ts runs them): its link text, the generic
// grid's layout, and the library pages whose instances can contain links. Plus the tabular-figures reminder, run
// after the Components page is drawn.

import type { LibraryChecks } from "@mcasey10/foundry/plugin/core/setup";
import type { Kit } from "@mcasey10/foundry/plugin/core/helpers";
import { warn } from "@mcasey10/foundry/plugin/core/log";
import { GENERIC_DATA, gridLayoutProblems } from "./components/grid";
import { ARCHITECTURE_PAGE, GUIDELINES_PAGE, PATTERNS_PAGE } from "./pages/names";

export const LIBRARY_CHECKS: LibraryChecks = {
  // Link text: component, layer, and the text style each variant must use (by variant name).
  linkText: [
    { component: "Controls/Link", layer: "Label", style: (variant) => (variant.includes("Size=md") ? "Body-link" : "Label-link") },
    { component: "Grid/BulkActionBar", layer: "Select all", style: () => "Body-link" },
  ],
  // In the generic grid, each right-aligned header label is flush with the values below it, and every numeric
  // cell's content fits its column.
  components: [
    { component: "Grid/Data grid", problems: (grid) => (grid.type === "COMPONENT" ? gridLayoutProblems(grid, GENERIC_DATA) : []) },
  ],
  // Library pages whose instances can contain links (a Controls/Link, or a bulk action bar's Select all).
  linkPages: ["Components", "Template", ARCHITECTURE_PAGE, GUIDELINES_PAGE, PATTERNS_PAGE],
};

/**
 * Post-build reminder: the plugin API can't turn on tabular figures for a text style, so they're set by hand
 * once per file (see the Read me page). Text nodes do report their OpenType features, so this reads one
 * Numeric text on the Components page and warns until tabular figures (TNUM) are on.
 */
export function checkTabularFigures(kit: Kit, page: PageNode) {
  const style = kit.styles.get("Numeric");
  if (!style) return;
  const sample = page.findOne((n) => n.type === "TEXT" && n.textStyleId === style.id) as TextNode | null;
  if (!sample || sample.openTypeFeatures === figma.mixed) return;
  // TNUM is missing from the typings' feature list, but Figma reports it at runtime.
  if (!(sample.openTypeFeatures as Record<string, boolean>).TNUM) {
    warn(
      "Reminder: the Numeric text style doesn't have tabular figures yet. Select the Numeric style, open Type settings → " +
        "Details → Numbers, and set Style to Monospace uppercase/lining. One time per file; builds leave it alone."
    );
  }
}
