// Where the server's three aliases point for a design system: its export copy (<mcp.folder>/data), its profile
// (mcp.profile) and its foundry.config.json. The build gives them to esbuild; the type-check, the tests and the show
// script give them to TypeScript and tsx through a tsconfig written to a temporary folder.

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const foundry = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The aliases as absolute paths, for a loaded config ({ file, root, config }). */
export function aliasesFor({ file, root, config }) {
  return {
    data: resolve(root, config.mcp.folder, "data"),
    profile: resolve(root, config.mcp.profile),
    config: file,
  };
}

/**
 * Runs `use(tsconfigPath)` with a tsconfig that extends Foundry's, maps the aliases to the design system's files, and
 * compiles `files`; the temporary folder is removed afterwards.
 */
export function withDesignSystemTsconfig(loaded, files, use) {
  const aliases = aliasesFor(loaded);
  const dir = mkdtempSync(join(tmpdir(), "foundry-mcp-"));
  try {
    const project = join(dir, "tsconfig.json");
    writeFileSync(project, JSON.stringify({
      extends: join(foundry, "tsconfig.json"),
      compilerOptions: {
        typeRoots: [join(foundry, "node_modules", "@types")],
        paths: {
          "@foundry-mcp/data/*": [join(aliases.data, "*")],
          // TypeScript resolves the profile by module name, so without its extension.
          "@foundry-mcp/profile": [aliases.profile.replace(/\.[cm]?ts$/, "")],
          "@foundry-mcp/config": [aliases.config],
        },
      },
      files,
      include: [],
    }, null, 2));
    return use(project);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
