// Keeps the page's own files on the device, so that it opens without a network. Registered only on a plain web host (offline.js), never on the page of a running dcviet.
// The two lines below are filled in when the page is published (dang-trang.ps1): BUILD names this set of files, FILES holds the SHA-256 of each one. Empty = keep nothing.
const BUILD = '6cc143fb1e0f';
const FILES = {
  'account.js': '9270557d64e4348b3b8a550efef4ba861cdae4edc544444cc04e780ca26c03e6',
  'app.js': '18fbc5b59ea1d2299bd62d56203f06d201ef610914ddb144a61ead4b3cced428',
  'beamwin.js': '0de469734988b603caa44b31f0c312e9a78c13571bba417f57f362e36c8c6573',
  'cage3d.js': 'cb849cdc0800e15981a7f70f0a6fc79f35ded002e2a60edd22d1c379e599bbe5',
  'demo-bars.js': 'e157d8f0fe687406a998988f6e6f6ae4bb854ee06086251308ce6ef72f941516',
  'forces.js': '34bf66fcdc65fd23d2f25620aef4c3a83db4ddb752f9213ceeb0e3168537eb6a',
  'gate.js': '4c24cbfbe367c2189de0a3d5aa2a2077a5fcd3071554b72b32c60f99fc586854',
  'icons/app-192.png': '4fd170002944ed32ec34f9c2ec5fcce16ff6b4937bd51ebc32d59312b04773c0',
  'icons/app-512.png': '821e282ea3e99a52255f2a18883abaabb2405d2352372a26b5dc3692689c9df4',
  'icons/app-maskable-512.png': 'd0ea37b01cc26640573a7530447a550a76b1875cb5f96da0e8b01a15568db212',
  'icons/app-touch-180.png': 'b220e173ab78c42dfd435606fc956dec0ccd9a9daf64224a76095106037e4701',
  'index.html': '3984966fad36ba66c488e0cba54d5a060c80d36c680740e62d1e6c0f7040abc0',
  'manifest.webmanifest': 'e2f25fd7f7fc4005c3757103572418a0c866669837801c55b06353a7adb2e9a4',
  'offline.js': '175c307529c6891dccfeaa38bc86341b31998b073ed4f4fca9f0c2a1ffacc042',
  'package.js': '090648bfb97a09aa0dd3e881abb33f49e03ee2111578f7668786bb939e4f6d6f',
  'plan2d.js': 'cdb227fda115e076b2cc5b70791f2abc159bfee72b0bf89f7aa1ccc508a39da8',
  'style.css': '3ed922cd455b1e36795da0825e31be02ea55fb476dcbb9e566f1e541c6b31e3a',
  'theme.js': 'fcb2ede83af237c7138d34f0c2cef77199478d532ea9eba34ba5f6800ad70a6f',
  'theme-early.js': '7f6fab0be4b0c151c6989d17d609d504289341db1927314f3bab543d07ed0ff7',
  'vendor/three/LICENSE': '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
  'vendor/three/OrbitControls.js': 'e7fca2fe9e7670a828af9b28084669a5909445b7f36f1f26cee9bf8f2961c32c',
  'vendor/three/three.core.js': '613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578',
  'vendor/three/three.module.js': '104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341',
  'view3d.js': 'a3e75be2bd14e72d6172cf8cf0cc370dda40b6026ca7597d6c663ac939144a0a',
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
