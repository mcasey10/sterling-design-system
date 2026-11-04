// Foundry's framework tests on a design system's built server (mcp:build's output, found from foundry.config.json):
// the bundled data is a current copy of the export; the --version line; no network code; and the file running alone
// over stdio under its Release name (mcp.releaseFile). The aliases point at the design system (`foundry mcp:test`).

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import PROFILE from "@foundry-mcp/profile";
import { loadConfig } from "../../config/load.mjs";
import type { FoundryConfig } from "../../config/types";
import { VERSION_LINE } from "../src/server";
import { TOOL_NAMES } from "../src/tool-names";

const loaded = loadConfig();
const root: string = loaded.root;
const config = loaded.config as FoundryConfig;
const here = resolve(root, config.mcp!.folder);
const exported = resolve(root, config.ai!.out);
const bundle = join(here, "dist/server.js");
const FILES = config.ai!.files;
const releaseFile = config.mcp!.releaseFile!;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const sha = (dir: string) => {
  const hash = createHash("sha256");
  for (const file of FILES) hash.update(readFileSync(join(dir, file)));
  return hash.digest("hex");
};

test("the bundled data is a current copy of the export", () => {
  for (const file of FILES) {
    assert.ok(readFileSync(join(here, "data", file)).equals(readFileSync(join(exported, file))), `${config.mcp!.folder}/data/${file} differs from ${config.ai!.out}/${file}: run the build`);
  }
  const meta = JSON.parse(readFileSync(join(here, "data/meta.json"), "utf8"));
  const index = JSON.parse(readFileSync(join(exported, "index.json"), "utf8"));
  assert.equal(meta.hash, sha(exported));
  assert.equal(meta.exportVersion, index.version);
  assert.equal(meta.version, JSON.parse(readFileSync(join(here, "package.json"), "utf8")).version);
  assert.equal(meta.version, JSON.parse(readFileSync(resolve(root, config.designSystem.versionFrom), "utf8")).version, "the server and the design system have the same version");
});

test("the built server reports its version and the hash of the export", () => {
  const line = execFileSync(process.execPath, [bundle, "--version"], { encoding: "utf8" }).trim();
  assert.equal(line, VERSION_LINE);
  assert.ok(line.endsWith(`data ${sha(exported)}`), "dist/server.js was built from an older export: run the build");
  // The date is the release's, or the placeholder until it is set (the release-date check keeps that out of a push).
  const placeholder = escape(config.release?.placeholder ?? "RELEASE-DATE");
  assert.match(line, new RegExp(`^${escape(PROFILE.versionLabel)} \\d+\\.\\d+\\.\\d+ · export \\d+\\.\\d+\\.\\d+, released (\\d{4}-\\d{2}-\\d{2}|${placeholder}) · data [0-9a-f]{64}$`));
});

test("the built server imports no network module and never calls fetch", () => {
  // dist/build.json is esbuild's own account of the bundle (build.mjs writes it): the Node modules it imports at run
  // time and the packages whose code it contains.
  const built = JSON.parse(readFileSync(join(here, "dist/build.json"), "utf8")) as { nodeModules: string[]; packages: string[] };
  const network = ["http", "https", "http2", "net", "tls", "dgram", "dns", "dns/promises", "child_process", "worker_threads", "cluster"];
  assert.deepEqual(built.nodeModules.filter((name) => network.includes(name)), []);
  // And the text of the bundle: no network module is required by name, and nothing calls fetch.
  const source = readFileSync(bundle, "utf8");
  for (const name of network) {
    assert.equal(new RegExp(`(?:from\\s*|require\\(\\s*|import\\(\\s*)["'](?:node:)?${name}["']`).test(source), false, `the bundle imports ${name}`);
  }
  assert.equal(/\bfetch\s*\(/.test(source), false, "the bundle calls fetch");
  assert.equal(/XMLHttpRequest|WebSocket\b/.test(source), false);
});

const temp = mkdtempSync(join(tmpdir(), "foundry-mcp-"));
after(() => rmSync(temp, { recursive: true, force: true }));

test("the built server runs over stdio from a folder with nothing else in it, under its Release name", async () => {
  copyFileSync(bundle, join(temp, releaseFile));
  assert.deepEqual(readdirSync(temp), [releaseFile]);
  assert.ok(execFileSync(process.execPath, [join(temp, releaseFile), "--version"], { cwd: temp, encoding: "utf8" }).startsWith(`${PROFILE.versionLabel} `));
  const transport = new StdioClientTransport({ command: process.execPath, args: [join(temp, releaseFile)], cwd: temp });
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(transport);
  // Closed even when the check fails, or the server it started keeps the test run waiting.
  try {
    assert.deepEqual((await client.listTools()).tools.map((t) => t.name), [...TOOL_NAMES]);
  } finally {
    await client.close();
  }
});
