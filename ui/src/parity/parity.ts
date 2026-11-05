// Parity between the Figma library and the coded components. Both are built from definitions/components.ts;
// this module reports where a coded component doesn't follow its definition, and where a contract entry breaks
// the format. How a definition maps to code is Foundry's React mapping (foundry/targets/react/mapping.ts):
//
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

// Types only, the format's: the definitions and the contract are passed in by the scripts that read them.
import type { ComponentDef } from "../../../foundry/format/components";
import type { ComponentContract } from "../../../foundry/format/contract";
import { CSS_STATES, DISABLED, REST, propName, stateParts, type CodedComponent } from "../../../foundry/targets/react/mapping";

// The mapping itself is Foundry's React target (foundry/targets/react/mapping.ts). Re-exported here, where the
// stories, coded.ts and check:parity have always found it.
export { CSS_STATES, DISABLED, REST, codedComponent, propName, reactMemberName, reactProps, stateParts } from "../../../foundry/targets/react/mapping";
export type { CodedComponent, ReactComponent } from "../../../foundry/targets/react/mapping";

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
