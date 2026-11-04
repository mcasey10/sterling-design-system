// Path check: no local path in any text file of the repository or the built site (files.mjs says which).
//
// Reported: every Windows drive path (with backslashes or slashes, doubled or not), a network share, a home folder on
// macOS or Linux, a Windows user folder in the Git Bash or WSL form, and the user name, when one is given.
// Allowed, as the maintainer's own scan allows them:
//   • a drive root alone (it names no folder);
//   • a path inside a standard install folder (Program Files, Program Files (x86), on the C drive);
//   • a path inside an allowed folder: the list stays outside the repository (it names folders on one computer), and
//     comes from the argument foundry.config.json names, else its environment variable (checks.terms.paths
//     .allowedFolders); one folder per line;
//   • a user folder written as a placeholder: an ellipsis, "...", <you>, <name>, name, or you;
//   • anything in a file the config allows to hold paths (checks.terms.paths.allowedIn); its matches are listed as
//     accepted. Folders the config marks notChecked are skipped.
// Any other user folder is reported whether or not a user name is given. The user name comes from the argument or
// environment variable the config names (checks.terms.paths.userName); without one it isn't looked for, and the
// summary says so. A path is never printed: a finding names the file, the line, and what was found.
//
// Usage: foundry check:paths [--allowed-folders <file>] [--user-name <name>] [--list]
//        (--list prints every match, allowed or not, with the reason)

import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../config/load.mjs";
import { howToPass, lines, listFile, readList, textFiles } from "./files.mjs";

const { root, config } = loadConfig();
const args = process.argv.slice(2);
const listAll = args.includes("--list");
const P = config.checks?.terms?.paths ?? {};

const BS = "\\";
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
/** A user folder written as a placeholder. */
const PLACEHOLDERS = ["\u2026", "...", "<you>", "<name>", "name", "you"];
/** Standard install folders, on the C drive. */
const STANDARD = ["Program Files", "Program Files (x86)"].map((name) => `C:${BS}${name}`);
const foldersFile = listFile(P.allowedFolders, args);
const ALLOWED = foldersFile ? readList(foldersFile).map(({ value }) => value) : [];
const userName = listFile(P.userName, args);

/** A drive path: a letter, a colon, slashes or backslashes, then everything up to a space, quote or bracket. */
const DRIVE = /(?<![A-Za-z0-9])[A-Za-z]:[\\/]+[^\s`'"|<>,;*(){}[\]]*/g;
const placeholder = `(?!(?:${PLACEHOLDERS.map(escape).join("|")})/)`;
/** Found once per line each. */
const OTHER = [
  // two backslashes, a server name, a backslash, a folder (not a JSON-escaped drive path or regex text)
  [/(?<![A-Za-z0-9:\\])\\\\[A-Za-z][A-Za-z0-9._$-]+\\[A-Za-z]/, "a network share"],
  [new RegExp(`(?<![A-Za-z0-9.])/(?:Users|home)/${placeholder}[A-Za-z0-9._-]+/`), "a home folder"],
  [new RegExp(`(?<![A-Za-z0-9.])/(?:mnt/)?[A-Za-z]/[Uu]sers/${placeholder}[A-Za-z0-9._-]+/`), "a user folder (Git Bash or WSL form)"],
  ...(userName ? [[new RegExp(`(?<![A-Za-z0-9])${escape(userName)}(?![A-Za-z0-9])`), "the user name"]] : []),
];

/** Backslashes for slashes, and no doubled backslashes. */
const single = (text) => {
  let out = text.split("/").join(BS);
  while (out.includes(BS + BS)) out = out.split(BS + BS).join(BS);
  return out;
};
/** Why a drive path is allowed, or null. `tail` is the rest of the line from it (a path may hold a space). */
function allowedBecause(path, tail) {
  let p = single(path);
  while (p && `${BS}.:)]`.includes(p[p.length - 1])) p = p.slice(0, -1);
  if (!/[A-Za-z0-9]/.test(p.slice(2))) return "a drive root alone";
  const low = single(tail).toLowerCase();
  const inside = (folder) => low.startsWith(folder.toLowerCase()) && !/[A-Za-z0-9_(-]/.test(low[folder.length] ?? "");
  if (ALLOWED.some(inside)) return "inside an allowed folder";
  if (STANDARD.some(inside)) return "inside a standard install folder";
  const parts = low.split(BS);
  if (parts.length > 3 && parts[1] === "users" && PLACEHOLDERS.includes(parts[2])) return "a placeholder user folder";
  return null;
}

const problems = [];
for (const file of P.allowedIn ?? []) {
  if (!existsSync(join(root, file))) problems.push(`checks.terms.paths.allowedIn names ${file}, which isn't there`);
}
const skipped = (file) => (P.notChecked ?? []).some((folder) => file.startsWith(folder));
const { files, site } = textFiles(root, config);
const reasons = {};
const matches = [];
let checked = 0;
for (const { file, text } of files) {
  if (skipped(file)) continue;
  checked++;
  const fileAllowed = (P.allowedIn ?? []).includes(file);
  lines(text).forEach((line, i) => {
    const where = `${file}:${i + 1}`;
    const found = [];
    for (const m of line.matchAll(DRIVE)) found.push(["a Windows path", allowedBecause(m[0], line.slice(m.index))]);
    for (const [pattern, what] of OTHER) if (pattern.test(line)) found.push([what, null]);
    for (const [what, because] of found) {
      const reason = because ?? (fileAllowed ? "in a file allowed to hold paths" : null);
      if (reason) reasons[reason] = (reasons[reason] ?? 0) + 1;
      else problems.push(`${where}: ${what}`);
      matches.push(`${where}: ${what}, ${reason ? `allowed (${reason})` : "NOT allowed"}`);
    }
  });
}

if (listAll) for (const match of matches) console.log(`  ${match}`);
for (const problem of problems) console.error(`  ✗ ${problem}`);
const allowedCount = Object.values(reasons).reduce((a, b) => a + b, 0);
const breakdown = Object.entries(reasons).map(([reason, n]) => `${reason}: ${n}`).join(", ");
const notes = [
  foldersFile ? `${ALLOWED.length} allowed folders` : `no allowed folders (pass ${howToPass(P.allowedFolders)})`,
  userName ? "the user name looked for" : `the user name NOT looked for (pass ${howToPass(P.userName, "name")})`,
  ...((P.notChecked ?? []).length ? [`not checked: ${P.notChecked.join(", ")}`] : []),
];
console.log(
  `check:paths: ${checked} files (the repository${site ? " and the built site" : "; the site isn't built"}); ${notes.join("; ")} — ${matches.length} local path(s) found, ${allowedCount} allowed${breakdown ? ` (${breakdown})` : ""} — ${problems.length} problem(s).`
);
process.exit(problems.length ? 1 : 0);
