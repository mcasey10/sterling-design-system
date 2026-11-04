// A setup block (definitions' SetupBlock: Where, You need, Do, Scope, It worked if, Next, If it didn't), as HTML for the
// website and as Markdown for the docs, with the same headings in the same order in both.

import { esc } from "../../../../scripts/lib/page-shell.mjs";
import type { Part, SetupBlock } from "../../../../definitions/setup";
import { inlineText } from "./text";

/**
 * A setup block, with the same headings in the same order everywhere it appears. Its title is the page's h1
 * when the block is the page (`level` 1), so the section is labelled by that heading.
 */
export function setupHtml(block: SetupBlock, level = 2, base = ""): string {
  const h = `h${level}`;
  const sub = `h${level + 1}`;
  const inline = (text: string) => inlineText(text, base);
  const title = level === 1 ? "" : `\n  <${h} id="${block.id}-title">${esc(block.title)}</${h}>`;
  const need = (n: SetupBlock["need"][number]) =>
    n.check
      ? `<li><strong>${esc(n.what)}.</strong> Check${n.checkWhat ? ` ${esc(n.checkWhat)}` : ""} with <code>${esc(n.check)}</code>: it shows ${inline(n.expect ?? "")}.${n.get ? ` If not, ${inline(n.get)}` : ""}</li>`
      : `<li><strong>${esc(n.what)}.</strong>${n.get ? ` ${inline(n.get)}` : ""}</li>`;
  const part = (s: Part) => {
    if (s.choices)
      return `<div class="choices">${s.choices
        .map((c) => `<div class="choice"><${sub === "h3" ? "h4" : "h3"}>${esc(c.title)}</${sub === "h3" ? "h4" : "h3"}><p>${inline(c.text)}</p><pre><code>${esc(c.command)}</code></pre></div>`)
        .join("")}</div>`;
    if (s.prompt) return `<blockquote class="prompt"><p>${inline(s.prompt)}</p></blockquote>`;
    return s.command ? `<pre><code>${esc(s.command)}</code></pre>` : `<p>${inline(s.text ?? "")}</p>`;
  };
  return `
<section class="panel setup${level === 1 ? " setup--page" : ""}" id="${block.id}" aria-labelledby="${block.id}-title">${title}
  ${block.intro ? `<p>${inline(block.intro)}</p>` : ""}
  <${sub}>Where</${sub}>
  <p>${inline(block.where)}</p>
  <${sub}>You need</${sub}>
  <ul class="needs">${block.need.map(need).join("")}</ul>
  <${sub}>Do</${sub}>
  <ol class="do">${block.steps.map((st) => `<li>${st.map(part).join("")}</li>`).join("\n  ")}</ol>
  ${block.scope ? `<${sub}>Scope</${sub}>\n  <p>${inline(block.scope)}</p>` : ""}
  <${sub}>It worked if</${sub}>
  ${block.worked.map((w) => `<p>${inline(w)}</p>`).join("\n  ")}
  ${block.next.map((n) => `<p>${inline(n)}</p>`).join("\n  ")}
  <${sub}>If it didn't</${sub}>
  <ul>${block.failed.map((f) => `<li>${inline(f)}</li>`).join("")}</ul>
</section>`;
}

export const SETUP_CSS = `
.setup h3, .setup--page h2 { font-size: 14px; margin-top: 16px; }
.setup--page h2:first-child { margin-top: 0; }
.setup ul { margin: 0 0 12px; padding-left: 20px; }
/* Do: numbered steps, in order. A step's parts (text, commands, choices, a prompt) sit inside its number. */
.setup ol.do { margin: 0 0 12px; padding-left: 24px; }
.setup ol.do > li { margin: 0 0 16px; }
.setup ol.do > li::marker { font-weight: 600; }
.setup ol.do > li > :last-child { margin-bottom: 0; }
/* Commands wrap rather than scroll, so nothing needs scrolling sideways, at any width. Copying keeps them whole. */
.setup pre, .setup pre code { white-space: pre-wrap; overflow-wrap: anywhere; }
.choices { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 0 0 12px; }
.choice { min-width: 0; border: 1px solid var(--color-border-default); border-radius: var(--radius-sm); padding: 12px 16px; }
.choice h3, .choice h4 { margin: 0 0 4px; font-size: 13px; }
.choice pre { margin: 0; }
@media (max-width: 720px) { .choices { grid-template-columns: 1fr; } }
`;

/** A prompt to ask an AI tool, inside a step (it sits among the AI page's rules, so a page adds it where they were). */
export const PROMPT_CSS = `
.prompt { margin: 0 0 16px; padding: 12px 16px; border-left: 3px solid var(--color-accent-default); background: var(--color-surface-hover); }
.prompt p { margin: 0; }
`;

/** A setup block, with the same headings in the same order as on the website. */
export function setupMarkdown(block: SetupBlock, level: number): string {
  const h = "#".repeat(level);
  const fence = (command: string) => `\`\`\`${command.trimStart().startsWith("{") ? "json" : command.startsWith("import ") ? "tsx" : "bash"}\n${command}\n\`\`\``;
  const out: string[] = [];
  if (block.intro) out.push(block.intro, "");
  out.push(`${h} Where`, "", block.where, "", `${h} You need`, "");
  for (const n of block.need)
    out.push(
      n.check
        ? `- **${n.what}.** Check${n.checkWhat ? ` ${n.checkWhat}` : ""} with \`${n.check}\`: it shows ${n.expect}.${n.get ? ` If not, ${n.get}` : ""}`
        : `- **${n.what}.**${n.get ? ` ${n.get}` : ""}`
    );
  out.push("", `${h} Do`, "");
  // Each step is a numbered item; its later parts are indented under the number, so they stay inside it.
  const indent = (text: string) => text.split("\n").map((line) => (line ? `   ${line}` : line)).join("\n");
  block.steps.forEach((step, i) => {
    const parts: string[] = [];
    for (const part of step) {
      if (part.choices) for (const c of part.choices) parts.push(`**${c.title}.** ${c.text}`, fence(c.command));
      else if (part.prompt) parts.push(`> ${part.prompt}`);
      else if (part.command) parts.push(fence(part.command));
      else parts.push(part.text ?? "");
    }
    const [first, ...rest] = parts;
    out.push(`${i + 1}. ${first}`, "", ...rest.flatMap((p) => [indent(p), ""]));
  });
  if (block.scope) out.push(`${h} Scope`, "", block.scope, "");
  out.push(`${h} It worked if`, "", ...block.worked.flatMap((w) => [w, ""]), ...block.next.flatMap((n) => [n, ""]));
  out.push(`${h} If it didn't`, "", ...block.failed.map((f) => `- ${f}`));
  return out.join("\n");
}
