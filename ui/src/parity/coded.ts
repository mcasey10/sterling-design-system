// The coded components, by their Figma name: the React component and its source file. A component is added
// here when it is built; `npm run check:parity` compares every entry with definitions/components.ts and fails
// if any defined component isn't coded. A component's props follow from its definition and its entry in
// definitions/contract.ts (the React mapping is reactProps in @mcasey10/foundry/targets/react/mapping.ts).
// Icons (Icon/<name>) have no properties, so they have no definition and no entry: <Icon name> takes any
// name in definitions/icons.ts.
// `component` is the name the source file exports: one file can export several components (Menu.tsx).

import type { ReactComponent } from "@mcasey10/foundry/targets/react/mapping";

export const CODED: Record<string, ReactComponent> = {
  "Controls/Button": { component: "Button", source: "src/components/Button.tsx" },
  "Controls/Icon button": { component: "IconButton", source: "src/components/IconButton.tsx" },
  "Controls/Link": { component: "Link", source: "src/components/Link.tsx" },
  "Controls/Checkbox": { component: "Checkbox", source: "src/components/Checkbox.tsx" },
  "Chip/Status": { component: "StatusChip", source: "src/components/StatusChip.tsx" },
  "Tabs/Tab": { component: "Tab", source: "src/components/Tab.tsx" },
  "Input/Text": { component: "TextInput", source: "src/components/TextInput.tsx" },
  "Input/Select": { component: "Select", source: "src/components/Select.tsx" },
  "Input/Menu": { component: "Menu", source: "src/components/Menu.tsx" },
  "Input/Option": { component: "Option", source: "src/components/Menu.tsx" },
  "Chip/Side": { component: "SideChip", source: "src/components/Chips.tsx" },
  "Chip/Filter": { component: "FilterChip", source: "src/components/Chips.tsx" },
  "Summary/Summary metric": { component: "SummaryMetric", source: "src/components/SummaryMetric.tsx" },
  "Input/Option with description": { component: "OptionWithDescription", source: "src/components/Menu.tsx" },
  "Input/Menu heading": { component: "MenuHeading", source: "src/components/Menu.tsx" },
  "Grid/HeaderCell": { component: "HeaderCell", source: "src/components/HeaderCell.tsx" },
  "Grid/BodyCell": { component: "BodyCell", source: "src/components/BodyCell.tsx" },
  "Grid/Row": { component: "Row", source: "src/components/DataGrid.tsx" },
  "Grid/Data grid": { component: "DataGrid", source: "src/components/DataGrid.tsx" },
  "Grid/Pagination": { component: "Pagination", source: "src/components/GridStates.tsx" },
  "Grid/Skeleton row": { component: "SkeletonRow", source: "src/components/GridStates.tsx" },
  "Grid/Empty state": { component: "EmptyState", source: "src/components/GridStates.tsx" },
  "Grid/BulkActionBar": { component: "BulkActionBar", source: "src/components/BulkActionBar.tsx" },
  "Overlay/Dialog": { component: "Dialog", source: "src/components/Dialog.tsx" },
};

/** Coded components with no Figma component, each with the reason. */
export const CODE_ONLY_COMPONENTS: Record<string, string> = {
  TabList:
    "The row that holds Tabs: it gives them the tablist role, an accessible name, and arrow-key navigation. In Figma, " +
    "tabs are placed side by side in a frame.",
  MenuGroup:
    "A named group of options in a Menu: it ties a Menu heading to the options under it for screen readers. In Figma, " +
    "a heading and its options are placed one after another.",
  SelectField: "The select's label, field, and helper without behavior. Select is built on it; it also draws a select that isn't live.",
};
