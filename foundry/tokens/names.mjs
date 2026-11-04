// How token names become CSS names, for any code prefix. No imports, so Node scripts and browser code can share it.
// A design system whose package needs the rule at run time keeps its own copy (tokens.namesModule in
// foundry.config.json); `foundry check:tokens` confirms the copy gives the same names as this rule for every token.

/** "accent/default" → "accent-default" */
export const slug = (name) => name.replace(/[^a-zA-Z0-9]+/g, "-");

/**
 * The name rule for a prefix: custom properties ("space/8" → "--stl-space-8") and classes ("density-compact" →
 * "stl-density-compact").
 */
export function namesFor(prefix) {
  return {
    prefix,
    cssVar: (name) => `--${prefix}-${slug(name)}`,
    cssClass: (name) => `${prefix}-${slug(name).toLowerCase()}`,
  };
}
