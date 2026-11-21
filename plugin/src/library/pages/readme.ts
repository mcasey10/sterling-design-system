// Read me page: how to use Sterling — what's in it, how to start a new screen, rules, and known limitations.
// Example-specific content (e.g. the loan-pooling workflow) lives on its example page instead. Foundry's renderer
// (@mcasey10/foundry/plugin/library/pages/readme.ts) draws it with Sterling's words (content/figma.ts). Documentation
// only, so it is rebuilt on each run (at the same position).

import { buildReadme as buildReadmePage } from "@mcasey10/foundry/plugin/library/pages/readme";
import type { Kit } from "@mcasey10/foundry/plugin/core/helpers";
import content from "../../../../content/figma";

export function buildReadme(kit: Kit, page: PageNode): Promise<FrameNode> {
  return buildReadmePage(kit, page, content.readme);
}
