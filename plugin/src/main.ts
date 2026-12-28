// Sterling — entry point.
// Generates variables, text styles, and pages from tokens/tokens.json. Safe to rerun.
//
// Menu commands (Plugins → Development → Sterling):
//   • Build library — variables, text styles, and every library page (@mcasey10/foundry/plugin/library/buildLibrary.ts).
//   • Build example — the loan-pooling example page, from an existing library; never writes to
//     variables, styles, or library pages (example/loan-pooling/buildExample.ts).
//
// Pages: Cover · Read me · Foundations · Components · Guidelines · Patterns · Template (blank skeleton) ·
// Component architecture (reference) · Example: Loan pooling (an example built with Sterling).
//
// This file is Sterling's registry: what runPlugin gets from Sterling. foundry.config.json gives the names (only the
// keys imported here are bundled); the page builders below run in this order, and each names its page in figma.pages.

import { runPlugin } from "@mcasey10/foundry/plugin/main";
import type { PluginSetup, LibraryPage } from "@mcasey10/foundry/plugin/core/setup";
import { designSystem, tokens as tokenModel, figma as figmaConfig, targets, roles } from "../../foundry.config.json";
import tokens from "../../tokens/tokens.json";
import { VERSION } from "./meta";
import { COMPONENTS, componentDef, propertyDef, variantCount } from "../../definitions/components";
import { COMPONENT_DOCS, ICON_DOC, docFor, describe } from "../../definitions/docRegistry";
import { ICONS, svgFor } from "../../definitions/icons";
import type { Library } from "./library/pages/componentsPage";
import { buildFoundations } from "./library/pages/foundations";
import { buildComponentsPage } from "./library/pages/componentsPage";
import { buildTemplate } from "./library/pages/template";
import { buildComponentArchitecture } from "./library/pages/componentArchitecture";
import { buildGuidelines } from "./library/pages/guidelines";
import { buildPatterns } from "./library/pages/patterns";
import { buildReadme } from "./library/pages/readme";
import { buildCover } from "./library/pages/cover";
import { COVER_PAGE, GUIDELINES_PAGE, PATTERNS_PAGE, ARCHITECTURE_PAGE } from "./library/pages/names";
import { LIBRARY_CHECKS, checkTabularFigures } from "./library/checkRows";
import { buildExample } from "./example/loan-pooling/buildExample";

/** The components, which the Components page builds and the pages after it use. */
let lib: Library;

const LIBRARY_PAGES: LibraryPage[] = [
  { page: "Foundations", build: (kit, page) => buildFoundations(kit, page) },
  {
    page: "Components",
    build: async (kit, page) => {
      lib = (await buildComponentsPage(kit, page)).lib;
      checkTabularFigures(kit, page);
    },
  },
  { page: "Template", build: (kit, page) => buildTemplate(kit, page, lib), focus: true },
  { page: ARCHITECTURE_PAGE, build: (kit, page) => buildComponentArchitecture(kit, page, lib) },
  { page: GUIDELINES_PAGE, build: (kit, page) => buildGuidelines(kit, page, lib) },
  { page: PATTERNS_PAGE, build: (kit, page) => buildPatterns(kit, page, lib) },
  { page: "Read me", build: (kit, page) => buildReadme(kit, page) },
  { page: COVER_PAGE, build: (kit, page) => buildCover(kit, page, lib) },
];

// designSystem's cast: the JSON import widens sampleProduct.status's "done" to a string.
runPlugin({
  designSystem: designSystem as PluginSetup["designSystem"],
  tokenModel: tokenModel as unknown as PluginSetup["tokenModel"],
  figma: figmaConfig,
  tokens,
  roles,
  version: VERSION,
  definitions: { file: targets.react.definitions, components: COMPONENTS, componentDef, propertyDef, variantCount },
  docs: { file: targets.react.storybook.docs, components: COMPONENT_DOCS, icon: ICON_DOC, docFor, describe },
  icons: { glyphs: ICONS, svgFor, prefix: "Icon/" },
  pages: LIBRARY_PAGES,
  checks: LIBRARY_CHECKS,
  // Link text inside instances: the Label of every Controls/Link instance, and Select all in every bulk action bar
  // (the component with Selection and Actions layers).
  linkInstances: {
    sets: [{ set: "Controls/Link", text: "Label" }],
    byLayers: [{ layers: ["Selection", "Actions"], text: "Select all" }],
  },
  examples: { "loan-pooling": buildExample },
});
