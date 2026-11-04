// The MCP exchange runner for a page: runs mcp/exchange.mjs (a real exchange with the design system's built MCP
// server) in its own process, with the page's request, and returns what it printed. Throws if the exchange fails (the
// server isn't built, a call returns an error): the page decides what to say.

import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE } from "./context";

/** What a page asks for: the client's name, the tools whose descriptions it shows, and the calls, in order. */
export interface ExchangeRequest {
  client: { name: string; version: string };
  describe: string[];
  calls: { name: string; arguments: Record<string, string> }[];
}

/** What the exchange printed. */
export interface Exchange {
  server: { name: string; version: string };
  tools: string[];
  descriptions: Record<string, string | undefined>;
  calls: { request: { name: string; arguments: Record<string, string> }; result: unknown }[];
}

const EXCHANGE = join(dirname(fileURLToPath(import.meta.url)), "..", "mcp", "exchange.mjs");

export function mcpExchange(request: ExchangeRequest): Exchange {
  return JSON.parse(execFileSync(process.execPath, [EXCHANGE, JSON.stringify(request)], { cwd: SITE.root, encoding: "utf8" }));
}
