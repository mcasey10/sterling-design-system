// What each component takes and reports in code beyond its Figma definition (definitions/components.ts):
// the state inputs, the properties with no counterpart in code, and the inputs, events and slots that have no
// Figma property. Target-neutral names: a code target maps them to its own (the React mapping is
// `reactProps` in @mcasey10/foundry/targets/react/mapping.ts: an event `remove` is the prop `onRemove`, the default slot is
// `children`).
// Read by the AI export and `npm run check:parity`. Nothing the sterling-ui package or the Figma plugin builds
// imports this file, so neither can change when it does.
// Components with no entry take only what their definition gives them.

/** What one component takes and reports in code, beyond what its Figma definition already says. Target-neutral. */
export interface ComponentContract {
  /**
   * State parts that code expresses with an input, part → input name, in the order the inputs are listed.
   * hover / pressed / focus are CSS in every target and never appear here. `disabled` is implied for any State
   * value containing it and comes after the listed inputs, unless it is listed (only to place it earlier).
   */
  stateInputs?: Record<string, string>;
  /** Figma variant axes or properties with no counterpart in code: Figma name → reason. */
  notInCode?: Record<string, string>;
  /** Inputs, events and slots with no Figma property, in the order a target lists them. */
  members?: readonly Member[];
}

export type Member =
  /** A value the application passes in: data (options, columns, rows) or a setting (label, fill). */
  | { input: string; note: string }
  /**
   * Something the component reports. Named for what happened: valueChange, remove, sort. An event named
   * <x>Change, where x is an input, reports a new value for x: the two form a two-way pair.
   */
  | { event: string; note: string }
  /** Content the application places inside: "default" for the main content, or a name ("empty"). */
  | { slot: string; note: string };

/** Every component's contract, by its Figma name. */
export const CONTRACT: Record<string, ComponentContract> = {
  "Controls/Checkbox": {
    members: [{ event: "checkedChange", note: "Reports the value the user chose as \"on\" or \"off\"; Figma has no behavior." }],
  },
  "Tabs/Tab": {
    stateInputs: { selected: "selected" },
  },
  "Input/Text": {
    stateInputs: { error: "validation", warning: "validation" },
    notInCode: { Content: "In code the field shows its placeholder whenever the value is empty, so there is nothing to choose." },
  },
  "Input/Select": {
    // `disabled` is listed so the inputs come in the order validation, disabled, open.
    stateInputs: { error: "validation", warning: "validation", disabled: "disabled", open: "open" },
    notInCode: { Content: "In code the field shows its placeholder whenever nothing is selected, so there is nothing to choose." },
    members: [
      { input: "options", note: "The choices. In Figma they are the Option instances inside Input/Menu." },
      { event: "valueChange", note: "Reports the option the user chose; Figma has no behavior." },
      { event: "openChange", note: "Reports the menu opening and closing; Figma has no behavior." },
      { input: "name", note: "The field's name when it is submitted with a form." },
    ],
  },
  "Input/Option": {
    stateInputs: { selected: "selected" },
  },
  "Chip/Side": {
    members: [{ input: "label", note: "\"Buy\" or \"Sell\" by default. In Figma, a text layer to override (for example with B / S)." }],
  },
  "Chip/Filter": {
    members: [{ event: "remove", note: "Called when the chip is used to remove its filter; Figma has no behavior." }],
  },
  "Summary/Summary metric": {
    stateInputs: { loading: "loading" },
    members: [
      { input: "value", note: "In Figma, a text layer to override: it differs per variant, so it isn't a property." },
      { input: "detail", note: "In Figma, a text layer to override: it differs per variant, so it isn't a property." },
      { input: "progress", note: "Progress toward the target, 0 to 1. In Figma, resize the Bar layer." },
    ],
  },
  "Input/Option with description": {
    stateInputs: { selected: "selected" },
  },
  "Grid/HeaderCell": {
    // Not a two-way pair: it asks to sort. The `sort` input is the Sort axis.
    members: [{ event: "sort", note: "Called when the person asks to sort by the column; Figma has no behavior." }],
  },
  "Grid/BodyCell": {
    stateInputs: { selected: "selected", warning: "validation", error: "validation" },
    members: [
      {
        input: "description",
        note:
          "What a screen reader hears after the value, such as why a flagged cell is flagged. Figma draws what people see, so it has no property for text that is only read aloud.",
      },
      { slot: "default", note: "The StatusChip or Checkbox of a chip or checkbox cell. In Figma it is an exposed nested instance." },
    ],
  },
  "Grid/Row": {
    stateInputs: { selected: "selected" },
    members: [{ slot: "default", note: "The row's BodyCells. In Figma a row is built from body cell instances." }],
  },
  "Grid/Data grid": {
    members: [
      { input: "label", note: "The grid's accessible name." },
      {
        input: "columns",
        note: "The application owns the data: the grid shows what it is given and reports what the person asks for. In Figma, columns are edited on the instance.",
      },
      {
        input: "rows",
        note:
          "The application owns the data: the grid shows what it is given and reports what the person asks for. In Figma, rows are instances with overridden values. A row's `warning` and `error` flag cells by column key, and its `descriptions` give each cell text a screen reader hears after the value: say why a flagged cell is flagged there, as the Warning and exception cells pattern asks.",
      },
      { input: "tones", note: "The tone of each chip label. In Figma, set on each chip." },
      { input: "rowKey", note: "Which column identifies a row, for selection." },
      { input: "selected", note: "The selected rows. In Figma, each row's State." },
      { event: "selectedChange", note: "Reports selection, including select-all and Shift ranges; Figma has no behavior." },
      { input: "sort", note: "The sorted column. In Figma, each header cell's Sort." },
      { event: "sortChange", note: "Reports a request to sort; Figma has no behavior." },
      { input: "unsortable", note: "Columns that can't be sorted. In Figma, each header cell's Show sort." },
      { input: "fill", note: "Stretches descriptive text columns to fill the container, as the plugin does when it fits a grid to a screen." },
      { input: "loading", note: "Shows skeleton rows and marks the grid busy. In Figma, place Grid/Skeleton row instances under the header." },
      { input: "loadingLabel", note: "What the first skeleton row and screen readers say while loading." },
      { slot: "empty", note: "The EmptyState shown when there are no rows. In Figma, place Grid/Empty state under the header." },
      { input: "emptyLabel", note: "What screen readers hear when the empty state appears." },
    ],
  },
  "Grid/Pagination": {
    members: [
      { event: "previous", note: "Called for Previous; Figma has no behavior." },
      { event: "next", note: "Called for Next; Figma has no behavior." },
      { input: "previousDisabled", note: "On the first page. In Figma, set on the exposed Previous button instance (State)." },
      { input: "nextDisabled", note: "On the last page. In Figma, set on the exposed Next button instance (State)." },
    ],
  },
  "Grid/Skeleton row": {
    members: [{ input: "columns", note: "The grid's columns, one bar each. In Figma the row is drawn for the generic grid's columns." }],
  },
  "Grid/Empty state": {
    members: [
      { input: "title", note: "In Figma, a text layer to override." },
      { input: "message", note: "In Figma, a text layer to override." },
      { input: "actionLabel", note: "In Figma, set on the exposed Action button instance." },
      { event: "action", note: "Called for the action; Figma has no behavior." },
    ],
  },
  "Grid/BulkActionBar": {
    notInCode: { "Show destructive": "In code the actions are children: leave the destructive button out instead of hiding it." },
    // The event `selectAll` shares its name with the input from the "Select all" text property; a target that
    // needs distinct names aliases one of them.
    members: [
      { event: "selectAll", note: "Called for \"Select all N matching\"; Figma has no behavior." },
      { input: "hintId", note: "Lets a disabled action point to the hint that explains it (aria-describedby)." },
      { slot: "default", note: "The action Buttons. In Figma they are exposed button instances." },
    ],
  },
  "Overlay/Dialog": {
    // The Figma Body slot property is the default slot.
    members: [
      { input: "open", note: "Whether the dialog is showing. In Figma a dialog is placed on the canvas or not." },
      { event: "close", note: "Called for Cancel, the close button, and Escape; Figma has no behavior." },
      { input: "cancelLabel", note: "In Figma, set on the exposed Cancel button instance." },
      { input: "primaryLabel", note: "In Figma, set on the exposed Primary button instance." },
      { input: "primaryKind", note: "In Figma, set on the exposed Primary button instance (Kind)." },
      { input: "primaryDisabled", note: "In Figma, set on the exposed Primary button instance (State)." },
      { event: "primary", note: "Called for the primary action; Figma has no behavior." },
    ],
  },
};
