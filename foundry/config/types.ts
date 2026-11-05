// The shape of foundry.config.json, format 1, for Foundry's TypeScript code. schema.json is what load.mjs
// checks a file against; keep the two in step.

/** A path relative to the folder that holds foundry.config.json. */
export type Path = string;

export interface Collection {
  /** The group's key in the token file. */
  group: string;
  /** The Figma collection name; DTCG `$extensions.collection`. */
  name: string;
  type: "color" | "dimension";
  /** `ramps`: group → ramp → step → value. `flat`: name → value, or name → { mode: value }. */
  shape: "ramps" | "flat";
  /** Read the group's `$modes`, or a fixed list (a single-mode collection's one Figma mode name). */
  modes: "$modes" | string[];
  /** The mode `$value`, `:root` and generated pages use; "first" for the first of `modes`. */
  defaultMode: string;
  /** Collections a value may alias, by `{name}`. */
  aliases?: string[];
  /** Every value must be an alias. */
  aliasesRequired?: boolean;
  /** Shown in Figma and described in `$descriptions`; false = hidden from publishing. */
  published: boolean;
  /** First match wins; the last rule has no `match`. */
  figmaScopes?: { match?: string; scopes: string[] }[];
}

/** How a non-default mode is chosen in CSS. */
export interface ModeSelector {
  root?: true;
  attribute?: { name: string; value: string };
  media?: string;
  comment?: string;
  class?: string;
}

export interface FoundryConfig {
  $schema?: string;
  format: number;
  designSystem: { name: string; id: string; tagline?: string; versionFrom: Path; versionedParts?: Path[] };
  tokens: {
    file: Path;
    prefix: string;
    namesModule?: Path;
    collections: Collection[];
    typography?: { group: string };
    contrast?: { group: string; collection: string; levels: Record<string, number | null> };
  };
  css: {
    header: string;
    rootOrder: string[];
    groups: Record<string, { name: string; comment: string; modes?: Record<string, ModeSelector> }>;
    fontFamilyVar?: string;
    fontFallback?: string;
    monoFallback?: string;
    textClass?: string;
  };
  figma?: {
    plugin?: { name: string; id: string; key?: string; logPrefix?: string; commands?: { name: string; command: string }[] };
    pinModes?: Record<string, string>;
    pages?: string[];
    redrawnPages?: string[];
    componentsPage?: string;
    screen?: { width: number; height: number; columns: number; gutter: string };
    examples?: { id: string; page: string; command: string }[];
  };
  site?: {
    out?: Path;
    brand?: string;
    themeStorageKey?: string;
    colorCollection?: string;
    fonts?: { from: Path; files: Record<string, string> };
    nav?: { id: string; label: string; items: { id: string; label: string; path?: string; external?: string }[] }[];
    pages?: Path;
    tokenSite?: Path;
    storybook?: { target: string; path: string; env?: Record<string, string> };
    copy?: { from: Path; to: Path }[];
    decks?: Path;
    llmsTxt?: Path;
    check?: { pages?: string[]; phoneWidth?: number };
  };
  docs?: { sync?: Path };
  /**
   * Where the design system's addresses are written, and the names of the constants each check reads: the pages a
   * document may link, the website, the repository, its raw files, the Figma Community page, and the view-only file
   * only the maintainer documents may link.
   */
  addresses?: {
    module: Path;
    pluginModule?: Path;
    pages?: string[];
    website?: string;
    repository?: string;
    raw?: string;
    community?: string;
    viewOnly?: string;
    maintainerDocs?: Path[];
  };
  ai?: { out: Path; files: string[]; extensionKey?: string; content?: Path; codeTargets?: string[] };
  mcp?: { folder: Path; serverName: string; releaseFile?: string; profile?: Path; fixture?: Path; codeBlock?: string };
  targets?: Record<string, Target>;
  checks?: {
    on?: string[];
    terms?: {
      banned?: { argument?: string; environment?: string; allowedIn?: Path[] };
      restricted?: { argument?: string; environment?: string; allowedIn?: Path[] };
      /**
       * Local paths: files allowed to hold them; folders not checked; where the list of folders a path may point
       * into comes from (a file, one folder per line) and where the user name to look for comes from. Like the term
       * lists, both stay outside the repository.
       */
      paths?: {
        allowedIn?: Path[];
        notChecked?: Path[];
        allowedFolders?: { argument?: string; environment?: string };
        userName?: { argument?: string; environment?: string };
      };
    };
    /** The Figma plugin's committed manifest, which `check:plugin` compares with `figma.plugin`. */
    plugin?: { manifest: Path };
  };
  diagrams?: {
    themed?: Path;
    theme?: Record<string, string>;
    stampLabel?: string;
    mermaidCli?: string;
    font?: string;
    plain?: { config: Path; css: Path };
  };
  release?: {
    assets?: Record<string, string>;
    changelog?: Path;
    placeholder?: string;
    placeholderFiles?: Path[];
    /**
     * The demo kit: what a team outside the design system would have, in one folder. `prepare` runs first (npm
     * scripts, in order); then the template is copied to `out`, with the package tarball (the one in `package` named
     * like `assets.package`), the built MCP server as mcp/server.js, the data in data/, and the image as `imageAs`.
     * `tarballPlaceholder` in the template's package.json and lockfile becomes the tarball's name. Local folders
     * the session must not read come from `localSettings`, never committed (`localExample` is the committed example).
     */
    demoKit?: {
      prepare?: { folder: Path; script: string }[];
      template: Path;
      package: Path;
      data: Path;
      image: Path;
      imageAs: Path;
      out: Path;
      localSettings: Path;
      localExample: Path;
      tarballPlaceholder: string;
      readme: Path;
    };
    /** The replay record: where it is written, the prompt it links, the default label for its answers, its `about`. */
    replay?: { record: Path; prompt: Path; label: string; about: string };
  };
}

/** One code target (React today). */
export interface Target {
  kind: string;
  folder: Path;
  /** The file whose exports are the package's API. */
  index?: Path;
  /** The coded table: design-system component name → the target's component and its source file (exports CODED). */
  coded?: Path;
  /** The component definitions (exports COMPONENTS), which the coded components follow. */
  definitions?: Path;
  /** The components' contract: events, code-only inputs, slots (exports CONTRACT). */
  contract?: Path;
  /** The package the target builds (`foundry package`). */
  package?: {
    name: string;
    description: string;
    /** Copied into the package as README.md. */
    readme: Path;
    /** Copied into the package as LICENSE. */
    license: Path;
    /** The declaration file of the package's entry, as package.json names it ("./dist/types/…"). */
    types: string;
    peerDependencies?: Record<string, string>;
    /** Dependencies whose version range is the target's own package.json's. */
    dependenciesFromTarget?: string[];
    /** The folder the package is built in, and packed from. */
    out: Path;
    /** The target's npm scripts run first, in order, in its folder. */
    prepare?: string[];
    /** The Vite config that builds dist/index.js and the components' CSS. */
    vite: Path;
    /** The tsconfig that writes the declarations into dist/types/. */
    declarations: Path;
    /** Stylesheets joined, in order, before the components' CSS into dist/styles.css. */
    styles: Path[];
    /** The CSS file Vite writes into dist/ (joined last into styles.css, then removed). */
    builtCss: string;
    /** The font stylesheet (its woff2 files are copied from `from` into dist/fonts/) and the fonts' license. */
    fonts: { css: Path; from: Path; license: Path };
  };
  storybook?: {
    /** The built Storybook. */
    static: Path;
    /** The token collection whose modes the a11y run checks every story in. */
    colorCollection?: string;
    /** The browser's width and height for the Storybook checks. */
    viewport?: [number, number];
    a11y?: { disabledRules: string[]; report: Path };
    /** The tag of stories whose play functions check:interactions runs. */
    interactionsTag?: string;
    /** The documentation registry (exports DOCS_TARGET, STORYBOOK_URL, storybookDocsId). */
    docs?: Path;
    /** The name whose Docs page documents the icons. */
    iconDocs?: string;
  };
  /** check:css: the folder it scans, the token CSS it reads (and skips), other files it skips. */
  css?: { scan: Path; tokens: Path; skip?: Path[] };
  /** check:examples: the examples' folder; the imports allowed (exact, or "name/*"); the code-prefixed class names allowed. */
  examples?: { folder: Path; allowImports: string[]; allowClassPrefixes: string[] };
}

/** What loadConfig (load.mjs) returns. */
export interface LoadedConfig {
  /** The config file's absolute path. */
  file: string;
  /** The folder that holds it: every path in the config is relative to it. */
  root: string;
  config: FoundryConfig;
}
