// "Build example": the loan-pooling example page, built from an existing library. Reads the library's
// variables, text styles, and components without changing them, so run "Build library" first.
// Then runs the link check on the example page and the example checks (data and action triggers).

import { useStrokeScale, ensurePage, followLinkStyles, linkInstanceProblems } from "../../../../foundry/plugin/core/helpers";
import { loadKit, loadComponentsPage } from "../../../../foundry/plugin/library/libraryLoader";
import { loadLibrary } from "../../library/loadLibrary";
import { report, warn } from "../../../../foundry/plugin/core/log";
import { snapshotInstances, compareInstances } from "../../../../foundry/plugin/core/linkCheck";
import { buildLoanExample, EXAMPLE_PAGE } from "./loanPooling";
import { CHECK_FAILED } from "./checks";
import type { BuildResult } from "../../../../foundry/plugin/core/setup";

export async function buildExample(): Promise<BuildResult> {
  const kit = await loadKit();
  useStrokeScale(kit);
  const lib = loadLibrary(await loadComponentsPage());

  const instancesBefore = await snapshotInstances([EXAMPLE_PAGE]);
  const page = await ensurePage(EXAMPLE_PAGE);
  const root = await buildLoanExample(kit, page, lib);
  // Link text inside instances follows its component (and so the link text styles and their underline). An
  // earlier build wrote an underline straight on these instances, which pinned their styling; release them.
  await followLinkStyles(page);
  for (const problem of await linkInstanceProblems(page)) warn(`${CHECK_FAILED} — ${problem}`);

  const links = await compareInstances(instancesBefore);
  const kept = [...links.values()].reduce((n, c) => n + c.kept, 0);
  const changed = report.warnings.filter((w) => w.startsWith("Link check")).length;
  // Example checks (data consistency + action triggers) are failures, shown in the notification.
  const failed = report.warnings.filter((w) => w.startsWith(CHECK_FAILED)).length;

  await figma.setCurrentPageAsync(page);
  return {
    summary: "Sterling example: loan pooling",
    extra: ` · links: ${kept} kept, ${changed} changed · example checks: ${failed ? `${failed} FAILED` : "pass"}`,
    focus: root,
  };
}
