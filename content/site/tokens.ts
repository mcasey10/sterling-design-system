// The words of Sterling's token reference (site/tokens/index.html), which Foundry's tokens:site builds from the token
// file. Named in foundry.config.json `site.tokenSite`. The format: TokenSiteCopy in @mcasey10/foundry/site/types.ts.

import type { TokenSiteCopy } from "@mcasey10/foundry/site/types";

const copy: TokenSiteCopy = {
  title: "Sterling tokens",
  description: "Every Sterling design token, with its value in each color mode, and the contrast of every text and background pair.",
  heading: "Token reference",
  lead: ({ light, dark, version }) => `Every Sterling token, with its value in ${light} and ${dark}, and the contrast of every text and
background pair. Written from tokens/tokens.json, version ${version}, by <code>npm run tokens:site</code>. The same tokens drive the Figma library, the React
components, and <code>tokens.css</code>.`,
  sections: [
    { id: "color", label: "Color", heading: "Color", intro: "Semantic tokens alias the primitives. Components use these, never raw hex." },
    { id: "primitives", label: "Primitives", heading: "Primitives", intro: "Raw color ramps. Only semantic tokens should reference them." },
    {
      id: "scales",
      label: "Spacing, radius, size",
      heading: "Spacing, radius, and size",
      intro: "Gaps and padding use spacing; fixed widths and heights use size; stroke/* are border widths.",
    },
    {
      id: "density",
      label: "Density",
      heading: "Density",
      intro: ({ defaultMode, switches }) => `Every value is an alias to the Size or Spacing scale. In CSS, ${defaultMode} is the default; add
      ${switches.join(" or ")} to a container to switch.`,
    },
    {
      id: "type",
      label: "Typography",
      heading: "Typography",
      intro: ({ fontFamily }) => `${fontFamily} with system fallbacks (this page makes no network requests). Numeric uses tabular figures so digits line up.`,
    },
    {
      id: "contrast",
      label: "Contrast",
      heading: "Contrast",
      intro: ({ pairs, modes, failures }) => `<strong>${pairs} pairs checked across ${modes} modes — ${failures} failure(s).</strong>
      Text needs 4.5:1; large text and UI graphics need 3:1; disabled content is reported only. Same results as <code>npm run contrast</code>.`,
    },
  ],
  samples: { text: "Review the pending orders", numeric: "1,234,567.89  −0.80%  +12.50", mono: "numericColumnWidth(value)" },
};
export default copy;
