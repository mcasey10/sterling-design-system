// Sterling's desktop screen, from foundry.config.json (figma.screen): 1440 × 900, 12 columns, 16px margins and gutters
// bound to space/16. Shared by the Template skeleton and the example's screens.

import { figma as figmaConfig } from "../../foundry.config.json";
import { tokens } from "./tokens";
import { screenLayout } from "@mcasey10/foundry/plugin/core/layout";

const screen = screenLayout(figmaConfig.screen, tokens.spacing[figmaConfig.screen.gutter]);

export const SCREEN_WIDTH = screen.width;
export const SCREEN_HEIGHT = screen.height;

/** Width of n grid columns including the gutters between them. */
export const columnSpan = screen.columnSpan;

/** The screen's column grid, bound to the gutter token. */
export const kitLayoutGrid = screen.layoutGrid;

/** True if the frame already has exactly Sterling's column grid (so it isn't rewritten). */
export const hasKitGrid = screen.hasGrid;
