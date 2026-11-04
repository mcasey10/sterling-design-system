// A real exchange with a design system's built MCP server (foundry.config.json `mcp.folder`/dist/server.js), for a page
// that shows one: starts the server over stdio, as an MCP client does, lists its tools, and makes the calls it's given.
// Prints JSON: the server's name and version, its tool names, the description of each tool asked for as a client reads
// it, and each call with its result. Nothing is written by hand, and the data is deterministic, so the page is too.
// A page runs it through site/exchange.ts.
//
// Usage: node exchange.mjs '<request>'   (after mcp:build), where the request is JSON:
//          { "client": { "name", "version" }, "describe": [tool, …], "calls": [{ "name", "arguments" }, …] }

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { loadConfig } from "../config/load.mjs";

const { root, config } = loadConfig();
const server = resolve(root, config.mcp.folder, "dist/server.js");
if (!existsSync(server)) {
  console.error(`${config.mcp.folder}/dist/server.js is missing. Run \`npm run build\` in ${config.mcp.folder}/ first.`);
  process.exit(1);
}

/** The client's name, the tools to describe, and the calls to make, in order. */
const REQUEST = JSON.parse(process.argv[2]);

const client = new Client(REQUEST.client);
await client.connect(new StdioClientTransport({ command: process.execPath, args: [server] }));
try {
  const { tools } = await client.listTools();
  const calls = [];
  for (const call of REQUEST.calls) {
    const result = await client.callTool(call);
    if (result.isError) throw new Error(`${call.name}: ${result.content[0].text}`);
    calls.push({ request: call, result: JSON.parse(result.content[0].text) });
  }
  const version = client.getServerVersion();
  console.log(
    JSON.stringify(
      {
        server: { name: version?.name, version: version?.version },
        tools: tools.map((t) => t.name),
        descriptions: Object.fromEntries(REQUEST.describe.map((name) => [name, tools.find((t) => t.name === name)?.description])),
        calls,
      },
      null,
      2
    )
  );
} finally {
  await client.close();
}
