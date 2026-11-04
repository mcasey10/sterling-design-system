// A design system's MCP server: a small, read-only server that tells an MCP client what the design system contains
// and how to use it. It runs locally over stdio, answers from the export bundled into this file, and opens no
// network connection and reads no file. Its wording is the design system's profile ("@foundry-mcp/profile").
//
//   node dist/server.js             Serve over stdio (what an MCP client runs; Releases name it mcp.releaseFile)
//   node dist/server.js --version   Print the version, the export's release date, and the data's hash

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import PROFILE from "@foundry-mcp/profile";
import { INDEX, META, SERVER_NAME } from "./data";
import { TOOLS } from "./tools";

/** What a client is told once, when it connects: what the design system is and the rules for using it. */
export const INSTRUCTIONS = PROFILE.instructions(INDEX, META).join("\n");

export const VERSION_LINE = `${PROFILE.versionLabel} ${META.version} · export ${META.exportVersion}, released ${META.released} · data ${META.hash}`;

/** A server with every tool registered, not yet connected to a transport. */
export function createServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: META.version }, { instructions: INSTRUCTIONS });
  for (const tool of TOOLS) {
    server.registerTool(
      tool.name,
      { title: tool.title, description: tool.description, inputSchema: tool.input, annotations: { readOnlyHint: true, openWorldHint: false } },
      async (args) => {
        const result = tool.run((args ?? {}) as Record<string, string | undefined>);
        return result.ok
          ? { content: [{ type: "text" as const, text: JSON.stringify(result.data, null, 2) }] }
          : { isError: true, content: [{ type: "text" as const, text: result.error }] };
      }
    );
  }
  return server;
}

// Run only as the program itself, so the tests can import createServer without starting it: when the file Node
// started is this file, whatever it's named (each Release attaches it under mcp.releaseFile).
const ownName = decodeURIComponent(new URL(import.meta.url).pathname.split("/").pop() ?? "");
const startedName = (process.argv[1] ?? "").split(/[\\/]/).pop();
if (startedName && startedName === ownName) {
  if (process.argv.includes("--version")) {
    console.log(VERSION_LINE);
  } else {
    await createServer().connect(new StdioServerTransport());
  }
}
