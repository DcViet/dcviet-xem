// Light and dark. Light is how the page opens; dark is how it was drawn: every colour in the code is its dark value, and tone() gives the light one in its place. Colours of the page itself are in style.css
// (each rule holds its dark value, :root[data-theme=light] the light ones). A colour means the same in both: green passes, red fails, orange top bars, blue bottom bars.
const root = document.documentElement;
export const isLight = () => root.dataset.theme === 'light';
/** The drawings in ink, on the light ground (spec WST, section 5). On the dark ground they keep their colours. */
export const isPaper = isLight;

const LIGHT = {
  '#32f0a4': '#08804f', '#ff5468': '#cf2338', '#ffb340': '#a86400', '#8fa0ba': '#7d8da6', // passed, failed, to calculate again, not calculated (3D)
  '#4da3ff': '#1768c4', '#5aa9ff': '#1768c4', '#5cb0ff': '#1768c4', '#5b9bd5': '#2f6fae', '#ffa03a': '#a65000', '#ff9a4a': '#a65000', '#b6dd4e': '#5c7d0c', '#c9d3e4': '#55627a', '#c08bff': '#7a3fd0', // bars
  '#c58bff': '#7a3fd0', '#3ddc84': '#14804a', '#3fd0d0': '#08777d', '#8a94a8': '#626d80', '#e0b48a': '#80552a', '#ff8ad0': '#b02a7c', '#ffcf5a': '#8a6500', // comparison with the next beam, laps to look at
  '#ffffff': '#0f1a2a', '#a9b8cd': '#3d4a60', '#070b12': '#ffffff', '#cfe4ff': '#23405f', '#5f7596': '#8496b0', '#7df3ff': '#00708a', // texts and their halo, diagram line, quiet beam, accent
  '#2a4a7a': '#8fb0dc', '#4f78b8': '#6f93c6', '#1a3a70': '#7f9fcb', '#dbe6f6': '#46556d', '#b4c2d8': '#8d9bb0', '#c7d4e8': '#7c8aa0', // slabs, walls, columns
  '#dff4ff': '#2c3b52', '#cfe6ff': '#35506f', '#9fb4d0': '#7f95b5', '#3f6f9c': '#9db4cc', '#1b2a40': '#d3dde8', '#070a10': '#e6ecf4', '#0a0f18': '#b9c5d6', // edges, concrete, ground grid, haze, light from below
};
const PAPER = { ...LIGHT,
  '#32f0a4': '#0b7a4b', '#ff5468': '#c4261d', '#ffb340': '#a86400', '#8fa0ba': '#a9bfe3', '#6b7789': '#6f85ad', // the checks
  '#4da3ff': '#1c54a8', '#5aa9ff': '#1c54a8', '#5cb0ff': '#1c54a8', '#5b9bd5': '#7f9fd6', '#ffa03a': '#b8390a', '#ff9a4a': '#d03f0a', '#c9d3e4': '#3d4a66', // bars
  '#ffffff': '#14213d', '#a9b8cd': '#33415f', '#070b12': '#ffffff', '#cfe4ff': '#1b3c86', '#5f7596': '#8fa6cf', '#7df3ff': '#1c54a8',
  '#4f78b8': '#ffffff', '#1a3a70': '#000000', '#dbe6f6': '#1b3c86', '#b4c2d8': '#ffffff', '#c7d4e8': '#ffffff', // slabs, walls, columns: white in 3D, walls filled in on the plan
  '#dff4ff': '#1b3c86', '#cfe6ff': '#1b3c86', '#9fb4d0': '#a9bfe3',
};
/** Dark: what is not a result or a bar is silver or the night blue of the ground, so that green, red, blue and orange say something. */
const DARK = { '#2a4a7a': '#3a5080', '#4f78b8': '#6c88b8', '#1a3a70': '#1c2f55', '#3f6f9c': '#3b5483', '#1b2a40': '#182a4a', '#7df3ff': '#f1f3f6', '#cfe6ff': '#dfe3ea', '#dff4ff': '#e6eaf0', '#070a10': '#0a1222', '#0a0f18': '#0c1629', '#5f7596': '#6c84ae',
  '#a9b8cd': '#dfe3ea', '#6b7789': '#8a919d', '#8fa0ba': '#8a919d', '#070b12': '#0a1222', '#cfe4ff': '#e6eaf0', '#dbe6f6': '#c3c9d3', '#b4c2d8': '#b9bfca', '#c7d4e8': '#ccd1da', '#9fb4d0': '#a8aeb9' };
const text = (n) => '#' + n.toString(16).padStart(6, '0');
/** The colour as it is drawn now: a text ('#rrggbb') or a number (0xrrggbb), answered in the same kind. */
export function tone(color) {
  const light = (isLight() ? PAPER : DARK)[typeof color === 'number' ? text(color) : color]; if (!light) return color;
  return typeof color === 'number' ? parseInt(light.slice(1), 16) : light;
}
/** The same table with its colours (the values, or the "color" of each value) read through tone() every time. */
export const tinted = (table) => Object.defineProperties({}, Object.fromEntries(Object.entries(table).map(([key, v]) =>
  [key, typeof v === 'object' ? { enumerable: true, value: Object.defineProperty({ ...v }, 'color', { enumerable: true, get: () => tone(v.color) }) } : { enumerable: true, get: () => tone(v) }])));

// The bar of the browser takes the colour of what is on the screen: the console, or the squared paper of the pages in front of it (paper.css).
const bar = () => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', !isLight() ? '#070d1a' : document.body?.matches('.gated,.fronted,.sited') ? '#e6eef8' : '#eef2f8');
/** A page came to the front or left it (its class is on the body by now). */
export const onPaper = bar;
/** Dark to light and back. */
export function switchTheme(light = !isLight()) {
  if (light) root.dataset.theme = 'light'; else delete root.dataset.theme;
  try { localStorage.setItem('dcviet-theme', light ? 'light' : 'dark'); } catch { /* not kept: the page opens light next time */ }
  bar();
}
bar();
