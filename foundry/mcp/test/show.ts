// Prints what a client sees: each tool's description, and two sample calls. For reviewing wording.
// Usage: foundry mcp:show [name] [unknown name]   (default: the first component, and that name misspelled)

import { COMPONENTS } from "../src/data";
import { TOOLS, getComponent } from "../src/tools";

const [name = COMPONENTS[0].name, unknownName = `${name}x`] = process.argv.slice(2);
for (const tool of TOOLS) console.log(`### ${tool.name}\n${tool.description}\n`);
const sample = getComponent(name);
console.log(`### get_component(${JSON.stringify(name)})\n` + (sample.ok ? JSON.stringify(sample.data, null, 2) : sample.error));
const unknown = getComponent(unknownName);
console.log(`\n### get_component(${JSON.stringify(unknownName)})\n` + (unknown.ok ? JSON.stringify(unknown.data, null, 2) : unknown.error));
