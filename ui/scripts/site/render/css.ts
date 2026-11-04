// CSS written in blocks: each a template literal that starts and ends with a line break. A page joins the blocks of
// the renderers it uses and its own, in the order the rules must come.

/** Joins blocks into one, as if written as one block: one line break between them. */
export function cssRules(...blocks: string[]): string {
  for (const block of blocks) if (!block.startsWith("\n") || !block.endsWith("\n")) throw new Error("cssRules: a block must start and end with a line break");
  return "\n" + blocks.map((block) => block.slice(1)).join("");
}
