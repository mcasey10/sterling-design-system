// The three modules the server imports from the design system, by alias. The build (build.mjs) resolves them with
// esbuild aliases, the design system's type-check and tests with tsconfig paths; these declarations are their shapes
// for Foundry's own type-check, where no design system is attached.

declare module "@foundry-mcp/profile" {
  const profile: import("../../format/mcp").McpProfile;
  export default profile;
}

/** The design system's foundry.config.json: the settings the server reads. */
declare module "@foundry-mcp/config" {
  export const ai: { extensionKey: string };
  export const mcp: { serverName: string; codeBlock: string };
  export const tokens: { prefix: string };
}

/** The design system's export, as copied into the server package's data/ folder. */
declare module "@foundry-mcp/data/*" {
  const value: unknown;
  export default value;
}
