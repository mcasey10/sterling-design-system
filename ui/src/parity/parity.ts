// Parity between the Figma library and the coded components. Both are built from definitions/components.ts;
// this module says how a definition maps to code, and reports where a coded component doesn't follow it.
//
// The mapping:
//   • A property name becomes camelCase: "Show icon" → showIcon. Values keep the same strings.
//   • Every variant property except State is a prop, typed from the definition with
//     VariantValue<"Controls/Button", "Kind">, so its values can't differ.
//   • State is the one deliberate difference. Code has no `state` prop:
//       hover, pressed, focus   → CSS (:hover, :active, :focus-visible), never a prop
//       disabled                → the boolean prop `disabled`
//       anything else           → a prop its contract names in `stateInputs` (selected → `selected`,
//                                 error → `validation`, …)
//     A combined value such as "error-focus" is the combination of its parts.
//   • Text, boolean and instance-swap properties are props too. A slot is `children`.
// Anything else a component leaves out or adds must be listed with its reason in definitions/contract.ts
// (`notInCode`, `members`), which is what the "Where Figma and code differ" documentation is written from.
// Native HTML attributes that a component passes through (onClick, href, …) are not design props and aren't
// listed.

import type { ComponentDef } from "../../../definitions/components";
// Types only: the contract's data is passed in by the scripts that read it, so nothing under src/ imports it.
import type { ComponentContract, Member } from "../../../definitions/contract";

/** Figma State values that code expresses with a CSS pseudo-class instead of a prop. */
export const CSS_STATES: Record<string, string> = { hover: ":hover", pressed: ":active", focus: ":focus-visible" };
/** The Figma State value that code expresses with the boolean prop of the same name. */
export const DISABLED = "disabled";
/** The Figma State value that means "no state": nothing in code. */
export const REST = "default";

/** A coded component's entry in coded.ts. */
export interface ReactComponent {
  /** The React component's name, as its source file exports it. */
  component: string;
  /** The component's source file, relative to ui/. */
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

// ---------------------------------------------------------------- the React mapping of definitions/contract.ts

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

/** A coded component from its coded.ts entry, its definition, and its contract, under React's names. */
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

/** Where a contract entry breaks the format's rules (definitions/contract.ts); empty when it doesn't. */
export function contractProblems(name: string, def: ComponentDef, contract: ComponentContract = {}): string[] {
  const problems: string[] = [];
  const parts = new Set((def.variants.State ?? []).flatMap(stateParts));
  for (const part of Object.keys(contract.stateInputs ?? {})) {
    if (!parts.has(part)) problems.push(`${name}: stateInputs names "${part}", which is in none of its State values`);
  }
  const figmaNames = [...Object.keys(def.variants), ...def.properties.map((p) => p.name)];
  for (const figmaName of Object.keys(contract.notInCode ?? {})) {
    if (!figmaNames.includes(figmaName)) problems.push(`${name}: notInCode names "${figmaName}", which it doesn't define`);
  }
  const members = contract.members ?? [];
  const inputs = new Set<string>([
    ...Object.keys(def.variants).filter((axis) => axis !== "State").map(propName),
    ...def.properties.map((p) => propName(p.name)),
    ...Object.values(contract.stateInputs ?? {}),
  ]);
  const seen = { input: new Set<string>(), event: new Set<string>(), slot: new Set<string>() };
  for (const member of members) {
    const kind = "event" in member ? "event" : "slot" in member ? "slot" : "input";
    const memberName = "event" in member ? member.event : "slot" in member ? member.slot : member.input;
    if (kind === "input") inputs.add(memberName);
    if (!/^[a-z][A-Za-z0-9]*$/.test(memberName)) problems.push(`${name}: member "${memberName}" isn't camelCase`);
    if (memberName === "state") problems.push(`${name}: no member is named state; states come from CSS and state inputs`);
    if (seen[kind].has(memberName)) problems.push(`${name}: two ${kind}s named ${memberName}`);
    seen[kind].add(memberName);
    if (!member.note.trim()) problems.push(`${name}: ${kind} ${memberName} has no note`);
  }
  for (const event of seen.event) {
    const value = /^(.+)Change$/.exec(event)?.[1];
    if (value && !inputs.has(value)) problems.push(`${name}: event ${event} has no input ${value} to report a new value for`);
  }
  if (seen.slot.has("default") && def.properties.some((p) => p.type === "SLOT")) {
    problems.push(`${name}: a default slot member, but its Figma slot property is already the default slot`);
  }
  return problems;
}

/**
 * Where a coded component doesn't follow its definition; empty when it does. `sourceText` is the content of
 * the component's source file.
 */
export function parityProblems(name: string, def: ComponentDef, coded: CodedComponent, sourceText: string): string[] {
  const problems: string[] = [];
  const expected = new Set<string>();
  const figmaOnly = coded.figmaOnly ?? {};

  for (const [axis, values] of Object.entries(def.variants)) {
    if (axis === "State") {
      for (const value of values) {
        for (const part of stateParts(value)) {
          if (part === REST || part in CSS_STATES) continue;
          if (coded.stateProps?.[part]) { expected.add(coded.stateProps[part]); continue; }
          if (part === DISABLED) expected.add(DISABLED);
          else problems.push(`${name}: State "${value}" has no mapping for "${part}" (add it to stateProps)`);
        }
      }
      continue;
    }
    if (axis in figmaOnly) continue;
    expected.add(propName(axis));
    const type = `VariantValue<"${name}", "${axis}">`;
    if (!sourceText.includes(type)) problems.push(`${name}: ${coded.source} must type ${propName(axis)} as ${type}`);
  }
  for (const property of def.properties) {
    if (!(property.name in figmaOnly)) expected.add(property.type === "SLOT" ? "children" : propName(property.name));
  }

  for (const prop of expected) {
    if (!coded.props.includes(prop)) problems.push(`${name}: missing prop ${prop}`);
  }
  for (const prop of coded.props) {
    if (!expected.has(prop) && !(prop in (coded.codeOnly ?? {}))) {
      problems.push(`${name}: prop ${prop} isn't in the definition (add it there, or to codeOnly with a reason)`);
    }
  }
  if (coded.props.includes("state")) problems.push(`${name}: code has no state prop; states come from CSS and boolean props`);
  return problems;
}
