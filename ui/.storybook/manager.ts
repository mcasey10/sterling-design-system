import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";
import { storybookManager } from "@mcasey10/foundry/targets/storybook/manager.mjs";
import { designSystem } from "../../foundry.config.json";
import pkg from "../../package.json";

// The title "Sterling <version>", kept as the browser tab's title too. On the published site the title links to the
// website, one folder up (set by site.storybook.env in foundry.config.json).
storybookManager({ addons, create, designSystem, version: pkg.version, brandUrl: process.env.STORYBOOK_TOKEN_SITE_URL });
