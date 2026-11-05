// The plugin's entry logic: a design system's entry (its main.ts) calls runPlugin with its config, its token file,
// its tables, and the builders of its library pages and examples. A menu command that is one of the config's
// examples (`figma.examples`) builds that example; any other builds the library. Safe to rerun.

import { buildLibrary } from "./library/buildLibrary";
import { report, printReport } from "./core/log";
import { useSetup, setup, PluginSetup } from "./core/setup";

function finish(what: string, extra = "") {
  printReport();
  const counts = `(${report.created.length} created, ${report.updated.length} updated)${extra}`;
  const warnings = report.warnings.length ? ` — ${report.warnings.length} warning(s), see console` : "";
  figma.closePlugin(`${what} ${counts}${warnings}`);
}

async function run() {
  const { figma: config, examples } = setup();
  const example = (config.examples ?? []).find((e) => e.command === figma.command);
  const result = example ? await examples[example.id]() : await buildLibrary();
  figma.viewport.scrollAndZoomIntoView([result.focus]);
  finish(result.summary, result.extra);
}

export function runPlugin(s: PluginSetup) {
  useSetup(s);
  run().catch((e: Error) => {
    console.error(e);
    figma.closePlugin(`${s.designSystem.name} failed: ${e.message}`);
  });
}
