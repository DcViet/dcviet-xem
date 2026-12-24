// Before the first paint: the choices of this device (light or dark, ruled frames), so that the page does not flash in another look. The rest is in theme.js.
(() => {
  let light = false, ruled = false; try { light = localStorage.getItem('dcviet-theme') === 'light'; ruled = localStorage.getItem('dcviet-frames') === 'ruled'; } catch { /* no storage: dark */ }
  const ask = new URLSearchParams(location.search).get('giay'); if (ask !== null) { ruled = true; if (ask) light = ask === 'sang'; }
  if (light) document.documentElement.dataset.theme = 'light';
  if (ruled) document.documentElement.dataset.sheet = 'paper';
})();
