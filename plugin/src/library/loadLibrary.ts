// Finds Sterling's components on the Components page without modifying them, for "Build example": its read-only
// view of the library (@mcasey10/foundry/plugin/library/libraryLoader.ts).

import type { Library } from "./pages/componentsPage";
import type { IconIndex } from "@mcasey10/foundry/plugin/library/icons";
import { findComponent, findComponentSet } from "@mcasey10/foundry/plugin/core/ensure";
import { MissingKitError } from "@mcasey10/foundry/plugin/library/libraryLoader";

/** Finds Sterling's components on the Components page without modifying them. */
export function loadLibrary(page: PageNode): Library {
  const set = (name: string) => {
    const node = findComponentSet(page, name);
    if (!node) throw new MissingKitError(`Component set "${name}"`);
    return node;
  };
  const comp = (name: string) => {
    const node = findComponent(page, name);
    if (!node) throw new MissingKitError(`Component "${name}"`);
    return node;
  };
  const icons: IconIndex = new Map();
  for (const node of page.findAll((n) => n.type === "COMPONENT" && n.name.startsWith("Icon/"))) {
    icons.set(node.name.slice("Icon/".length), node as ComponentNode);
  }
  if (!icons.size) throw new MissingKitError("Icon components");
  return {
    icons,
    button: set("Controls/Button"),
    chip: set("Chip/Status"),
    checkbox: set("Controls/Checkbox"),
    headerCell: set("Grid/HeaderCell"),
    bodyCell: set("Grid/BodyCell"),
    row: set("Grid/Row"),
    filterChip: set("Chip/Filter"),
    summaryMetric: set("Summary/Summary metric"),
    textInput: set("Input/Text"),
    select: set("Input/Select"),
    bulkActionBar: comp("Grid/BulkActionBar"),
    exampleGrid: comp("Grid/Data grid"),
    pagination: comp("Grid/Pagination"),
    tab: set("Tabs/Tab"),
    iconButton: set("Controls/Icon button"),
    sideChip: set("Chip/Side"),
    option: set("Input/Option"),
    menu: comp("Input/Menu"),
    skeletonRow: comp("Grid/Skeleton row"),
    emptyState: set("Grid/Empty state"),
    link: set("Controls/Link"),
    optionDescription: set("Input/Option with description"),
    menuHeading: comp("Input/Menu heading"),
    dialog: comp("Overlay/Dialog"),
  };
}
