// Keeps the page's own files on the device, so that it opens without a network. Registered only on a plain web host (offline.js), never on the page of a running dcviet.
// The two lines below are filled in when the page is published (dang-trang.ps1): BUILD names this set of files, FILES holds the SHA-256 of each one. Empty = keep nothing.
const BUILD = '06c3ac648ba9';
const FILES = {
  'app.js': '46e8fdfbe8751e31d335696ad4d160bf8b1a6d0148da9a4f462561cd5883a2c7',
  'beamwin.js': '86df25e4fc48eb0343cded2339a0d58b5c15db6c0bd6ac139dfaa041145a692b',
  'cage3d.js': '9382508af31bea049251fddb49dbbd6d15d580416ad9115f82978bcb72d5df8a',
  'demo-bars.js': 'e157d8f0fe687406a998988f6e6f6ae4bb854ee06086251308ce6ef72f941516',
  'forces.js': '8359030af959456c4236a396f18d2cdbee49110007ef8da6c3117e06de88ad7e',
  'icons/app-192.png': '4fd170002944ed32ec34f9c2ec5fcce16ff6b4937bd51ebc32d59312b04773c0',
  'icons/app-512.png': '821e282ea3e99a52255f2a18883abaabb2405d2352372a26b5dc3692689c9df4',
  'icons/app-maskable-512.png': 'd0ea37b01cc26640573a7530447a550a76b1875cb5f96da0e8b01a15568db212',
  'icons/app-touch-180.png': 'b220e173ab78c42dfd435606fc956dec0ccd9a9daf64224a76095106037e4701',
  'index.html': 'bd8a12b79332cda863cee93268f97a55979b12b6d099b84494e0b82017ef5868',
  'manifest.webmanifest': 'e2f25fd7f7fc4005c3757103572418a0c866669837801c55b06353a7adb2e9a4',
  'offline.js': '175c307529c6891dccfeaa38bc86341b31998b073ed4f4fca9f0c2a1ffacc042',
  'package.js': '090648bfb97a09aa0dd3e881abb33f49e03ee2111578f7668786bb939e4f6d6f',
  'plan2d.js': 'c92267fbb4eaeedb8288c28aa1536c614124a90e5e923e884af5b51d012f8953',
  'style.css': '536c0b20a7150d284e2f448d50b6f3415d21bc17bc4d529083bd06f4035fa678',
  'vendor/three/LICENSE': '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
  'vendor/three/OrbitControls.js': 'e7fca2fe9e7670a828af9b28084669a5909445b7f36f1f26cee9bf8f2961c32c',
  'vendor/three/three.core.js': '613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578',
  'vendor/three/three.module.js': '104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341',
  'view3d.js': 'a55cb11342bdc637da48bebbfeb32101596b64055d09b6fe5e8ad8b6b630b8c2',
};
// The browser storage is shared with every other site of the same address: only caches of this name are ever touched.
const PREFIX = 'dcviet-xem-', NAME = PREFIX + BUILD;
const at = (path) => new URL(path, self.registration.scope).href;

// All files or none: a set with one wrong file (half an update, the sign-in page of a public wifi in place of a script) is refused, and the set already kept goes on serving.
async function keep() {
  if (!BUILD) return;
  const got = await Promise.all(Object.entries(FILES).map(async ([path, sha]) => {
    const r = await fetch(at(path), { cache: 'reload' }); if (!r.ok) throw new Error(path + ' ' + r.status);
    const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (sum !== sha) throw new Error(path + ': not the published file'); return [path, r];
  }));
  const cache = await caches.open(NAME); await Promise.all(got.map(([path, r]) => cache.put(at(path), r)));
}
// A complete new set takes over at once and is used from the next opening on: the page loads all its code when it opens (no import() later), so an open page is not touched.
self.addEventListener('install', (e) => e.waitUntil(keep().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== NAME) await caches.delete(name);
  await self.clients.claim();
})()));

// Answers only for the page's own files; anything else (a package beside the page) goes to the network and is never kept here.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  url.search = ''; url.hash = '';
  const path = url.href === at('./') ? 'index.html' : url.href.startsWith(at('./')) ? url.href.slice(at('./').length) : '';
  if (!Object.hasOwn(FILES, path)) return;
  e.respondWith((async () => (await (await caches.open(NAME)).match(at(path))) || fetch(e.request))());
});
