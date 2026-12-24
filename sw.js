// Keeps the page's own files on the device, so that it opens without a network. Registered only on a plain web host (offline.js), never on the page of a running dcviet.
// The two lines below are filled in when the page is published (dang-trang.ps1): BUILD names this set of files, FILES holds the SHA-256 of each one. Empty = keep nothing.
const BUILD = 'b2d64add1114';
const FILES = {
  'account.js': '185a87ae29b763c763ee8f564052793e22727a4d9c7cf6c304f6d8c6440a3b4d',
  'app.js': '416df154b186d26d956db1c262d3f1bc50276fcafa9669ebce0b5d0183c92a81',
  'beamwin.js': 'cb1a39ff5e48f30ca3d58dd7dabd68acf0cba314eb949d100aec160d58c6bb9d',
  'cage3d.js': 'cb849cdc0800e15981a7f70f0a6fc79f35ded002e2a60edd22d1c379e599bbe5',
  'demo-bars.js': '20e0bb168e9ad9278cd3b83438d1761e53c85e6a52dae1c7db7f53a430404fd6',
  'demo-house.js': '0a7b7687c25f15fa58ae9fb75a6ff7b87dfc96b7fcc7976a66494730ee31e0bb',
  'forces.js': 'cad0ebf75995a28248706d01e8fe52451833c16f1e8ccf245c572227fb767e41',
  'gate.js': 'aa36a7b5f01990a4f55bfa623d9436bdd7501b3e44d87f94ae241b4872466125',
  'icons/app-192.png': '4fd170002944ed32ec34f9c2ec5fcce16ff6b4937bd51ebc32d59312b04773c0',
  'icons/app-512.png': '821e282ea3e99a52255f2a18883abaabb2405d2352372a26b5dc3692689c9df4',
  'icons/app-maskable-512.png': 'd0ea37b01cc26640573a7530447a550a76b1875cb5f96da0e8b01a15568db212',
  'icons/app-touch-180.png': 'b220e173ab78c42dfd435606fc956dec0ccd9a9daf64224a76095106037e4701',
  'index.html': 'd286b04328ded1087ef9600c0808dd58e11a3ba8fb4adf04bc104f82a6f6a840',
  'intro.js': '1bd4ba7f7baa5643f42f99ed316cc27d14e54ae1617e68790e9c126b75df6ecc',
  'layers.js': '6218089f1d110a0b9a11f5a6d1b2e50fffca12623fe1bc0f8286e0b424337e2b',
  'manage.js': 'e3a4fb283b291cecd886de863ddbdc1052343c2474e62b1d379e829355c3450e',
  'manifest.webmanifest': 'e2f25fd7f7fc4005c3757103572418a0c866669837801c55b06353a7adb2e9a4',
  'offline.js': '175c307529c6891dccfeaa38bc86341b31998b073ed4f4fca9f0c2a1ffacc042',
  'package.js': '0f91a223b8309698c3cd8bc1085e731f690537be9b9238de734a8ff49d0fa575',
  'paper.css': '5c777ad9b11b381be1a8bc7514ca0d4000ba4cc6d27ea150e96d438fc788452c',
  'paper-view.css': '2441d4551e178b95155d6818272f888569f58602a70a4e6378fedcd7aa7b850b',
  'part-forces.js': '38f9fc055054a820c9d94a3c04827a28fa7ef2fa1ec32d0e41b5efeff8ce42f3',
  'parts.js': '96d5de8634bb3d13e8ec075305742ead89cb5847999a0225a2923b9647f7dfdf',
  'plan2d.js': '2d42ad8cf11bf8822a736f0ca104b94efd618093f1a509e60c6fa974eeba0527',
  'slab-steel.js': '3281064786dc778b327c4778aa6dfdb923b2059d89dc5843b8e594f1d30ccfbd',
  'style.css': '1bb3ba267538d41908be553b04eb1e1ceced3991e12b392cbf231de75e0c5b6c',
  'theme.js': '7f255e54dd70e4c7d8bdf55f1d2bc335b9770c4a8908688d13adbbcba68f2850',
  'theme-early.js': '455d9da25a41811d5813810a6cf8ca2112392766897f7144a2a4ee96c85dd036',
  'vendor/three/LICENSE': '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
  'vendor/three/OrbitControls.js': 'e7fca2fe9e7670a828af9b28084669a5909445b7f36f1f26cee9bf8f2961c32c',
  'vendor/three/three.core.js': '613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578',
  'vendor/three/three.module.js': '104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341',
  'vert-steel.js': '6f244c696d458f8989144573a193e0a056d322900a7d988c8d86332ba46b85d2',
  'view3d.js': 'f24ceb9ef7788e0d39d14a2f3be08614fef22afb8bde5f629e947f7d69768aa7',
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
