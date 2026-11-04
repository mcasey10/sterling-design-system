// A diagram drawn once per color mode (npm run diagrams: the first mode's file is <name>.svg, each other mode's
// <name>.<mode>.svg). A page shows every file, each with the class for-<mode>, and DIAGRAM_CSS shows the one for the
// page's color mode.

/** The diagram's files, one per color mode, in the modes' order. */
export const diagramFiles = (name: string, modes: string[]) =>
  modes.map((mode, i) => ({
    theme: mode.toLowerCase(),
    file: i === 0 ? `${name}.svg` : `${name}.${mode.toLowerCase()}.svg`,
  }));

/** For `<figure class="diagram">`, with the files in `<div class="diagram-frame">`. */
export const DIAGRAM_CSS = `
.diagram { margin: 24px 0; }
.diagram-frame { overflow-x: auto; border: 1px solid var(--color-border-default); border-radius: var(--radius-md); background: var(--color-surface-panel); }
.diagram-frame:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
.diagram img { display: block; width: 100%; height: auto; }
/* The diagram and its full-size link in the page's color mode: the system's, unless the switch sets one. */
.diagram .for-dark { display: none; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .diagram .for-light { display: none; }
  :root:not([data-theme="light"]) .diagram img.for-dark { display: block; }
  :root:not([data-theme="light"]) .diagram a.for-dark { display: inline; }
}
:root[data-theme="dark"] .diagram .for-light { display: none; }
:root[data-theme="dark"] .diagram img.for-dark { display: block; }
:root[data-theme="dark"] .diagram a.for-dark { display: inline; }
/* On a narrow screen the diagram keeps a readable size, and its frame scrolls sideways. */
@media (max-width: 720px) { .diagram img { width: 760px; max-width: none; } }
.diagram figcaption { margin-top: 8px; font-size: 13px; color: var(--color-text-secondary); }
`;
