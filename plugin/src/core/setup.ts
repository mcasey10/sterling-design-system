// What a design system hands the plugin (runPlugin): its config, its token file, its tables, and the builders of its
// pages and examples. Set once per run, before anything is built. Read it only inside functions, never while modules
// load: modules are evaluated before the entry calls runPlugin.

import type { FoundryConfig } from "../../../foundry/config/types";
import type { ComponentDef, PropertyDef } from "../../../foundry/format/components";
import type { ComponentDoc, IconDoc, ResolvedDoc } from "../../../foundry/format/docs";
import type { Kit } from "./helpers";

export type FigmaConfig = NonNullable<FoundryConfig["figma"]>;

/** What a menu command reports: the notification's text, and the node to bring into view. */
export interface BuildResult {
  summary: string;
  extra: string;
  focus: SceneNode;
}

/** One library page's builder, in build order. The page itself comes from `figma.pages`. */
export interface LibraryPage {
  page: string;
  build(kit: Kit, page: PageNode): Promise<unknown>;
  /** The page shown when the build ends, and the node its builder returns brought into view. */
  focus?: boolean;
}

/** Link text in the library: component, layer, and the text style each variant must use (by variant name). */
export interface LinkTextRow {
  component: string;
  layer: string;
  style: (variant: string) => string;
}

/** A design system's own check of one published component. */
export interface ComponentCheck {
  component: string;
  problems(node: ComponentNode | ComponentSetNode): string[];
}

/** The design system's rows of the library checks. */
export interface LibraryChecks {
  linkText: LinkTextRow[];
  components: ComponentCheck[];
  /** Library pages whose instances can contain link text, checked after the build. */
  linkPages: string[];
}

export interface PluginSetup {
  designSystem: FoundryConfig["designSystem"];
  tokenModel: FoundryConfig["tokens"];
  figma: FigmaConfig;
  /** The token file. */
  tokens: Record<string, unknown>;
  version: string;
  definitions: {
    components: Record<string, ComponentDef>;
    componentDef(name: string): ComponentDef;
    propertyDef(component: string, property: string): PropertyDef;
    variantCount(def: ComponentDef): number;
  };
  docs: {
    components: Record<string, ComponentDoc>;
    icon: IconDoc;
    docFor(name: string): ResolvedDoc | undefined;
    describe(name: string): string;
  };
  icons: { glyphs: Record<string, string>; svgFor(body: string): string };
  pages: LibraryPage[];
  checks: LibraryChecks;
  /** Example builders by example id (`figma.examples`). */
  examples: Record<string, () => Promise<BuildResult>>;
}

let active: PluginSetup | undefined;

export function useSetup(s: PluginSetup) {
  active = s;
}

export const setup = () => active as PluginSetup;

/** The plugin-data key on every generated node. */
export const pluginKey = () => setup().figma.plugin?.key ?? setup().designSystem.id;

/** The console prefix of every log line. */
export const logPrefix = () => setup().figma.plugin?.logPrefix ?? `[${setup().designSystem.id}]`;
