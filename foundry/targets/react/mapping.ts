// The React mapping: how a component definition and its contract become React props.
//
//   • A property name becomes camelCase: "Show icon" → showIcon. Values keep the same strings.
//   • Every variant property except State is a prop.
//   • State is the one deliberate difference. Code has no `state` prop:
//       hover, pressed, focus   → CSS (:hover, :active, :focus-visible), never a prop
//       disabled                → the boolean prop `disabled`
//       anything else           → a prop the contract names in `stateInputs` (selected → `selected`,
//                                 error → `validation`, …)
//     A combined value such as "error-focus" is the combination of its parts.
//   • Text, boolean and instance-swap properties are props too. A slot is `children`.
//   • The contract's members: an input keeps its name, an event `e` becomes `on` + `E` (remove → onRemove), the
//     default slot is `children`, a named slot keeps its name.

import type { ComponentDef } from "../../format/components";
import type { ComponentContract, Member } from "../../format/contract";

/** Figma State values that code expresses with a CSS pseudo-class instead of a prop. */
export const CSS_STATES: Record<string, string> = { hover: ":hover", pressed: ":active", focus: ":focus-visible" };
/** The Figma State value that code expresses with the boolean prop of the same name. */
export const DISABLED = "disabled";
/** The Figma State value that means "no state": nothing in code. */
export const REST = "default";

/** A coded component's entry in the design system's coded table. */
export interface ReactComponent {
  /** The React component's name, as its source file exports it. */
  component: string;
  /** The component's source file, relative to the target's folder. */
  source: string;
}

/** A coded component with everything its definition and contract give it in React (built by codedComponent). */
export interface CodedComponent extends ReactComponent {
  /** The component's design props, by code name. */
  props: readonly string[];
  /** State parts expressed by a prop: Figma part → the prop, e.g. { selected: "selected", error: "validation" }. */
  stateProps?: Record<string, string>;
  /** Figma properties with no prop in code: Figma name → reason. */
  figmaOnly?: Record<string, string>;
  /** Props in `props` with no Figma property: code name → reason. */
  codeOnly?: Record<string, string>;
}

/** "Show icon" → "showIcon" */
export function propName(figmaName: string): string {
  const [first, ...rest] = figmaName.trim().split(/\s+/);
  return first.toLowerCase() + rest.map((word) => word[0].toUpperCase() + word.slice(1)).join("");
}

/** The parts of a State value: "error-focus" → ["error", "focus"]. */
export const stateParts = (value: string): string[] => value.split("-");

/** A member's React name: an event keeps its name after "on" (remove → onRemove), the default slot is children. */
export function reactMemberName(member: Member): string {
  if ("event" in member) return `on${member.event[0].toUpperCase()}${member.event.slice(1)}`;
  if ("slot" in member) return member.slot === "default" ? "children" : member.slot;
  return member.input;
}

/**
 * A component's React props, in order: its variant axes except State, then its properties (a slot is
 * children), then its state inputs (`disabled` last unless the contract lists it), then the contract's members.
 * Axes and properties the contract marks notInCode are left out.
 */
export function reactProps(def: ComponentDef, contract: ComponentContract = {}): string[] {
  const notInCode = contract.notInCode ?? {};
  const props: string[] = [];
  for (const axis of Object.keys(def.variants)) {
    if (axis !== "State" && !(axis in notInCode)) props.push(propName(axis));
  }
  for (const property of def.properties) {
    if (!(property.name in notInCode)) props.push(property.type === "SLOT" ? "children" : propName(property.name));
  }
  const parts = new Set((def.variants.State ?? []).flatMap(stateParts));
  const stateInputs = contract.stateInputs ?? {};
  const inputs: string[] = [];
  for (const [part, input] of Object.entries(stateInputs)) {
    if (parts.has(part) && !inputs.includes(input)) inputs.push(input);
  }
  if (parts.has(DISABLED) && !(DISABLED in stateInputs) && !inputs.includes(DISABLED)) inputs.push(DISABLED);
  props.push(...inputs);
  for (const member of contract.members ?? []) props.push(reactMemberName(member));
  return props;
}

/** A coded component from its coded-table entry, its definition, and its contract, under React's names. */
export function codedComponent(def: ComponentDef, react: ReactComponent, contract: ComponentContract = {}): CodedComponent {
  return {
    component: react.component,
    source: react.source,
    props: reactProps(def, contract),
    stateProps: contract.stateInputs,
    figmaOnly: contract.notInCode,
    codeOnly: Object.fromEntries((contract.members ?? []).map((member) => [reactMemberName(member), member.note])),
  };
}
