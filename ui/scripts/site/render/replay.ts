// A replay of an AI session (a replay record, release.replay.record): its events grouped into the design system's
// phases, each event as an item (a note, a tool call, or an MCP call with its answer), and the request's paragraphs.

import { esc } from "../../../../scripts/lib/page-shell.mjs";

export interface DemoEvent {
  at: number;
  kind: "mcp" | "note" | "tool";
  tool?: string;
  arguments?: Record<string, unknown>;
  answer?: string;
  answerChars?: number;
  what?: string;
  text?: string;
}
export interface DemoSession {
  answersLabel: string;
  session: { date: string; tool: string; model: string; mode: string; durationSeconds: number };
  request: { opening: string; full: string };
  report: string;
  events: DemoEvent[];
}

/** Each event's phase: `phaseOf` for every event but a note; a note goes with what follows it (the last phase at the end). */
export function phases<P extends string>(events: DemoEvent[], ids: readonly P[], phaseOf: (e: DemoEvent) => P): Map<P, DemoEvent[]> {
  const assigned: (P | null)[] = events.map((e) => (e.kind === "note" ? null : phaseOf(e)));
  for (let i = events.length - 1; i >= 0; i--) if (assigned[i] === null) assigned[i] = assigned[i + 1] ?? ids[ids.length - 1];
  const out = new Map<P, DemoEvent[]>(ids.map((id) => [id, []]));
  events.forEach((e, i) => out.get(assigned[i]!)!.push(e));
  return out;
}

/** A paragraph of the request. A short first line without a full stop is a heading in the original ("What the screen is for"). */
export function requestParagraph(paragraph: string): string {
  const [first, ...rest] = paragraph.split("\n");
  const heading = rest.length > 0 && first.length < 40 && !/[.:]$/.test(first.trim());
  return heading ? `<p><strong>${esc(first)}</strong><br>${esc(rest.join(" "))}</p>` : `<p>${esc(paragraph.replace(/\n/g, " "))}</p>`;
}

/** The session's own words, with its `backticks` shown as code. */
export const withCode = (text: string) => esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function demoEvent(e: DemoEvent): string {
  const when = `<span class="when">+${clock(e.at)}</span>`;
  if (e.kind === "note") return `<li class="event event--note">${when}<blockquote><p>${withCode(e.text ?? "")}</p></blockquote></li>`;
  if (e.kind === "tool") return `<li class="event event--tool">${when}<span>${esc(e.what ?? e.tool ?? "")}</span></li>`;
  const args = JSON.stringify(e.arguments ?? {}).replace(/,"/g, ', "').replace(/":/g, '": ').replace(/^\{"/, '{ "').replace(/\}$/, " }");
  const call = `${e.tool}(${args === "{}" ? "" : args})`;
  return `<li class="event event--mcp">${when}<details><summary><code>${esc(call)}</code></summary>
  <p class="answer-label">The answer, shortened (${(e.answerChars ?? 0).toLocaleString("en-US")} characters in full):</p>
  <pre><code>${esc(e.answer ?? "")}</code></pre></details></li>`;
}

/** The list of events in a step: `<ol class="events">`. */
export const REPLAY_CSS = `
.events { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 6px; }
.event { display: grid; grid-template-columns: 4.5em 1fr; gap: 8px; align-items: baseline; font-size: 13px; }
.when { color: var(--color-text-secondary); font-variant-numeric: tabular-nums; }
.event blockquote { margin: 0; padding: 0 0 0 12px; border-left: 2px solid var(--color-border-strong); }
.event blockquote p { margin: 0; }
.event--tool span { color: var(--color-text-secondary); }
.event details summary { cursor: pointer; }
.event details summary code { font-size: 12px; }
.answer-label { margin: 8px 0 4px; color: var(--color-text-secondary); }
.event pre, .event pre code { white-space: pre-wrap; overflow-wrap: anywhere; }
.event pre { margin: 0; }
@media (max-width: 720px) { .event { grid-template-columns: 1fr; gap: 2px; } }
`;
