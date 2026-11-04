// The script of a framed page (the shell's renderFramePage) that shows a Storybook story: the story follows the page's
// color mode. Storybook takes it as a global in the address (globals=theme:<mode>). The first mode is the story's own
// default, so the address as written works without JavaScript.

export const FRAME_THEME_JS = (src: string, modes: string[]) => `
(() => {
  const frame = document.querySelector(".frame-main iframe");
  const modes = ${JSON.stringify(modes)};
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const mode = () => {
    const set = document.documentElement.dataset.theme;
    return (set ? set === "dark" : dark.matches) ? modes[1] : modes[0];
  };
  let shown = modes[0];
  const follow = () => {
    if (mode() === shown) return;
    shown = mode();
    frame.src = ${JSON.stringify(src)} + "&globals=theme:" + shown;
  };
  document.addEventListener("themechange", follow);
  dark.addEventListener("change", follow);
  follow();
})();
`;
