// The demo replay record's words (the format: @mcasey10/foundry/format/replay.ts): what the record is, and the prompt
// it links as the whole request. Named in foundry.config.json `release.replay.content`. demo:extract writes them into
// docs/demo/session.json, and check:demo-session fails if the record's differ.

import type { ReplayContent } from "@mcasey10/foundry/format/replay";

const replay: ReplayContent = {
  about:
    "The Pool loans demo session, as the website's replay page (/demo/) shows it: the request, each call to " +
    "Sterling's MCP server with its answer shortened, and the session's own notes. Extracted from the session's " +
    "transcript by ui/scripts/demo-extract.ts; checked by npm run check:demo-session. All data in it is fictional.",
  prompt: "demo/prompt.md",
};

export default replay;
