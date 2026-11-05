#!/usr/bin/env node
// Builds the React target's package (targets.react.package in foundry.config.json: sterling-ui for Sterling) in its
// folder (package.out) and packs it into a tarball an application can install (npm install ./<name>-<version>.tgz).
// Nothing is published: the package is marked private.
//   dist/index.js        Every component, as one ES module (built by the target's Vite config, package.vite)
//   dist/types/          Type declarations for every component and prop (the target's tsconfig, package.declarations)
//   dist/styles.css      The stylesheets in package.styles, in order, then every component's CSS (package.builtCss)
//   dist/fonts.css       The web fonts (package.fonts), with the font files and their license in dist/fonts/
// The target's own scripts (package.prepare), Vite and tsc run in the target's folder, with npm and npx.
//
// Usage: npm run package   (from ui/, or the repo root)

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { reactTarget } from "../../foundry/targets/react/target.mjs";

const { target, folder: ui, path, fromFolder } = reactTarget();
const PACKAGE = target.package;
const out = path(PACKAGE.out);
const dist = resolve(out, "dist");
function run(command, args) {
  const result = spawnSync(command, args, { cwd: ui, stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const read = (file) => readFileSync(path(file), "utf8");

rmSync(out, { recursive: true, force: true });
for (const script of PACKAGE.prepare ?? []) run("npm", ["run", script]);
run("npx", ["vite", "build", "--config", fromFolder(PACKAGE.vite), "--logLevel", "warn"]);
run("npx", ["tsc", "-p", fromFolder(PACKAGE.declarations)]);

// One stylesheet: the listed ones first (the tokens, so everything after them can use them), then the components'.
writeFileSync(resolve(dist, "styles.css"), [...PACKAGE.styles.map(read), readFileSync(resolve(dist, PACKAGE.builtCss), "utf8")].join("\n"));
rmSync(resolve(dist, PACKAGE.builtCss));

// The fonts, beside a stylesheet that points at them.
const fonts = PACKAGE.fonts;
mkdirSync(resolve(dist, "fonts"), { recursive: true });
const fontsCss = read(fonts.css).replace(/url\("[^"]*\/([^"/]+\.woff2)"\)/g, (_, file) => {
  copyFileSync(resolve(path(fonts.from), file), resolve(dist, "fonts", file));
  return `url("./fonts/${file}")`;
});
if (/node_modules/.test(fontsCss)) throw new Error(`${basename(fonts.css)} still points into node_modules`);
writeFileSync(resolve(dist, "fonts.css"), fontsCss);
copyFileSync(path(fonts.license), resolve(dist, "fonts", basename(fonts.license)));

// package.json, its fields in this order. The version, license and dependency ranges are the target's own.
const source = JSON.parse(readFileSync(resolve(ui, "package.json"), "utf8"));
const pkg = {
  name: PACKAGE.name,
  version: source.version,
  // Not on a package registry: installed from the tarball.
  private: true,
  license: source.license,
  description: PACKAGE.description,
  type: "module",
  main: "./dist/index.js",
  module: "./dist/index.js",
  types: PACKAGE.types,
  exports: {
    ".": { types: PACKAGE.types, import: "./dist/index.js" },
    "./styles.css": "./dist/styles.css",
    "./fonts.css": "./dist/fonts.css",
  },
  sideEffects: ["*.css"],
  files: ["dist", "README.md", "LICENSE"],
  peerDependencies: PACKAGE.peerDependencies,
  dependencies: Object.fromEntries((PACKAGE.dependenciesFromTarget ?? []).map((name) => [name, source.dependencies[name]])),
};
writeFileSync(resolve(out, "package.json"), JSON.stringify(pkg, null, 2) + "\n");
copyFileSync(path(PACKAGE.license), resolve(out, "LICENSE"));
copyFileSync(path(PACKAGE.readme), resolve(out, "README.md"));

const pack = spawnSync("npm", ["pack", "--silent"], { cwd: out, encoding: "utf8", shell: process.platform === "win32" });
if (pack.status !== 0) {
  console.error(pack.stderr);
  process.exit(pack.status ?? 1);
}
const tarball = pack.stdout.trim().split("\n").pop();
console.log(`Built ${PACKAGE.out}/${tarball}: ${readdirSync(dist).join(", ")}.`);
