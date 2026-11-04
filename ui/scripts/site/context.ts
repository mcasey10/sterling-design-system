// The context every page module gets (types.ts), read once from foundry.config.json: the design system's root and
// config, its version, its addresses module, and the site's color modes.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { DESIGN_SYSTEM, collectionOf, loadTokens, modesOf } from "../../../foundry/tokens/load.mjs";
import type { FoundryConfig } from "../../../foundry/config/types";
import type { SiteContext } from "./types";

const root: string = DESIGN_SYSTEM.root;
const config = DESIGN_SYSTEM.config as FoundryConfig;
const addresses = (await import(pathToFileURL(resolve(root, config.addresses!.module)).href)) as Record<string, unknown>;

/** The address the website is published at (the addresses module's `addresses.website`): links to it are made relative. */
export const WEBSITE_URL = addresses[config.addresses!.website!] as string;

export const SITE: SiteContext = {
  root,
  config,
  version: JSON.parse(readFileSync(resolve(root, config.designSystem.versionFrom), "utf8")).version,
  addresses,
  modes: modesOf(loadTokens(), collectionOf(config.site!.colorCollection)),
};

/** The page list (site.pages). */
export const loadPages = async () => (await import(pathToFileURL(resolve(root, config.site!.pages!)).href)).default;
