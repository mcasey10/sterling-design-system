// The fixture runner: a design system's own assertions about its MCP server, as data (foundry.config.json
// `mcp.fixture`; Sterling: mcp/test/fixture.json), run against its server: by direct call to the tools, through the
// protocol, and over stdio against the built file. The aliases point at the design system (`foundry mcp:test`).
//
// A call is { tool, args, error?, checks } (or `forms` with `arg`: the same checks for each form of the argument).
// A check is { path, <op>: value }. The path is dot-separated, with numbers for array items and [field=value] to
// pick the array item whose field has that value. Ops: equals (deep), match (regex), startsWith, endsWith,
// includes (string or array), length, lengthAbove, lengthAtMost, absent, present, everyHas (fields), some (an item
// with these fields), everyIncludes (every string includes it). On an error the checks read { error, suggestions }.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import PROFILE from "@foundry-mcp/profile";
import { loadConfig } from "../../config/load.mjs";
import type { FoundryConfig } from "../../config/types";
import { COMPONENTS, ICONS, INDEX, PATTERNS, SECTIONS } from "../src/data";
import { INSTRUCTIONS, createServer } from "../src/server";
import { TOOL_NAMES } from "../src/tool-names";
import { CATEGORIES, COLLECTIONS, TOOLS, getComponent, getGuideline, getPattern, listComponents, getTokens, search, type Result } from "../src/tools";

type Check = { path: string; [op: string]: unknown };
type Call = { $from?: string; tool: string; args?: Record<string, string>; error?: boolean; forms?: string[]; arg?: string; checks: Check[] };

const loaded = loadConfig();
const root: string = loaded.root;
const config = loaded.config as FoundryConfig;
const F = JSON.parse(readFileSync(resolve(root, config.mcp!.fixture!), "utf8"));
const here = resolve(root, config.mcp!.folder);
const byName = new Map(TOOLS.map((t) => [t.name as string, t]));

/** The value at a path: "components.0.name", "tokens[name=surface/background].value". */
function at(value: any, path: string): any {
  if (!path) return value;
  for (const part of path.match(/[^.[\]]+|\[[^\]]+\]/g) ?? []) {
    if (part.startsWith("[")) {
      const [field, wanted] = part.slice(1, -1).split("=");
      value = Array.isArray(value) ? value.find((item) => String(item?.[field]) === wanted) : undefined;
    } else value = value?.[part];
  }
  return value;
}

function check(subject: any, c: Check, label: string) {
  const v = at(subject, c.path);
  const where = `${label} ${c.path || "(result)"}`;
  if ("equals" in c) assert.deepEqual(v, c.equals, where);
  if ("match" in c) assert.match(String(v), new RegExp(String(c.match)), where);
  if ("startsWith" in c) assert.ok(String(v).startsWith(String(c.startsWith)), `${where}: "${v}" should start with "${c.startsWith}"`);
  if ("endsWith" in c) assert.ok(String(v).endsWith(String(c.endsWith)), `${where}: "${v}" should end with "${c.endsWith}"`);
  if ("includes" in c) assert.ok((v as string | unknown[]).includes(c.includes as never), `${where} should include ${JSON.stringify(c.includes)}`);
  if ("length" in c) assert.equal(v?.length, c.length, where);
  if ("lengthAbove" in c) assert.ok(v.length > (c.lengthAbove as number), `${where}: ${v.length} should be above ${c.lengthAbove}`);
  if ("lengthAtMost" in c) assert.ok(v.length <= (c.lengthAtMost as number), `${where}: ${v.length} should be at most ${c.lengthAtMost}`);
  if (c.absent) assert.equal(v, undefined, where);
  if (c.present) assert.ok(v, `${where} should be present`);
  if ("everyHas" in c) for (const item of v) for (const field of c.everyHas as string[]) assert.ok(item[field], `${where}: an item has no ${field}`);
  if ("some" in c) assert.ok((v as any[]).some((item) => Object.entries(c.some as object).every(([k, x]) => item[k] === x)), `${where} should have ${JSON.stringify(c.some)}`);
  if ("everyIncludes" in c) assert.ok((v as string[]).every((s) => s.includes(String(c.everyIncludes))), `${where}: every item should include "${c.everyIncludes}"`);
}

function runCall(call: Call) {
  const forms = call.forms ? call.forms.map((form) => ({ ...call.args, [call.arg!]: form })) : [call.args ?? {}];
  for (const args of forms) {
    const tool = byName.get(call.tool);
    assert.ok(tool, `no tool ${call.tool}`);
    const result: Result = tool.run(args);
    const label = `${call.tool}(${JSON.stringify(args)})`;
    if (call.error) {
      assert.ok(!result.ok, `${label} should be an error`);
      for (const c of call.checks) check(result, c, label);
    } else {
      assert.ok(result.ok, `${label}: ${result.ok ? "" : result.error}`);
      for (const c of call.checks) check(result.data, c, label);
    }
  }
}

async function connected() {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const server = createServer();
  const client = new Client({ name: "fixture", version: "0.0.0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return { client, close: () => Promise.all([client.close(), server.close()]) };
}
const text = (result: any): string => result.content[0].text;

test("the server presents itself as the fixture says: name, Release file, version label, instructions, tool descriptions", async () => {
  assert.equal(config.mcp!.serverName, F.server.name);
  assert.equal(config.mcp!.releaseFile, F.server.releaseFile);
  assert.equal(PROFILE.versionLabel, F.server.versionLabel);
  const { client, close } = await connected();
  assert.equal(client.getServerVersion()?.name, F.server.name);
  assert.equal(client.getInstructions(), INSTRUCTIONS);
  for (const pattern of F.server.instructions) assert.match(INSTRUCTIONS, new RegExp(pattern));
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name), [...TOOL_NAMES]);
  for (const tool of tools) assert.ok(tool.description && tool.description.length > F.server.descriptionMinLength, tool.name);
  for (const tool of TOOLS) assert.ok(tool.description.length > F.server.descriptionMinLength && tool.title, tool.name);
  await close();
});

test("the bundle's own account of itself is the fixture's: the Node modules it imports and the packages it contains", () => {
  const built = JSON.parse(readFileSync(join(here, "dist/build.json"), "utf8"));
  assert.deepEqual(built.nodeModules, F.bundle.nodeModules);
  assert.deepEqual(built.packages, F.bundle.packages);
});

test("the counts, categories, collections and package are the fixture's", async () => {
  assert.equal(COMPONENTS.length, F.counts.components);
  assert.equal(ICONS.names.length, F.counts.icons);
  assert.equal(SECTIONS.length, F.counts.sections);
  assert.equal(PATTERNS.length, F.counts.patterns);
  assert.deepEqual(CATEGORIES, F.categories);
  assert.deepEqual(COLLECTIONS, F.collections);
  const all: any = (listComponents() as { data: unknown }).data;
  assert.equal(all.package.name, F.package.name);
  assert.deepEqual(all.package.styles, F.package.styles);
  // The install line names the release address by its function in the addresses module, so it is written once.
  const addresses = await import(pathToFileURL(resolve(root, config.addresses!.module)).href);
  assert.equal(all.package.install, `npm install ${addresses[F.package.install.function](INDEX.version)}`);
});

test("the fixture's calls through the protocol answer as it says", async () => {
  const { client, close } = await connected();
  for (const call of F.protocolCalls as Call[]) {
    const result: any = await client.callTool({ name: call.tool, arguments: call.args ?? {} });
    const label = `${call.tool}(${JSON.stringify(call.args ?? {})})`;
    if (call.error) {
      assert.equal(result.isError, true, `${label} should be an error`);
      for (const c of call.checks) check({ error: text(result) }, c, label);
    } else {
      assert.ok(!result.isError, `${label}: ${text(result)}`);
      for (const c of call.checks) check(JSON.parse(text(result)), c, label);
    }
  }
  await close();
});

test("the fixture's direct calls answer as it says", () => {
  for (const call of F.calls as Call[]) runCall(call);
});

test("every name in every accepted form: components, icons, sections, patterns", () => {
  const L = F.loops;
  if (L.everyComponentForm) {
    for (const c of COMPONENTS) {
      for (const form of [c.name, c.react.component, c.id, c.name.toUpperCase(), c.name.toLowerCase(), c.name.replace("/", " / ")]) {
        assert.equal((getComponent(form) as any).data?.name, c.name, `"${form}" should find ${c.name}`);
      }
    }
  }
  if (L.everyIconForm) {
    for (const full of ICONS.names) {
      const icon = full.slice(full.indexOf("/") + 1);
      const fill = (pattern: string) => pattern.replace("{full}", full).replace("{icon}", icon).replace("{Capital}", icon[0].toUpperCase() + icon.slice(1)).replace("{UPPER}", icon.toUpperCase());
      for (const form of L.everyIconForm.forms.map(fill)) {
        const result: any = (getComponent(form) as any).data;
        assert.equal(result?.name, L.everyIconForm.entry, form);
        assert.equal(result.requested.icon, icon, form);
        assert.equal(result.requested.react, fill(L.everyIconForm.snippet).replace("{icon}", icon));
        assert.equal(result.names.length, F.counts.icons);
      }
    }
    for (const form of L.iconEntryForms) {
      const result: any = (getComponent(form) as any).data;
      assert.equal(result?.name, L.everyIconForm.entry, form);
      assert.equal(result.requested, undefined, form);
    }
  }
  if (L.everySectionForm) for (const s of SECTIONS) for (const form of [s.name, s.id, s.name.toUpperCase()]) assert.equal((getGuideline(form) as any).data?.name, s.name, form);
  if (L.everyPatternForm) for (const p of PATTERNS) for (const form of [p.name, p.id, p.name.toLowerCase()]) assert.equal((getPattern(form) as any).data?.name, p.name, form);
});

test("categories in any letter case add up to every component; every collection has tokens; suggestions stay short", () => {
  const L = F.loops;
  if (L.categoriesInAnyCase) {
    let total = 0;
    for (const category of CATEGORIES.filter((c) => c !== L.categoriesInAnyCase.except)) {
      const result: any = (listComponents(category.toUpperCase()) as any).data;
      assert.ok(result.count > 0, category);
      assert.ok(result.components.every((c: any) => c.category === category));
      total += result.count;
    }
    assert.equal(total, F.counts.components);
  }
  if (L.everyCollectionHasTokens) for (const collection of COLLECTIONS) assert.ok((getTokens(collection) as any).data.count > 0, collection);
  for (const name of L.atMostFiveSuggestions ?? []) assert.ok((getComponent(name) as any).suggestions.length <= 5, name);
});

test("search: every suggested call works, and the queries together reach every kind of entry", () => {
  const L = F.loops;
  for (const query of L.searchCallsWork ?? []) {
    for (const r of (search(query) as any).data.results) {
      assert.ok((TOOL_NAMES as readonly string[]).includes(r.tool));
      assert.ok(byName.get(r.tool)!.run(r.arguments).ok, `${r.tool}(${JSON.stringify(r.arguments)}) from search("${query}")`);
    }
  }
  if (L.searchTypes) {
    const types = new Set(L.searchTypes.queries.flatMap((q: string) => (search(q) as any).data.results.map((r: any) => r.type)));
    for (const type of L.searchTypes.types) assert.ok(types.has(type), `search never returned a ${type}`);
  }
});

const temp = mkdtempSync(join(tmpdir(), "foundry-fixture-"));
after(() => rmSync(temp, { recursive: true, force: true }));

test("the built file, run alone over stdio, answers the fixture's calls", async () => {
  copyFileSync(join(here, "dist/server.js"), join(temp, config.mcp!.releaseFile!));
  assert.ok(execFileSync(process.execPath, [join(temp, config.mcp!.releaseFile!), "--version"], { cwd: temp, encoding: "utf8" }).startsWith(`${F.server.versionLabel} `));
  const transport = new StdioClientTransport({ command: process.execPath, args: [join(temp, config.mcp!.releaseFile!)], cwd: temp });
  const client = new Client({ name: "fixture", version: "0.0.0" });
  await client.connect(transport);
  // Closed even when a check fails, or the server it started keeps the test run waiting.
  try {
    for (const call of F.stdio as Call[]) {
      const result: any = await client.callTool({ name: call.tool, arguments: call.args ?? {} });
      for (const c of call.checks) check(JSON.parse(text(result)), c, `${call.tool}(${JSON.stringify(call.args)}) over stdio`);
    }
  } finally {
    await client.close();
  }
});
