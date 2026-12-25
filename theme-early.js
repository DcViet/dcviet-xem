// Before the first paint: the choice of this device (light, or dark), so that the page does not flash in another look. The rest is in theme.js.
(() => {
  let light = true; try { light = localStorage.getItem('dcviet-theme') !== 'dark'; } catch { /* no storage: light */ }
  if (light) document.documentElement.dataset.theme = 'light';
})();
