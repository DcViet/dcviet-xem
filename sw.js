// Keeps the page's own files on the device, so that it opens without a network. Registered only on a plain web host (offline.js), never on the page of a running dcviet.
// The two lines below are filled in when the page is published (dang-trang.ps1): BUILD names this set of files, FILES holds the SHA-256 of each one. Empty = keep nothing.
const BUILD = '88cff21184e9';
const FILES = {
  '404.html': '188c376d8743293baa72c6a8a03abf4adbfd8be5c45a2b33415c8b82d8e1b312',
  'account.js': 'b8e42dea0cb8758f23c881411bfbefa7d88e4c1e2c97fa446775d534019d7452',
  'admin.js': 'fc6f1a50a1f8bd8b47ae9aef76588c2421845cd135f947b10b9ec46b36b98371',
  'anh-ban-ve.webp': 'b8697a7f9c9f3d121bb033e9a33bea5d264e32ba1c7f128d70b394f1fdda59b1',
  'anh-bo-tri.webp': '20b35f911ffb7bd6ce61834c945493575b6ffed486164b48bd373e6dd8ff0ca8',
  'anh-chia-se.png': '5b6fd086c83a33cf697ac61e56ed2585fbe9e978dc6aefb77b7fd1f08cf2fea1',
  'anh-cot-vach.webp': '0b49d9feb2aff7dbb662c7d9e731797564ba9a0396d2bab03fab9258f34383fa',
  'anh-cua-so.webp': '1c62d516ea08d79c4e5db4e7ffe23b4e80dec8904e3c0d7f94be84cb2bad27ca',
  'anh-khai-trien.webp': 'd13860cde5e272b2a2dfd691563e12e9123adcd1d39ff4a20ad1b1f610826255',
  'anh-kiem-tra.webp': '9d4ca9383803f5ca2d5bd44d8a4e0e2d871e5d27b0b2554b5bbdf61247049dca',
  'anh-thep-3d.webp': '62f20e3fb3c5b57010b52b63caa849ed0c02b76373ec94d78642580e116c57a9',
  'app.js': '0e9463acb5b0360a4766d3a8d279069cecfac5d30906f99969a82e0e9057ad2a',
  'beamwin.js': 'af6da17006ef1609ce17d24f03308656fd29b766b345c60602af45c771763ff0',
  'cage3d.js': 'cb849cdc0800e15981a7f70f0a6fc79f35ded002e2a60edd22d1c379e599bbe5',
  'demo-bars.js': '76895afe720ee29821980079cf9e4ec662329158afc6f527bfc3d517073ee65d',
  'demo-house.js': '9ee1493e85ee0f6a11a1ec59901ea65d5032b65e92453a530a935b0a2ae7c696',
  'forces.js': 'cad0ebf75995a28248706d01e8fe52451833c16f1e8ccf245c572227fb767e41',
  'gate.js': 'f26c7902678a591d27c2a41945089c6672a8f9637cc3b5f5489554fe202abb18',
  'icons/app-192.png': '4fd170002944ed32ec34f9c2ec5fcce16ff6b4937bd51ebc32d59312b04773c0',
  'icons/app-512.png': '821e282ea3e99a52255f2a18883abaabb2405d2352372a26b5dc3692689c9df4',
  'icons/app-maskable-512.png': 'd0ea37b01cc26640573a7530447a550a76b1875cb5f96da0e8b01a15568db212',
  'icons/app-touch-180.png': 'b220e173ab78c42dfd435606fc956dec0ccd9a9daf64224a76095106037e4701',
  'index.html': 'a030bb37094c79e5098751f5506a46d942ed74286470f33e4ce7ae71f64ad751',
  'intro.js': 'e3a7178b6b61317e84319e0c6728096dec3f652978e65ad773652476becab53c',
  'layers.js': '6218089f1d110a0b9a11f5a6d1b2e50fffca12623fe1bc0f8286e0b424337e2b',
  'manage.js': '58efb595b8810e3d769d88a9cae872d297a646f4b1b0cf7eadef8d8b85fb7421',
  'manifest.webmanifest': '3469b0e6eccda4cd837df54fe906870a0808797959b0b4473e026ffebf9475b6',
  'nav.js': '966863464bb5c918fb6173433bc431344344f151acb2676abc25a9f60795db67',
  'nha-mau.bin': '42559cac1f2a910b645dfd9ace76f7efee3c4576592c356dbab1a6c6a7de7a0d',
  'offline.js': '175c307529c6891dccfeaa38bc86341b31998b073ed4f4fca9f0c2a1ffacc042',
  'package.js': '0f91a223b8309698c3cd8bc1085e731f690537be9b9238de734a8ff49d0fa575',
  'paper.css': '1a164a460c29de140f273f73592192a0c7a6d6d570b1e912ca749b75cf558a16',
  'paper3d.js': 'e3bd45fcf81ac1febfbeaa9bce777ca6ab10ec33fda48943325ea90a8aa027d1',
  'paper-view.css': '9f2f02ab8bea2fc96efc0bac1b7adc1166475fea631b7ea39b0028df4663a318',
  'part-forces.js': '38f9fc055054a820c9d94a3c04827a28fa7ef2fa1ec32d0e41b5efeff8ce42f3',
  'parts.js': '96d5de8634bb3d13e8ec075305742ead89cb5847999a0225a2923b9647f7dfdf',
  'plan2d.js': '2d42ad8cf11bf8822a736f0ca104b94efd618093f1a509e60c6fa974eeba0527',
  'sample-line.js': '9af072a0e2df5314aa52c21234c0c20c2bcb3f4570ff266cdd62f6f8fff3ea08',
  'site.css': '6a9fcadd55641d0a02f1e7d28c012fda3c9236e83e4431bfc6617517a47fa846',
  'site.js': '45912cf3cfb687e7f40955af788228350d394b62468e24c95e7cfc270f3a113c',
  'site-info.js': '5d66349712484da4cf403b788393b58ffe56684c84d45625207b669f99e9183a',
  'slab-steel.js': '3281064786dc778b327c4778aa6dfdb923b2059d89dc5843b8e594f1d30ccfbd',
  'story-beam.js': '3814dfd98376c7dc7064a21594b9df0997e940f61a62d421105ca0ef9cec3f6e',
  'style.css': 'dfd5a1a347ac4a81940c513e322f5e042d45e377fe2f4a8da12f65fb1eb4385e',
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
