// Desktop screen layout shared by a template skeleton and worked examples, from the config's `figma.screen`: its
// width and height, its column count, and the spacing token that is both the margins and the gutters.

import type { FigmaConfig } from "./setup";
import { Kit, space } from "./helpers";

export type Screen = NonNullable<FigmaConfig["screen"]>;

/**
 * The layout of one screen. `gutterPx` is the value of the screen's gutter token, so the column arithmetic can run
 * while modules load; the grid itself binds the gutter and margins to that token.
 */
export function screenLayout(screen: Screen, gutterPx: number) {
  const COLUMNS = screen.columns;
  const MARGIN = gutterPx;
  const GUTTER = gutterPx;
  const COL = (screen.width - MARGIN * 2 - GUTTER * (COLUMNS - 1)) / COLUMNS;

  /** Width of n grid columns including the gutters between them. */
  const columnSpan = (n: number) => COL * n + GUTTER * (n - 1);

  function layoutGrid(kit: Kit): LayoutGrid {
    let grid: LayoutGrid = {
      pattern: "COLUMNS",
      alignment: "STRETCH",
      count: COLUMNS,
      gutterSize: GUTTER,
      offset: MARGIN,
      visible: true,
      color: { r: 0.9, g: 0.25, b: 0.3, a: 0.08 },
    };
    grid = figma.variables.setBoundVariableForLayoutGrid(grid, "gutterSize", space(kit, screen.gutter));
    grid = figma.variables.setBoundVariableForLayoutGrid(grid, "offset", space(kit, screen.gutter));
    return grid;
  }

  /** True if the frame already has exactly this column grid (so it isn't rewritten). */
  function hasGrid(kit: Kit, root: FrameNode): boolean {
    if (root.layoutGrids.length !== 1) return false;
    const g = root.layoutGrids[0];
    return (
      g.pattern === "COLUMNS" &&
      g.alignment === "STRETCH" &&
      g.count === COLUMNS &&
      g.boundVariables?.gutterSize?.id === space(kit, screen.gutter).id &&
      g.boundVariables?.offset?.id === space(kit, screen.gutter).id
    );
  }

  return { width: screen.width, height: screen.height, columnSpan, layoutGrid, hasGrid };
}
