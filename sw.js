// Keeps the page's own files on the device, so that it opens without a network. Registered only on a plain web host (offline.js), never on the page of a running dcviet.
// The two lines below are filled in when the page is published (dang-trang.ps1): BUILD names this set of files, FILES holds the SHA-256 of each one. Empty = keep nothing.
const BUILD = '4bd8feece063';
const FILES = {
  '404.html': 'c15399ceff0084255643d0c122badb7079d65cb83b3e089bce339c294d5da79a',
  'account.js': 'e20a83eefd2ec1afda9b938ddde81756629d9afc06bf13d36e2a78b2cd4be418',
  'anh-ban-ve.webp': 'b8697a7f9c9f3d121bb033e9a33bea5d264e32ba1c7f128d70b394f1fdda59b1',
  'anh-bo-tri.webp': '20b35f911ffb7bd6ce61834c945493575b6ffed486164b48bd373e6dd8ff0ca8',
  'anh-chia-se.png': 'abf755cea9ff11ad24ef0ec4570c4a5c5163cfd572b24eda87c77c5c084cbd7f',
  'anh-cot-vach.webp': '0b49d9feb2aff7dbb662c7d9e731797564ba9a0396d2bab03fab9258f34383fa',
  'anh-cua-so.webp': '1c62d516ea08d79c4e5db4e7ffe23b4e80dec8904e3c0d7f94be84cb2bad27ca',
  'anh-khai-trien.webp': 'd13860cde5e272b2a2dfd691563e12e9123adcd1d39ff4a20ad1b1f610826255',
  'anh-kiem-tra.webp': '9d4ca9383803f5ca2d5bd44d8a4e0e2d871e5d27b0b2554b5bbdf61247049dca',
  'anh-thep-3d.webp': '62f20e3fb3c5b57010b52b63caa849ed0c02b76373ec94d78642580e116c57a9',
  'app.js': '6ec850f572601ad8baf86fe9daa0b1fedaf22a67d6c28121b7cf76eed65f2521',
  'beamwin.js': 'af6da17006ef1609ce17d24f03308656fd29b766b345c60602af45c771763ff0',
  'cage3d.js': 'cb849cdc0800e15981a7f70f0a6fc79f35ded002e2a60edd22d1c379e599bbe5',
  'demo-bars.js': '76895afe720ee29821980079cf9e4ec662329158afc6f527bfc3d517073ee65d',
  'demo-house.js': '9ee1493e85ee0f6a11a1ec59901ea65d5032b65e92453a530a935b0a2ae7c696',
  'forces.js': 'cad0ebf75995a28248706d01e8fe52451833c16f1e8ccf245c572227fb767e41',
  'gate.js': '0209c324039817f5bc72b97ed47f3119d10191b56a1ea1c2fb719340555ec913',
  'icons/app-192.png': '2f16f9c4f62fc2e0ae9043a565fe05cf0670c85d6e88ff7be608b59eccbfd61e',
  'icons/app-32.png': '0065bc645bb8099a9cd03fe8b8cdd8dc284d38c8a80b5a2d12112480d69ef471',
  'icons/app-512.png': '67fe9f67a2d60fba3f2ed760d4e3a4c12696a788db2d9d6e7d5aabad8654b463',
  'icons/app-maskable-512.png': 'd4bf9d6eece9a9c1fcd36a51932c2e0ac568a9a62bc86d93294150edd577086a',
  'icons/app-touch-180.png': '6a9b74c3670546a440822fdb4059d042575f6bab276ef28e9bee619378146220',
  'index.html': 'c4d54e2bbcc6d1995a57052c1f31b205451c447d24b90ffab7810707c7e695dc',
  'intro.js': '8774b90767a21bb0110090b08e6baf8d4fb197d676643984fa30804440caf7f2',
  'layers.js': '6218089f1d110a0b9a11f5a6d1b2e50fffca12623fe1bc0f8286e0b424337e2b',
  'manage.js': '9addcf404c5136e0171e53474cedc22d3f9db44d9d9d3a0b603c2a505a6b3e92',
  'manifest.webmanifest': '3469b0e6eccda4cd837df54fe906870a0808797959b0b4473e026ffebf9475b6',
  'nav.js': 'ebdfd1d9388db6254f49af47ab9264f9a37d70b09fcf7e81bd02b91e249b14fc',
  'nha-mau.bin': '42559cac1f2a910b645dfd9ace76f7efee3c4576592c356dbab1a6c6a7de7a0d',
  'offline.js': '175c307529c6891dccfeaa38bc86341b31998b073ed4f4fca9f0c2a1ffacc042',
  'package.js': 'd2f589db4becf79de24744c392ef8069eb25c205b2deb81720802a881e5d34d2',
  'paper.css': '1cd1fb6a9345faaaf708e5cb6cd96206f1ffb41aea293adf4e27218d458f29d7',
  'paper3d.js': 'e3bd45fcf81ac1febfbeaa9bce777ca6ab10ec33fda48943325ea90a8aa027d1',
  'paper-view.css': '14bacc7f914cbe87260f8e6ee429cf58a0f7af0b667b28eda82b25a6754695ac',
  'part-forces.js': '38f9fc055054a820c9d94a3c04827a28fa7ef2fa1ec32d0e41b5efeff8ce42f3',
  'parts.js': '96d5de8634bb3d13e8ec075305742ead89cb5847999a0225a2923b9647f7dfdf',
  'plan2d.js': '2d42ad8cf11bf8822a736f0ca104b94efd618093f1a509e60c6fa974eeba0527',
  'sample-line.js': '9af072a0e2df5314aa52c21234c0c20c2bcb3f4570ff266cdd62f6f8fff3ea08',
  'share.js': '211142d22bb777f3f1993c279836efa712e39eac8b1bf1ae79e9327d4afa9d74',
  'site.css': '0496ae85ae7176ff7dc7132f0e5389591dcada3d671700d109991213f7527811',
  'site.js': 'f1304dac164b3c72f397cdb8969ed2f71a325146af584e6241e60989ffe04f5c',
  'site-info.js': '831b28894bf44a23f21a8f4377ca04605140de3d23d4af94ee12270f5657e637',
  'slab-steel.js': '3281064786dc778b327c4778aa6dfdb923b2059d89dc5843b8e594f1d30ccfbd',
  'story-beam.js': '3814dfd98376c7dc7064a21594b9df0997e940f61a62d421105ca0ef9cec3f6e',
  'style.css': 'f21c07e4c0a7fd65aa7cf0bff4bc3d0337ddb4b3a1badde988f67ef66006e451',
  'tale.js': '33af876343b3d74b93262ed6658ddd1bb00087a00306cb128669c40cfcc98876',
  'theme.js': 'acfd7822c293dda558e2d63f46ad373b0518f51dca8db5ce4010e09604cd4acf',
  'theme-early.js': 'a4f4fb4bdffccdfc5d03896d3f08f12795d0217812dfe10a6ea94f961d8edf12',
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
