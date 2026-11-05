// The React target of foundry.config.json: the entry under `targets` whose kind is "react" (the first, if there are
// several), with helpers for its paths. Every path in the config is relative to the config's folder; the target's
// own tools (npm, npx, Vite, tsc, Storybook) run in the target's folder.

import { relative, resolve } from "node:path";
import { loadConfig } from "../../config/load.mjs";

export function reactTarget(options = {}) {
  const { root, config } = loadConfig(options);
  const found = Object.entries(config.targets ?? {}).find(([, target]) => target.kind === "react");
  if (!found) throw new Error('foundry.config.json has no target of kind "react" (targets)');
  const [id, target] = found;
  const folder = resolve(root, target.folder);
  return {
    root,
    config,
    id,
    target,
    /** The target's folder, absolute. */
    folder,
    /** A config path, absolute. */
    path: (file) => resolve(root, file),
    /** A config path as seen from the target's folder, with forward slashes ("ui/src/styles/tokens.css" → "src/styles/tokens.css"). */
    fromFolder: (file) => relative(folder, resolve(root, file)).replace(/\\/g, "/"),
  };
}
