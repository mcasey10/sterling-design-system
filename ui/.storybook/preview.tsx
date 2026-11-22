import type { Decorator, Preview } from "@storybook/react-vite";
import "../src/styles/fonts.css";
// Generated from tokens/tokens.json by `npm run tokens` (runs before Storybook starts). Never edit it.
import "../src/styles/tokens.css";
import "../src/styles/base.css";
import { storybookPreview } from "@mcasey10/foundry/targets/storybook/preview.mjs";
import config from "../../foundry.config.json";
import tokens from "../../tokens/tokens.json";

// The Theme and Density toolbar, applyModes() and the shared parameters, from foundry.config.json and the tokens.
const modes = storybookPreview({ config, tokens });

/**
 * Applies the toolbar's Theme and Density the way an application would: data-theme on the root element, and the
 * density class on the body (Default needs none; it is what :root declares). Body is the default text style.
 */
const withThemeAndDensity: Decorator = (Story, context) => {
  modes.applyModes(context.globals);
  return <Story />;
};

const preview: Preview = {
  decorators: [withThemeAndDensity],
  globalTypes: modes.globalTypes,
  initialGlobals: modes.initialGlobals,
  parameters: {
    ...modes.parameters,
    options: {
      storySort: { order: ["Introduction", "Foundations", ["Color", "Spacing and size", "Density", "Typography"], "Components", ["Controls", "Chip", "Input", "Tabs", "Grid", "Summary", "Overlay", "Icon"]] },
    },
  },
};

export default preview;
