// What How Sterling is built adds to Foundry's drawings (Build 1 and Build 2 in detail are Foundry's, drawn from
// foundry.config.json: how-its-built.ts): Build 2's last box, the product screen, made a link to the live example.

import type { ArticleBlock } from "@mcasey10/foundry/format/article";

/** A figure block with a drawing, as the article format takes it. */
export type FigureBlock = Extract<ArticleBlock, { kind: "figure" }>;

/**
 * Build 2 in detail, Foundry's drawing, with its last box a link to the sample product (`target`), as Copper's is.
 * Foundry's drawing gives its boxes no ids, so this gives them to that one: its title, and the outline drawn just before
 * it. Stops if the drawing has changed so that either isn't there exactly once.
 */
export function buildTwoLinked(figure: ArticleBlock, target: string, label: string): FigureBlock {
  if (figure.kind !== "figure" || !figure.svg) throw new Error("buildTwoLinked: Build 2 isn't a drawing");
  const title = ">The product screen, accepted by its product owner</text>";
  const parts = figure.svg.split(title);
  if (parts.length !== 2) throw new Error("buildTwoLinked: the product screen's title isn't in Build 2's drawing exactly once");
  const words = parts[0].lastIndexOf("<text ");
  const at = parts[0].lastIndexOf("<rect ", words);
  if (!/^<rect class="kind\d-outline" [^>]*\/>$/.test(parts[0].slice(at, words))) throw new Error("buildTwoLinked: the product screen's outline isn't just before its title");
  const svg =
    `${parts[0].slice(0, at)}<rect id="product-screen" ${parts[0].slice(at + "<rect ".length, words)}` +
    `<text id="product-screen-title" ${parts[0].slice(words + "<text ".length)}${title}${parts[1]}`;
  return { ...figure, svg, links: [{ box: "product-screen", heading: "product-screen-title", target, label }] };
}
