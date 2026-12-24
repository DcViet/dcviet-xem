// Light and dark. Dark is the page as drawn: every colour in the code is its dark value, and tone() gives the light one in its place. Colours of the page itself are in style.css
// (each rule holds its dark value, :root[data-theme=light] the light ones). A colour means the same in both: green passes, red fails, orange top bars, blue bottom bars.
const root = document.documentElement;
export const isLight = () => root.dataset.theme === 'light';

const LIGHT = {
  '#32f0a4': '#08804f', '#ff5468': '#cf2338', '#ffb340': '#a86400', '#8fa0ba': '#7d8da6', // passed, failed, to calculate again, not calculated (3D)
  '#4da3ff': '#1768c4', '#5aa9ff': '#1768c4', '#5cb0ff': '#1768c4', '#5b9bd5': '#2f6fae', '#ffa03a': '#a65000', '#ff9a4a': '#a65000', '#b6dd4e': '#5c7d0c', '#c9d3e4': '#55627a', '#c08bff': '#7a3fd0', // bars
  '#c58bff': '#7a3fd0', '#3ddc84': '#14804a', '#3fd0d0': '#08777d', '#8a94a8': '#626d80', '#e0b48a': '#80552a', '#ffcf5a': '#8a6500', // comparison with the next beam, laps to look at
  '#ffffff': '#0f1a2a', '#a9b8cd': '#3d4a60', '#070b12': '#ffffff', '#cfe4ff': '#23405f', '#5f7596': '#8496b0', '#7df3ff': '#00708a', // texts and their halo, diagram line, quiet beam, accent
  '#2a4a7a': '#8fb0dc', '#4f78b8': '#6f93c6', '#1a3a70': '#7f9fcb', '#dbe6f6': '#46556d', '#b4c2d8': '#8d9bb0', '#c7d4e8': '#7c8aa0', // slabs, walls, columns
  '#dff4ff': '#2c3b52', '#cfe6ff': '#35506f', '#9fb4d0': '#7f95b5', '#3f6f9c': '#9db4cc', '#1b2a40': '#d3dde8', '#070a10': '#e6ecf4', '#0a0f18': '#b9c5d6', // edges, concrete, ground grid, haze, light from below
};
const text = (n) => '#' + n.toString(16).padStart(6, '0');
/** The colour as it is drawn now: a text ('#rrggbb') or a number (0xrrggbb), answered in the same kind. */
export function tone(color) {
  if (!isLight()) return color;
  const light = LIGHT[typeof color === 'number' ? text(color) : color]; if (!light) return color;
  return typeof color === 'number' ? parseInt(light.slice(1), 16) : light;
}
/** The same table with its colours (the values, or the "color" of each value) read through tone() every time. */
export const tinted = (table) => Object.defineProperties({}, Object.fromEntries(Object.entries(table).map(([key, v]) =>
  [key, typeof v === 'object' ? { enumerable: true, value: Object.defineProperty({ ...v }, 'color', { enumerable: true, get: () => tone(v.color) }) } : { enumerable: true, get: () => tone(v) }])));

const bar = () => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isLight() ? '#eef2f8' : '#05070b');
export function switchTheme() {
  if (isLight()) delete root.dataset.theme; else root.dataset.theme = 'light';
  try { localStorage.setItem('dcviet-theme', isLight() ? 'light' : 'dark'); } catch { /* not kept: the page opens dark next time */ }
  bar();
}
bar();
