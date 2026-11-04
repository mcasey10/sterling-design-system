// Steps shown one at a time: each step's markup, the script that adds the list of steps and Previous / Next
// (STEPS_JS), and their CSS. Without the script every step shows, in order.

import { esc } from "../../../../scripts/lib/page-shell.mjs";

/** One step: its id ("step-3", the address that opens it), its heading, its text (HTML), and what it shows (HTML). */
export interface Step {
  id: string;
  title: string;
  text: string;
  body: string;
}

/** A step, as an item of the list `<ol class="steps">`. */
export const stepItem = (st: Step) => `<li class="step" id="${st.id}" aria-labelledby="${st.id}-title">
  <h3 id="${st.id}-title" tabindex="-1">${esc(st.title)}</h3>
  <p>${st.text}</p>
  ${st.body}
</li>`;

/** The list and its steps. */
export const STEPS_CSS = `
.steps { margin: 16px 0 0; padding-left: 24px; }
.step { margin: 0 0 24px; }
.step h3 { margin: 0 0 4px; font-size: 16px; }
.step h3:focus { outline: none; }
.step h3:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
`;

/** The list of steps and Previous / Next that the script adds. */
export const STEPPER_CSS = `
/* The step-through, added by the script: without it, every step shows in order. */
.stepper ol { list-style: none; margin: 16px 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.stepper button, .step-controls button { font: inherit; font-size: 13px; padding: 4px 12px; border-radius: var(--radius-sm); border: 1px solid var(--color-border-strong); background: var(--color-surface-panel); color: var(--color-text-primary); cursor: pointer; }
.stepper button[aria-current="step"] { border-color: var(--color-accent-default); box-shadow: inset 0 -2px 0 var(--color-accent-default); font-weight: 600; }
.stepper button:focus-visible, .step-controls button:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
.step-controls { display: flex; align-items: center; gap: 12px; margin-top: 8px; }
.step-controls button:disabled { color: var(--color-text-disabled); background: var(--color-surface-disabled); border-color: var(--color-border-default); cursor: default; }
.steps[data-stepping] { list-style: none; padding-left: 0; }
.steps[data-stepping] .step { margin: 0; }
.step-count { font-size: 13px; color: var(--color-text-secondary); }
`;

// The seven steps, one at a time: a list of the steps and Previous / Next, all buttons, so Tab reaches them and
// Enter or Space works them. Without the script every step shows, in order. A step's address (#step-3) opens it.
// What the script adds carries data-script-added, and the list it changes data-stepping, so check:site can put
// the page back as it is without JavaScript and check that too.
export const STEPS_JS = `
(() => {
  const list = document.querySelector(".steps");
  if (!list) return;
  const steps = [...list.children];
  const make = (text) => Object.assign(document.createElement("button"), { type: "button", textContent: text });
  const nav = document.createElement("nav");
  nav.className = "stepper";
  nav.dataset.scriptAdded = "";
  nav.setAttribute("aria-label", "Steps");
  const ol = document.createElement("ol");
  const tabs = steps.map((step, i) => {
    const button = make((i + 1) + ". " + step.querySelector("h3").textContent);
    button.addEventListener("click", () => show(i, true));
    const li = document.createElement("li");
    li.append(button);
    ol.append(li);
    return button;
  });
  nav.append(ol);
  const controls = document.createElement("div");
  controls.className = "step-controls";
  controls.dataset.scriptAdded = "";
  const previous = make("Previous");
  const next = make("Next");
  const count = Object.assign(document.createElement("span"), { className: "step-count" });
  count.setAttribute("aria-live", "polite");
  controls.append(previous, next, count);
  list.before(nav);
  list.after(controls);
  list.dataset.stepping = "";
  let current = 0;
  function show(i, moved) {
    current = i;
    steps.forEach((step, j) => (step.hidden = j !== i));
    tabs.forEach((tab, j) => (j === i ? tab.setAttribute("aria-current", "step") : tab.removeAttribute("aria-current")));
    previous.disabled = i === 0;
    next.disabled = i === steps.length - 1;
    count.textContent = "Step " + (i + 1) + " of " + steps.length;
    if (moved) {
      history.replaceState(null, "", "#" + steps[i].id);
      steps[i].querySelector("h3").focus();
    }
  }
  previous.addEventListener("click", () => show(Math.max(0, current - 1), true));
  next.addEventListener("click", () => show(Math.min(steps.length - 1, current + 1), true));
  const fromAddress = () => steps.findIndex((step) => "#" + step.id === location.hash);
  show(Math.max(0, fromAddress()), false);
  addEventListener("hashchange", () => fromAddress() >= 0 && show(fromAddress(), false));
})();
`;
