// What the term and path checks read, and where their lists come from.
//
// The files: every text file of the design system's repository (tracked, and new files git doesn't ignore), then the
// built site (`site.out`, when it has been built), without its Storybook (`site.storybook.path`): the pages, text,
// JSON, CSS and scripts a browser reads. A file that isn't UTF-8 text is skipped; decks are check:decks's job.
//
// The lists stay outside the repository: each comes from the argument the config names, else its environment
// variable. A list file has one entry per line; blank lines and lines starting with "#" are skipped.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Never read as text: pictures, fonts, archives, decks. */
const BINARY = /\.(png|jpe?g|gif|ico|woff2?|ttf|tgz|zip|pptx|pdf)$/i;
/** In the built site, the files a browser reads as text. */
const SITE_TEXT = /\.(html|txt|json|css|js)$/;
const utf8 = new TextDecoder("utf-8", { fatal: true });

/** Every file under a folder, as paths relative to `root` with forward slashes, in a stable order. */
function walk(root, folder, skip) {
  const out = [];
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) {
      if (`${path}/` !== skip) out.push(...walk(root, path, skip));
    } else out.push(path);
  }
  return out;
}

/**
 * The files to read: { files: [{ file, text }], site } (`site`: whether the built site was read). Paths are relative
 * to the design system's root, with forward slashes.
 */
export function textFiles(root, config) {
  const tracked = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter((file) => file && !BINARY.test(file));
  const out = config.site?.out;
  const site = Boolean(out && existsSync(join(root, out)));
  const skip = site && config.site.storybook?.path ? `${out}/${config.site.storybook.path.replace(/\/?$/, "/")}` : null;
  const built = site ? walk(root, out, skip).filter((file) => SITE_TEXT.test(file)) : [];
  const seen = new Set();
  const files = [];
  for (const file of [...tracked, ...built]) {
    if (seen.has(file)) continue;
    seen.add(file);
    let text;
    try {
      text = utf8.decode(readFileSync(join(root, file)));
    } catch {
      continue;
    }
    files.push({ file, text });
  }
  return { files, site };
}

/**
 * A text's lines, split where Python's str.splitlines splits (so line numbers agree with the scans these checks
 * replaced): \n, \r\n, \r, and the other line and paragraph separators.
 */
export const lines = (text) => text.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/);

/** The file a list comes from: the argument the source names (followed by the file), else its environment variable. */
export function listFile(source, args) {
  if (!source) return null;
  const at = source.argument ? args.indexOf(source.argument) : -1;
  if (at !== -1) return args[at + 1] ?? null;
  return (source.environment && process.env[source.environment]) || null;
}

/** A list file's entries: { value, line }, trimmed; blank lines and "#" lines skipped. */
export function readList(file) {
  return readFileSync(file, "utf8")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((text, i) => ({ value: text.trim(), line: i + 1 }))
    .filter((entry) => entry.value && !entry.value.startsWith("#"));
}

/** How to pass a list, for a message: "--banned <file>", or the environment variable. */
export const howToPass = (source, what = "file") =>
  [source?.argument && `${source.argument} <${what}>`, source?.environment].filter(Boolean).join(" or ") || "(the config names no argument)";
