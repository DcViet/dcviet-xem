// The page as an app on a phone or a computer: kept for use without a network (sw.js), installed on the home screen, and the packages opened here kept on this device.
// Used only where no dcviet stands behind the page. Nothing here sends anything.

/** True when this page is served from the files kept on the device: there is no dcviet to ask. */
export const isKept = () => !!navigator.serviceWorker?.controller;
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Keeps the page's files for the next visits. The page works the same when the browser refuses. */
export function keepPage() { navigator.serviceWorker?.register('sw.js').catch(() => {}); }
export const pageIsKept = async () => !!(await navigator.serviceWorker?.getRegistration().catch(() => null))?.active && (await caches.keys()).some((n) => n.startsWith('dcviet-xem-')); // a page put out without a list of its files (sw.js, BUILD) keeps nothing

let offer = null, onOffer = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; onOffer?.(); });
addEventListener('appinstalled', () => { offer = null; onOffer?.(); });
export const install = { get possible() { return !!offer; }, ask() { const o = offer; offer = null; return o?.prompt(); }, set changed(f) { onOffer = f; } };

// The packages opened on this device, newest use first; one per project: opening a newer package of a project takes the place of the older one.
const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('dcviet-xem', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('packages', { keyPath: 'key' });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function store(mode, work) {
  const d = await db();
  try { return await new Promise((ok, no) => { const t = d.transaction('packages', mode), q = work(t.objectStore('packages')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); }
  finally { d.close(); }
}
export const shelf = {
  all: async () => (await store('readonly', (s) => s.getAll())).sort((a, b) => b.opened - a.opened),
  async put(blob, pack, project) {
    const bytes = await blob.arrayBuffer();
    await store('readwrite', (s) => s.put({ key: String(pack.projectId || pack.name), name: pack.name, project, built: pack.builtAt.getTime(), opened: Date.now(), bytes }));
    navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear it when the device runs short of space
  },
  remove: (key) => store('readwrite', (s) => s.delete(key)),
};
