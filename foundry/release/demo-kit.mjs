#!/usr/bin/env node
// Builds the demo kit (release.demoKit in foundry.config.json; for Sterling, demo/kit/): everything a team outside
// the design system would have, and nothing else. A fresh AI session in a copy of that folder builds a screen from
// it (for Sterling, demo/README.md has the steps).
//   <package tarball>       The code package, named like release.assets.package, from demoKit.package
//   mcp/server.js           The MCP server (<mcp.folder>/dist/server.js)
//   data/<file>             The example's data (demoKit.data)
//   <demoKit.imageAs>       The designer's screen (demoKit.image)
//   the template            The app scaffold and the session's settings (demoKit.template)
// First it runs demoKit.prepare (npm scripts, in order), so the kit can't carry a stale package, server, or data
// file. The template's settings deny what the session may not use. The folders the session must not read are this
// machine's own, so they come from demoKit.localSettings, which is never committed, and exist only in the built kit.
//
// Usage: foundry demo:kit

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { loadConfig } from "../config/load.mjs";

const { root, config } = loadConfig();
if (!config.release?.demoKit) {
  console.error("foundry.config.json has no release.demoKit: there is no demo kit to build.");
  process.exit(1);
}
const K = config.release.demoKit;
const kit = resolve(root, K.out);
const at = (...parts) => resolve(root, ...parts);
function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd: at(cwd), stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The parts, built fresh so the kit can't carry a stale package, server, or data file.
for (const { folder, script } of K.prepare ?? []) run("npm", ["run", script], folder);

rmSync(kit, { recursive: true, force: true });
cpSync(at(K.template), kit, { recursive: true });

// The package tarball: the file in demoKit.package named like release.assets.package ("<name>-{version}.tgz"),
// whatever its version.
const [before, after] = config.release.assets.package.split("{version}");
const packageName = before.replace(/-$/, "");
const tarballName = new RegExp(`^${escapeRegExp(before)}.*${escapeRegExp(after)}$`);
const tarball = readdirSync(at(K.package)).find((file) => tarballName.test(file));
if (!tarball) throw new Error(`${K.package} has no ${packageName} tarball`);
copyFileSync(at(K.package, tarball), resolve(kit, tarball));
const pkgPath = resolve(kit, "package.json");
const pkgText = readFileSync(pkgPath, "utf8");
if (!pkgText.includes(K.tarballPlaceholder)) throw new Error(`${K.template}/package.json has no ${K.tarballPlaceholder} placeholder`);
writeFileSync(pkgPath, pkgText.replace(K.tarballPlaceholder, tarball));

// The template's lockfile, so every copy of the kit installs the same versions with `npm ci`. It records the
// tarball's hash: if the package has changed, regenerate the lockfile (demoKit.readme says how).
const lockPath = resolve(kit, "package-lock.json");
if (existsSync(lockPath)) {
  const lockText = readFileSync(lockPath, "utf8").replaceAll(K.tarballPlaceholder, tarball);
  writeFileSync(lockPath, lockText);
  const locked = JSON.parse(lockText).packages?.[`node_modules/${packageName}`]?.integrity;
  const actual = "sha512-" + createHash("sha512").update(readFileSync(resolve(kit, tarball))).digest("base64");
  if (locked !== actual) throw new Error(`${K.template}/package-lock.json doesn't match ${tarball} (it records ${locked}). Regenerate it: see ${K.readme}.`);
}

mkdirSync(resolve(kit, "mcp"), { recursive: true });
copyFileSync(at(config.mcp.folder, "dist/server.js"), resolve(kit, "mcp/server.js"));
mkdirSync(resolve(kit, "data"), { recursive: true });
copyFileSync(at(K.data), resolve(kit, "data", basename(K.data)));
mkdirSync(dirname(resolve(kit, K.imageAs)), { recursive: true });
copyFileSync(at(K.image), resolve(kit, K.imageAs));
writeFileSync(resolve(kit, ".gitignore"), "node_modules/\ndist/\n");

// This machine's folders the session must not read, from the local setting.
const localPath = at(K.localSettings);
const settingsPath = resolve(kit, ".claude/settings.json");
const settings = JSON.parse(readFileSync(settingsPath, "utf8"));
let denied = [];
if (existsSync(localPath)) {
  const local = JSON.parse(readFileSync(localPath, "utf8"));
  const absolute = (path) => {
    if (!/^\/\/[^/]/.test(path)) throw new Error(`${K.localSettings}: "${path}" must be an absolute path with a leading double slash, e.g. //c/Users/name/project`);
    return path.replace(/\/+$/, "");
  };
  // A folder: everything inside it. A file: that file (a folder rule, path/**, never matches a file).
  for (const path of local.denyPaths ?? []) settings.permissions.deny.push(`Read(${absolute(path)}/**)`, `Edit(${absolute(path)}/**)`);
  for (const path of local.denyFiles ?? []) settings.permissions.deny.push(`Read(${absolute(path)})`, `Edit(${absolute(path)})`);
  denied = [...(local.denyPaths ?? []), ...(local.denyFiles ?? [])];
  writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n");
}

console.log(`\nBuilt ${K.out}/ with ${tarball}, mcp/server.js, the data, and the design.`);
console.log(
  denied.length
    ? `Its settings deny reading ${denied.length} local folder(s) and file(s) from ${K.localSettings}, the web, the Figma servers, and Claude in Chrome.`
    : `WARNING: ${K.localSettings} is missing, so the kit denies the web and the Figma servers but NO local folders.\n` +
        `Copy ${K.localExample} to ${K.localSettings}, list this repository's path, and build again.`
);
