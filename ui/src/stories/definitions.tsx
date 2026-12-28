// What every component's stories take from the shared definitions: the Docs text (definitions/docRegistry.ts),
// the controls and their defaults, and the "All variants" grid (definitions/components.ts), through Foundry's story
// helpers. A story file adds only what is particular to its component.

import { createElement, type ReactNode } from "react";
import { type ComponentName, componentDef } from "../../../definitions/components";
import { docFor } from "../../../definitions/docRegistry";
import { ICON_NAMES } from "../components/Icon";
import { argTypes as storyArgTypes, defaultArgs as storyDefaultArgs, docsText, variantGrid } from "@mcasey10/foundry/targets/storybook/stories";
import { variantsTable } from "@mcasey10/foundry/targets/react/stories";
import { textClass } from "../tokens";
import "./stories.css";

export { FORCED_STATES, stateProps, type StateProps } from "@mcasey10/foundry/targets/storybook/stories";

/** The component's Docs description, from the documentation registry, with how its states work in code. */
export function docs(name: ComponentName): string {
  const doc = docFor(name);
  return doc ? docsText(componentDef(name), doc) : "";
}

/** Controls for the props that come from the definition. */
export const argTypes = (name: ComponentName): Record<string, object> => storyArgTypes(componentDef(name), { icons: ICON_NAMES });

/** The default of every prop that comes from the definition: the first variant value, and each property's default. */
export const defaultArgs = (name: ComponentName): Record<string, unknown> => storyDefaultArgs(componentDef(name));

/**
 * Every variant in the definition, laid out like the Figma variant set: one column per State, one row per
 * combination of the other variant properties. `render` gets the variant props (camelCase) and the state props.
 * A component with no State property gets one row, with a column per value of its variant property.
 */
export function AllVariants<P>({
  component, render, states: own = {}, className,
}: {
  component: ComponentName;
  render: (props: P) => ReactNode;
  /** Props for the State parts the component expresses with its own props (see `stateProps`, and the component's `stateInputs` in definitions/contract.ts). */
  states?: Record<string, object>;
  className?: string;
}) {
  return variantsTable<ReactNode>(createElement, {
    grid: variantGrid(componentDef(component), own),
    render: (props) => render(props as P),
    className: ["stl-variants", className].filter(Boolean).join(" "),
    captionClass: textClass("Caption"),
  });
}
