// The audience matrix (definitions' Audience format): who it's for and why, where each should go, and how each gets
// it, as an HTML table with its key for the website, and as a Markdown table with its key for the docs.

import { esc } from "../../../../scripts/lib/page-shell.mjs";
import type { Audience, Place } from "../../../../definitions/audiences";
import { local } from "./text";

/** The matrix: who it's for, what each way of getting something means (`how`), and which of those need no setup. */
export interface Matrix {
  audiences: Audience[];
  how: Record<string, string>;
  noSetup: readonly string[];
}

/** How you get it, as a pill. Its text carries the meaning; the one quiet difference is a fill when setup is needed. */
const pill = (how: string, noSetup: readonly string[]) =>
  `<span class="how${noSetup.includes(how) ? "" : " how--setup"}"><span class="visually-hidden">How you get it: </span>${esc(how)}</span>`;

/** A place: its links on one line, what it gives you under them, and how you get it in the top-right corner. */
function place(p: Place, base: string, noSetup: readonly string[]): string {
  const links = p.links.map((l) => `<a href="${esc(local(l.url, base))}">${esc(l.label)}</a>`).join(" and ");
  return `<li class="place"><div class="links">${p.or ? "Or " : ""}${links}</div>${pill(p.how, noSetup)}<div class="note">${esc(p.note)}</div></li>`;
}

const row = (a: Audience, base: string, noSetup: readonly string[]) => `<tr id="${a.id}">
  <th scope="row"><span class="role">${esc(a.role)}</span><span class="why">${esc(a.why)}</span></th>
  <td><ul class="places">${a.places.map((p) => place(p, base, noSetup)).join("")}</ul></td>
</tr>`;

/** The table: one row per audience, with its places. */
export const audienceTable = (m: Matrix, base: string) => `<table class="matrix">
    <thead><tr><th scope="col">Who you are</th><th scope="col">Where to go</th></tr></thead>
    <tbody>
${m.audiences.map((a) => row(a, base, m.noSetup)).join("\n")}
    </tbody>
  </table>`;

/** The key under the table: each way of getting something, with no setup and with setup. */
export function audienceKey(m: Matrix): string {
  const key = (hows: string[]) =>
    `<dl class="hows">${hows.map((how) => `<div><dt>${pill(how, m.noSetup)}</dt><dd>${esc(m.how[how])}</dd></div>`).join("")}</dl>`;
  const all = Object.keys(m.how);
  return `<h3>How you get each</h3>
  <div class="key">
    <div><h4>Nothing to set up</h4>${key(all.filter((h) => m.noSetup.includes(h)))}</div>
    <div><h4>Setup needed, once</h4>${key(all.filter((h) => !m.noSetup.includes(h)))}</div>
  </div>`;
}

/** The CSS the table and its key need, in three blocks: a page puts its own rules between them, as they were. */
export const AUDIENCE_CSS = {
  hidden: `
.visually-hidden { position: absolute; width: var(--stroke-1); height: var(--stroke-1); overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`,
  table: `
.matrix th[scope="row"] { width: 40%; padding-right: 24px; }
.role { display: block; font-weight: 600; }
.why { display: block; margin-top: 2px; color: var(--color-text-secondary); font-weight: 400; font-size: 13px; }
.places { list-style: none; margin: 0; padding: 0; }
.place { display: grid; grid-template-columns: 1fr auto; align-items: start; column-gap: 12px; padding: 8px 0; }
.place .how { grid-column: 2; grid-row: 1 / span 2; }
.place .note { grid-column: 1; }
.place:first-child { padding-top: 0; }
.place:last-child { padding-bottom: 0; }
.place + .place { border-top: 1px solid var(--color-border-default); }
.note { font-size: 13px; color: var(--color-text-secondary); }
/* How you get it. Not Chip/Status: that is for a record's status. Neutral colors, no status tone; the text
   carries the meaning, and "setup needed" adds one quiet difference, a fill. */
.how { display: inline-block; flex: none; font-size: 12px; line-height: 16px; padding: 1px 8px; border: 1px solid var(--color-border-default); border-radius: var(--radius-pill); color: var(--color-text-secondary); white-space: nowrap; }
.how--setup { background: var(--color-surface-hover); }
.key { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 32px; }
.key h4 { margin: 0 0 8px; font-size: 13px; color: var(--color-text-secondary); }
.hows { display: grid; grid-template-columns: max-content 1fr; gap: 8px 12px; align-items: baseline; margin: 0; }
.hows div { display: contents; }
.hows dd { margin: 0; }
`,
  narrow: `
@media (max-width: 720px) {
  .matrix thead { position: absolute; width: var(--stroke-1); height: var(--stroke-1); overflow: hidden; clip-path: inset(50%); }
  .matrix, .matrix tbody, .matrix tr, .matrix th, .matrix td, .matrix th[scope="row"] { display: block; width: auto; }
  .matrix tr { border-top: 1px solid var(--color-border-default); padding: 12px 0; }
  .matrix th, .matrix td { border-top: 0; padding: 4px 0; }
  .matrix th[scope="row"] { padding: 0 0 8px; }
  .place .how { grid-row: 1; }
  .place .note { grid-column: 1 / -1; }
  .key { grid-template-columns: 1fr; }
  .hows { grid-template-columns: 1fr; gap: 4px; }
  .hows dt { justify-self: start; }
  .hows dd { margin-bottom: 8px; }
}
`,
};

const cell = (text: string) => text.replace(/\|/g, "\\|");

/** The table in Markdown, as on the website: who you are and why, and where to go, each with how you get it; then the key. */
export function audienceMarkdown(m: Matrix): string {
  const place = (p: Place) =>
    `${p.or ? "Or " : ""}${p.links.map((l) => `[${l.label}](${l.url})`).join(" and ")} · *${p.how}*<br>${cell(p.note)}`;
  const rows = m.audiences.map((a) => `| **${a.role}**<br>${cell(a.why)} | ${a.places.map(place).join("<br><br>")} |`);
  const key = (hows: string[]) => hows.map((h) => `*${h}*: ${m.how[h]}`).join(" ");
  const all = Object.keys(m.how);
  return [
    "| Who you are | Where to go |",
    "|---|---|",
    ...rows,
    "",
    `**Nothing to set up.** ${key(all.filter((h) => m.noSetup.includes(h)))}`,
    "",
    `**Setup needed, once.** ${key(all.filter((h) => !m.noSetup.includes(h)))}`,
  ].join("\n");
}
