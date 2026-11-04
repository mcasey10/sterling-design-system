// Excerpts read from a design system's files when its site builds, never pasted by hand. A selector names what to
// take, and fails if it finds nothing, or more than one thing, so a renamed key or symbol can't silently drop an
// excerpt:
// drop an excerpt:
//   • a TypeScript entry: the `"Chip/Status": {` key, up to its matching brace;
//   • a JSON path, shortened to the keys the page shows (the rest become "…");
//   • whole lines, each matching one pattern exactly once ("…" between lines that aren't next to each other);
//   • a code symbol (`export const TONES`) up to its matching brace, or one line of JSX.
// Code can be read from a commit (atCommit, asDelivered: the latter also requires the current file to show the same
// lines). That needs the repository's history (a CI checkout with fetch-depth: 0). A page's excerpt functions throw
// ExcerptError; runExcerpts collects their messages for check:excerpts.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** A file as text, from the root, with LF line ends. */
export const readText = (root: string, path: string) => readFileSync(resolve(root, path), "utf8").replace(/\r\n/g, "\n");

export interface Excerpt {
  /** The file it comes from, from the repository root. */
  source: string;
  /** For an excerpt read from a commit. */
  commit?: string;
  /** What this excerpt shows, in a few words. */
  label: string;
  language: "ts" | "tsx" | "json" | "text";
  text: string;
}

export class ExcerptError extends Error {}
export const fail = (message: string): never => {
  throw new ExcerptError(message);
};

// ------------------------------------------------------------------ selectors

/** Removes the indentation every line shares. */
function dedent(text: string): string {
  const lines = text.split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  return lines.map((l) => l.slice(indent)).join("\n");
}

/** From the line at `start` to the line that closes the brace it opens. Braces inside strings don't count. */
function toClosingBrace(lines: string[], start: number, what: string): string {
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (quote) {
        if (ch === "\\") c++;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === "/" && line[c + 1] === "/") break;
      else if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) return dedent(lines.slice(start, i + 1).join("\n"));
    }
  }
  return fail(`${what}: no closing brace`);
}

/** The one line index matching `pattern`. */
function oneLine(lines: string[], pattern: RegExp, what: string): number {
  const found = lines.flatMap((line, i) => (pattern.test(line) ? [i] : []));
  if (found.length !== 1) fail(`${what}: ${pattern} matches ${found.length} lines, not 1`);
  return found[0];
}

/** A TypeScript object entry: `"<key>": {` up to its matching brace. */
export function tsEntry(text: string, key: string, what: string): string {
  const lines = text.split("\n");
  const escaped = key.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  return toClosingBrace(lines, oneLine(lines, new RegExp(`^\\s*"${escaped}": \\{`), what), what);
}

/** A declaration (`export const TONES`) up to its matching brace. */
export function codeSymbol(text: string, declaration: string, what: string): string {
  const lines = text.split("\n");
  return toClosingBrace(lines, oneLine(lines, new RegExp(`^\\s*${declaration}\\b`), what), what);
}

/**
 * Lines, each matching one pattern exactly once, in file order; "…" between lines that aren't next to each other.
 * Each run of neighbouring lines loses its own shared indentation, since runs can come from different depths.
 */
export function someLines(text: string, patterns: RegExp[], what: string, gap = "…"): string {
  const lines = text.split("\n");
  const picked = [...new Set(patterns.map((p) => oneLine(lines, p, what)))].sort((a, b) => a - b);
  const out: string[] = [];
  let run: string[] = [];
  picked.forEach((index, n) => {
    const skipped = n > 0 ? lines.slice(picked[n - 1] + 1, index) : [];
    if (skipped.length) {
      out.push(dedent(run.join("\n")));
      // Lines left out become "…"; when they are only blank lines, a blank line.
      out.push(skipped.every((l) => !l.trim()) ? "" : gap);
      run = [];
    }
    run.push(lines[index]);
  });
  out.push(dedent(run.join("\n")));
  return out.join("\n");
}

/** The one item in a list that `matches`. */
export function findOne<T>(items: T[], matches: (item: T) => boolean, what: string): T {
  const found = items.filter(matches);
  if (found.length !== 1) fail(`${what}: ${found.length} matches, not 1`);
  return found[0];
}

/**
 * Which parts of a JSON value to show. `true` shows it whole. An object names the keys to keep, in the value's
 * order; every key it names must be there. An array spec shows the first `first` items, each shortened by `each`.
 * What isn't shown becomes "…".
 */
export type Shape = true | { [key: string]: Shape } | { $first?: number; $each?: Shape };

const INLINE = 100;
/** JSON on one line, spaced for reading. */
function inline(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(inline).join(", ")}]`;
  if (value && typeof value === "object") return `{ ${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${inline(v)}`).join(", ")} }`;
  return JSON.stringify(value);
}
/** JSON with short objects and arrays on one line. */
export function stringify(value: unknown, indent: string): string {
  const flat = inline(value);
  if (value === null || typeof value !== "object" || flat.length + indent.length <= INLINE) return flat;
  const inner = indent + "  ";
  if (Array.isArray(value)) return `[\n${value.map((v) => inner + stringify(v, inner)).join(",\n")}\n${indent}]`;
  return `{\n${Object.entries(value).map(([k, v]) => `${inner}${JSON.stringify(k)}: ${stringify(v, inner)}`).join(",\n")}\n${indent}}`;
}

/** A JSON value, shortened to `shape`. */
export function shortJson(value: unknown, shape: Shape, what: string, indent = ""): string {
  if (shape === true || value === null || typeof value !== "object") return stringify(value, indent);
  const inner = indent + "  ";
  if (Array.isArray(value)) {
    const spec = shape as { $first?: number; $each?: Shape };
    const shown = value.slice(0, spec.$first ?? value.length).map((v, i) => inner + shortJson(v, spec.$each ?? true, `${what}[${i}]`, inner));
    if (shown.length < value.length) shown.push(`${inner}…`);
    return `[\n${shown.join(",\n")}\n${indent}]`;
  }
  const spec = shape as Record<string, Shape>;
  for (const key of Object.keys(spec)) if (!(key in (value as object))) fail(`${what}: no key "${key}"`);
  const entries = Object.entries(value as object);
  const shown = entries.filter(([k]) => k in spec).map(([k, v]) => `${inner}${JSON.stringify(k)}: ${shortJson(v, spec[k], `${what}.${k}`, inner)}`);
  if (shown.length < entries.length) shown.push(`${inner}…`);
  return `{\n${shown.join(",\n")}\n${indent}}`;
}

/** A file as it was in a commit. Needs the repository's history. */
export function atCommit(root: string, commit: string, path: string): string {
  try {
    return execFileSync("git", ["show", `${commit}:${path}`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).replace(/\r\n/g, "\n");
  } catch {
    return fail(`can't read ${path} at ${commit}: the checkout needs the full history (fetch-depth: 0)`);
  }
}

/** Code as delivered in `commit`, which must be identical in the current file. */
export function asDelivered(root: string, commit: string, path: string, label: string, select: (text: string) => string, language: Excerpt["language"] = "tsx"): Excerpt {
  const delivered = select(atCommit(root, commit, path));
  const now = select(readText(root, path));
  if (now !== delivered) fail(`${path}: "${label}" has changed since ${commit}; the page says these lines are as delivered`);
  return { source: path, commit, label, language, text: delivered };
}

/** Runs each excerpt function; the messages of those whose selectors fail. Any other error is thrown. */
export function runExcerpts(steps: (() => unknown)[]): string[] {
  const problems: string[] = [];
  const run = (fn: () => unknown) => {
    try {
      fn();
    } catch (error) {
      if (error instanceof ExcerptError) problems.push(error.message);
      else throw error;
    }
  };
  for (const step of steps) run(step);
  return problems;
}
