// Before the first paint: the light or dark choice of this device, so that the page does not flash in the other one. The rest is in theme.js.
try { if (localStorage.getItem('dcviet-theme') === 'light') document.documentElement.dataset.theme = 'light'; } catch { /* no storage: dark */ }
