// The drawings on How Sterling is built that are Sterling's own (Build 1 and Build 2 in detail are Foundry's, drawn from
// foundry.config.json: how-its-built.ts). Each kind of box has one mark, its outline's color, and every box has the same
// fill; the drawing's key names the marks it uses. Outlines are 2px. Text inside every box is in the ink color. The
// marks are the article format's kinds of box (@mcasey10/foundry/format/article.ts, the kindN-outline classes), each a
// color role foundry.config.json names, which Foundry's renderer checks at 3:1 or more against the page and the
// figure's frame in both color modes, as Build 1 and Build 2 use them:
//   - kind1, Sterling (its specifications, and what it releases): the accent color, roles.kind1;
//   - kind2, from the user, or the product's people: the warning color, roles.kind2;
//   - kind3, the build and its review: the secondary text color, roles.kind3.
// The concept drawing: the two builds side by side, building Sterling (its specifications, and the three things that
// follow them and are checked against them) and building a screen with it (what the user brings, the AI tool, the
// screen, the review), with the review's gaps going back to Sterling's backlog and on to the next version of the
// specifications; and a dashed line for the demo's mockup, which came from Sterling's own Figma example. The layout is
// Copper's How Copper is built's, in Sterling's words.

import type { ArticleBlock } from "@mcasey10/foundry/format/article";

const n = (v: number) => String(Math.round(v * 10) / 10);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
interface TextOptions { cls?: string; size?: number; weight?: number; anchor?: "start" | "middle" | "end" }
const text = (x: number, y: number, s: string, { cls = "ink", size = 13, weight, anchor = "middle" }: TextOptions = {}) =>
  `<text class="${cls}" x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" font-size="${size}"${weight ? ` font-weight="${weight}"` : ""}>${esc(s)}</text>`;

/** An arrowhead every arrow in a drawing shares (its id is the drawing's own). */
const marker = (id: string) =>
  `<defs><marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path class="line" d="M1 1 L7 4 L1 7"/></marker></defs>`;
const arrow = (id: string, x1: number, y1: number, x2: number, y2: number) =>
  `<path class="line" d="M${n(x1)} ${n(y1)} L${n(x2)} ${n(y2)}" marker-end="url(#${id})"/>`;
const elbow = (id: string, d: string, dashed = false) =>
  `<path class="line" d="${d}"${dashed ? ' stroke-dasharray="6 4"' : ""} marker-end="url(#${id})"/>`;

/** The kinds of box on the concept drawing, each its kindN-outline class. */
type Kind = "sterling" | "user" | "build";
const KIND: Record<Kind, number> = { sterling: 1, user: 2, build: 3 };

/** A box's outline in its kind's color, over the same panel fill as every other box. */
const outline = (kind: Kind, x: number, y: number, w: number, h: number, radius = 6) => {
  const r = `x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${radius}"`;
  return `<rect class="panel" ${r}/><rect class="kind${KIND[kind]}-outline" ${r} stroke-width="2"/>`;
};

/** A box of one kind: its title in bold, then one line, left-aligned, both in the ink color. */
const box = (x: number, y: number, w: number, h: number, title: string, line: string, kind: Kind) =>
  outline(kind, x, y, w, h) +
  text(x + 14, y + 24, title, { size: 14, weight: 600, anchor: "start" }) +
  (line ? text(x + 14, y + 44, line, { size: 12, anchor: "start" }) : "");

/** The key: each kind's mark and what it means, in one row from the left; then the dashed line's meaning. */
function key(y: number): string {
  const items: [Kind, string][] = [["sterling", "Sterling"], ["user", "From the user"], ["build", "The build and its review"]];
  const out: string[] = [];
  let x = 0;
  for (const [kind, label] of items) {
    out.push(outline(kind, x, y - 8, 22, 16, 3));
    out.push(text(x + 30, y + 4, label, { cls: "muted", size: 12, anchor: "start" }));
    x += 22 + 24 + label.length * 6.4;
  }
  out.push(`<path class="line" d="M0 ${y + 30} L30 ${y + 30}" stroke-dasharray="6 4"/>`);
  out.push(text(38, y + 34, "In the demo, the mockup came from Sterling's own Figma example.", { cls: "muted", size: 12, anchor: "start" }));
  return out.join("");
}

export function conceptDrawing(): string {
  const id = "stl-concept-arrow";
  const L = 20, LW = 360; // building Sterling: the specifications and the backlog
  const O = 68, OW = 312; // the three things that follow the specifications
  const R = 460, RW = 440; // building with Sterling
  const UW = (RW - 24) / 3; // the three things the user brings
  const H = 54; // a box with a title and one line
  const top = 30;
  const out = [124, 188, 252]; // the tops of the three that follow the specifications
  const AI = { y: 180, h: out[2] + H - 180 };
  const screen = 338, review = 418;
  const mid = (y: number) => y + H / 2;
  return [
    `<svg viewBox="0 0 920 560" xmlns="http://www.w3.org/2000/svg">${marker(id)}`,
    text(L, 16, "Building Sterling", { size: 13, weight: 600, anchor: "start" }),
    text(R, 16, "Building with Sterling", { size: 13, weight: 600, anchor: "start" }),
    // Building Sterling.
    box(L, top, LW, H, "Sterling's specifications", "tokens, definitions, docs and guidelines", "sterling"),
    `<path class="line" d="M44 ${top + H} L44 ${mid(out[2])}"/>`,
    text(56, 108, "each follows them and is checked against them", { cls: "muted", size: 12, anchor: "start" }),
    ...out.map((y) => arrow(id, 44, mid(y), O - 4, mid(y))),
    box(O, out[0], OW, H, "Figma library", "components, plus the Pool loans example", "sterling"),
    box(O, out[1], OW, H, "sterling-ui package", "React components", "sterling"),
    box(O, out[2], OW, H, "AI files and sterling MCP server", "guidance for AI tools", "sterling"),
    box(L, review, LW, H, "Sterling backlog: gaps and new needs", "feeds the next version of the specifications", "sterling"),
    elbow(id, `M${L} ${mid(review)} L6 ${mid(review)} L6 ${mid(top)} L${L - 4} ${mid(top)}`),
    // The demo's mockup, from Sterling's own Figma example: dashed.
    elbow(id, `M${O + OW} ${mid(out[0])} L420 ${mid(out[0])} L420 ${mid(top)} L${R - 4} ${mid(top)}`, true),
    // Building with Sterling.
    ...(["Design mockup", "Request", "Sample data"] as const).map((title, i) =>
      box(R + i * (UW + 12), top, UW, H, title, ["what it looks like", "what it does", "what it shows"][i], "user")),
    ...[0, 1, 2].map((i) => arrow(id, R + i * (UW + 12) + UW / 2, top + H, R + i * (UW + 12) + UW / 2, AI.y - 4)),
    arrow(id, O + OW, mid(out[1]), R - 4, mid(out[1])),
    arrow(id, O + OW, mid(out[2]), R - 4, mid(out[2])),
    outline("build", R, AI.y, RW, AI.h),
    text(R + 14, AI.y + AI.h / 2 - 4, "AI coding tool", { size: 14, weight: 600, anchor: "start" }),
    text(R + 14, AI.y + AI.h / 2 + 16, "builds the screen", { size: 12, anchor: "start" }),
    arrow(id, R + RW / 2, AI.y + AI.h, R + RW / 2, screen - 4),
    box(R, screen, RW, H, "A product screen", "the AI's draft", "build"),
    arrow(id, R + RW / 2, screen + H, R + RW / 2, review - 4),
    box(R, review, RW, H, "Review", "checks, judgment, iteration", "build"),
    arrow(id, R, mid(review), L + LW + 4, mid(review)),
    text(420, mid(review) - 8, "gaps reported", { cls: "muted", size: 11 }),
    key(506),
    `</svg>`,
  ].join("");
}

export const CONCEPT_ALT =
  "Diagram of two builds, side by side: on the left, the build that makes Sterling; on the right, building a screen " +
  "with Sterling. Each kind of box has its own outline color: the accent color for Sterling, the warning color for what " +
  "the user brings, grey for the build and its review. On the left, building Sterling: Sterling's specifications " +
  "(tokens, definitions, docs and guidelines), with a line down to three boxes, labeled: each follows them and is " +
  "checked against them. The three are the Figma library (components, plus the Pool loans example), the sterling-ui " +
  "package (React components), and the AI files and sterling MCP server (guidance for AI tools). A dashed line leads " +
  "from the Figma library to the design mockup: in the demo, the mockup came from Sterling's own Figma example. On the " +
  "right, building with Sterling: three boxes from the user, a design mockup (what it looks like), a request (what it " +
  "does) and sample data (what it shows). They go, with the package and the AI files and MCP server, to an AI coding " +
  "tool, which builds the screen: a product screen, the AI's draft. A review of it (checks, judgment, iteration) " +
  "reports gaps to Sterling's backlog of gaps and new needs, which feeds the next version of the specifications. A key " +
  "shows the three outlines and the dashed line.";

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

/** The concept figure: the two builds side by side, with the note on a team. */
export const conceptFigure = (): ArticleBlock => ({
  kind: "figure",
  svg: conceptDrawing(),
  caption:
    "One build makes Sterling. In the other, a screen is built with it, and what the review finds goes back into " +
    "Sterling. In a team, the people building with Sterling refine the AI's draft and report gaps; the design system's " +
    "owners decide what goes into the next version.",
  alt: CONCEPT_ALT,
});
