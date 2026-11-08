// The words of Sterling's token reference (site/tokens/index.html), which Foundry's tokens:site builds from the token
// file. Named in foundry.config.json `site.tokenSite`. The format: TokenSiteCopy in @mcasey10/foundry/site/types.ts.

import type { TokenSiteCopy } from "@mcasey10/foundry/site/types";

const copy: TokenSiteCopy = {
  title: "Sterling tokens",
  description: "Every Sterling design token, with its value in each color mode, and the contrast of every text and background pair.",
  heading: "Token reference",
  lead: ({ light, dark, version }) => `Every Sterling token, with its value in ${light} and ${dark}, and the contrast of every text and
background pair. Generated from tokens/tokens.json, version ${version}. The same tokens drive the Figma library, the React
components, and <code>tokens.css</code>.`,
  sections: ["color", "primitives", "scales", "density", "type", "contrast"],
  samples: { text: "Review the pending orders", numeric: "1,234,567.89  −0.80%  +12.50", mono: "numericColumnWidth(value)" },
};
export default copy;
