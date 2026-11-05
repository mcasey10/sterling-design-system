// "Build library": variables, text styles, and every library page, in order. Safe to rerun:
// variables, styles, and components are matched by name and updated in place; documentation
// frames are rebuilt where they were. Never touches an example's screens or data.
// The pages come from the config (`figma.pages`, in order); their builders, in build order, and the design system's
// check rows from runPlugin.

import { buildVariables } from "../core/variables";
import { buildTextStyles } from "../core/textStyles";
import { ensurePages, useStrokeScale, Kit, libraryPages, redrawnPages, linkInstanceProblems } from "../core/helpers";
import { report, warn } from "../core/log";
import { setup, BuildResult } from "../core/setup";
import { snapshotInstances, compareInstances } from "../core/linkCheck";
import { applyDocLinks } from "./docLinks";
import { checkLibrary, LIBRARY_CHECK_FAILED } from "./checks";

/**
 * Pages the link check covers: every page whose instances aren't redrawn by this build — the library pages that
 * aren't redrawn, and any other page that uses library components (examples, your own pages).
 */
function linkCheckPages(): string[] {
  const redrawn = redrawnPages();
  const names = libraryPages().filter((name) => !redrawn.includes(name));
  for (const p of figma.root.children) {
    if (!p.isPageDivider && !redrawn.includes(p.name) && !names.includes(p.name)) names.push(p.name);
  }
  return names;
}

export async function buildLibrary(): Promise<BuildResult> {
  const { designSystem, version, figma: config, pages: builders, checks } = setup();
  // Record which variant every instance outside the redrawn pages uses, to confirm afterwards they're still linked.
  const instancesBefore = await snapshotInstances(linkCheckPages());
  const variables = await buildVariables();
  const styles = await buildTextStyles();
  const kit: Kit = { ...variables, styles };
  useStrokeScale(kit);

  const pages = await ensurePages();

  let focus: SceneNode | undefined;
  let focusPage: PageNode | undefined;
  for (const step of builders) {
    const page = pages.get(step.page)!;
    const built = await step.build(kit, page);
    if (step.focus) {
      focus = built as SceneNode;
      focusPage = page;
    }
  }
  // Documentation links point at Guidelines and Patterns frames, which were just redrawn; then check the library.
  const componentsPage = pages.get(config.componentsPage!)!;
  await applyDocLinks(componentsPage, pages);
  checkLibrary(kit, componentsPage);
  // Link text inside instances must follow its component (and so the link text styles and their underline).
  for (const p of checks.linkPages.map((name) => pages.get(name)).filter((page): page is PageNode => !!page)) {
    for (const problem of await linkInstanceProblems(p)) warn(`${LIBRARY_CHECK_FAILED} — ${problem}`);
  }

  const links = await compareInstances(instancesBefore);
  const kept = [...links.values()].reduce((n, c) => n + c.kept, 0);
  const changed = report.warnings.filter((w) => w.startsWith("Link check")).length;
  const failed = report.warnings.filter((w) => w.startsWith(LIBRARY_CHECK_FAILED)).length;

  await figma.setCurrentPageAsync(focusPage!);
  return {
    summary: `${designSystem.name} ${version} library: ${variables.vars.size} variables, ${styles.size} text styles, ${pages.size} pages`,
    extra: ` · links: ${kept} kept, ${changed} changed · library checks: ${failed ? `${failed} FAILED` : "pass"}`,
    focus: focus!,
  };
}
