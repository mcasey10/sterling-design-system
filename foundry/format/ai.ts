// The AI export's content format: what a design system hands Foundry's export (ai/) besides its config. The
// definitions the export is built from, the addresses it links, and every sentence it writes. The design system's
// module (foundry.config.json `ai.content`) default-exports one of these.

import type { ComponentDef } from "./components";
import type { ComponentContract } from "./contract";
import type { IconDoc, ResolvedDoc } from "./docs";
import type { Guideline, PatternDoc } from "./guidelines";

/** What the index's sentences may use: the version, the files with what each contains, the MCP tools, the package. */
export interface IndexFacts {
  version: string;
  files: { file: string; url: string; contains: string }[];
  tools: readonly string[];
  packageName: string;
}

/** A link in llms.txt. */
export interface LlmsLink {
  title: string;
  url: string;
  note: string;
}

export interface AiContent {
  /** The definitions the export is built from. */
  sources: {
    components: Record<string, ComponentDef>;
    contract: Record<string, ComponentContract>;
    docFor(name: string): ResolvedDoc | undefined;
    iconDoc: IconDoc;
    icons: Record<string, unknown>;
    guidelines: Guideline[];
    patterns: PatternDoc[];
    /** Turns a "use when" phrase into a sentence. */
    sentence(text: string): string;
    /** A component's Docs page in the published Storybook, and its id there. */
    storybookDocsUrl(name: string): string;
    storybookDocsId(name: string): string;
  };
  /** Addresses the export writes into its files. */
  urls: {
    /** Where the export is published (ends with "/"). */
    export: string;
    /** The Figma library, as `figma.file` of every component. */
    figmaFile: string;
    /** The repository's files as plain text (ends with "/"); check:ai confirms each linked file exists. */
    raw: string;
  };
  /** components.json and guidelines.json: the `description` of each file. */
  componentsDescription: string;
  guidelinesDescription: string;
  /** The shared icon entry's React component: its name, source file (from the repository root), and the note on its prop. */
  icon: { component: string; source: string; note: string };
  /** tokens.dtcg.json: the file's description, each group's description (a group without one uses its $notes), and the CSS note. */
  dtcg: {
    description(context: { defaultModes: Record<string, string>; extensionKey: string }): string;
    groups: Record<string, (context: { defaultMode?: string }) => string>;
    css: string;
  };
  /** What each file besides the index contains, by file name, from the counts. */
  contains(counts: { components: number; icons: number; sections: number; patterns: number }): Record<string, string>;
  /** index.json: everything but the name, version, release date, file list, package name and tool list. */
  index(facts: IndexFacts): {
    description: string;
    summary: string;
    links: Record<string, string>;
    /** The package block after its name, in key order. */
    package: Record<string, unknown>;
    /** The MCP server block before its tool list, in key order. */
    mcpServer: Record<string, unknown>;
    howToUse: string[];
    llmsTxt: { intro: string; guidance: string[]; sections: { title: string; text?: string[]; links?: LlmsLink[] }[] };
  };
}
