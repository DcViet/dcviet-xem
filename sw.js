// Keeps the page's own files on the device, so that it opens without a network. Registered only on a plain web host (offline.js), never on the page of a running dcviet.
// The two lines below are filled in when the page is published (dang-trang.ps1): BUILD names this set of files, FILES holds the SHA-256 of each one. Empty = keep nothing.
const BUILD = '3eea6ca97457';
const FILES = {
  '404.html': '3f196d77e73e92667c2a0066f8a287abdb97e1d1508b24f8bf158a1612e67b18',
  'account.js': '94c8f2621df1955acd5fa228c1beed286c728f07bcf58ac6530b50d43c45dd81',
  'anh-ban-ve.webp': 'b8697a7f9c9f3d121bb033e9a33bea5d264e32ba1c7f128d70b394f1fdda59b1',
  'anh-bo-tri.webp': '20b35f911ffb7bd6ce61834c945493575b6ffed486164b48bd373e6dd8ff0ca8',
  'anh-chia-se.png': '94e86be418589437539ac3adb46184dde1b686db127ef75f91aa0b825af41e90',
  'anh-cot-vach.webp': '0b49d9feb2aff7dbb662c7d9e731797564ba9a0396d2bab03fab9258f34383fa',
  'anh-cua-so.webp': '1c62d516ea08d79c4e5db4e7ffe23b4e80dec8904e3c0d7f94be84cb2bad27ca',
  'anh-khai-trien.webp': 'd13860cde5e272b2a2dfd691563e12e9123adcd1d39ff4a20ad1b1f610826255',
  'anh-kiem-tra.webp': '9d4ca9383803f5ca2d5bd44d8a4e0e2d871e5d27b0b2554b5bbdf61247049dca',
  'anh-mat-bang.webp': '554679f2fb5359a8576e2965bb4f481979af841bcb8857a646a9640a0b443221',
  'anh-thep-3d.webp': '62f20e3fb3c5b57010b52b63caa849ed0c02b76373ec94d78642580e116c57a9',
  'app.js': '76f845d6fc964d1b83e457b192fdfea45859950900a1ad9a0ef9f621ac29de89',
  'beamwin.js': 'f5808d68fa83922287e05a3f1920c6b32708093f579b595d6d92ec40abbba9cf',
  'cage3d.js': 'cb849cdc0800e15981a7f70f0a6fc79f35ded002e2a60edd22d1c379e599bbe5',
  'demo-bars.js': '76895afe720ee29821980079cf9e4ec662329158afc6f527bfc3d517073ee65d',
  'demo-house.js': '9ee1493e85ee0f6a11a1ec59901ea65d5032b65e92453a530a935b0a2ae7c696',
  'floors.js': '70e29c5d123f1f31aa7b5d47bb29ac2134432c1ef37eae5ae57da3297bb4a67d',
  'floor-turn.js': 'f71d96fe2869917ed4872626f53fbab7992e1b19936bd52a8adcbee498e497a3',
  'forces.js': 'cad0ebf75995a28248706d01e8fe52451833c16f1e8ccf245c572227fb767e41',
  'gate.js': '59a02932a7db4b79bd516ab80ae9e08908a699b0b219c8079c77702d4cf99e68',
  'icons/app-192.png': '2f16f9c4f62fc2e0ae9043a565fe05cf0670c85d6e88ff7be608b59eccbfd61e',
  'icons/app-32.png': '0065bc645bb8099a9cd03fe8b8cdd8dc284d38c8a80b5a2d12112480d69ef471',
  'icons/app-512.png': '67fe9f67a2d60fba3f2ed760d4e3a4c12696a788db2d9d6e7d5aabad8654b463',
  'icons/app-maskable-512.png': 'd4bf9d6eece9a9c1fcd36a51932c2e0ac568a9a62bc86d93294150edd577086a',
  'icons/app-touch-180.png': '6a9b74c3670546a440822fdb4059d042575f6bab276ef28e9bee619378146220',
  'index.html': 'aa164645dc31b802b0c87fa3f0c3959a82c6582cf590f1e46d128b19f8f55a80',
  'intro.js': '188b0ce098444c26fae2a3aff6afc0f0b5700018a0db67f70cacbb4d37ed33b9',
  'layers.js': '790db59604b8848529e3b880ab3728326abdf72160960c8d82b9e850958085ac',
  'manage.js': '9ae6c07226a2613e7c9a302825729f79e0e76a29f29b14220f66808fd9b3beef',
  'manifest.webmanifest': '3469b0e6eccda4cd837df54fe906870a0808797959b0b4473e026ffebf9475b6',
  'nav.js': 'eee1214cf6ecaaa61fb5fc6e2f0f126fd72b765232db5cfd036dc5a376c702e5',
  'nha-mau.bin': '42559cac1f2a910b645dfd9ace76f7efee3c4576592c356dbab1a6c6a7de7a0d',
  'offline.js': '2b9d954193573328c60db5fb78f081c10832a14f8336f3943693476d66cabe42',
  'package.js': 'f77750a23a78bf704cda99fa5e570b02ed5bdf8d5057c901a57bf5d576ff32c3',
  'paper.css': 'b7a46b4bc1e1c3af2dab1b99f25ab7dbce0eb2fb9dc2f9a899db5e96698ac9e3',
  'paper3d.js': 'd9fed03ec7606505898fd0eb836bea66511dbc4dc21a6650839180b5fcc1f9d2',
  'paper-view.css': '191d3ee97829e8f7861e558f874acec52331a8cc68cdef20efdc3e22e56a85ce',
  'part-forces.js': 'a4e3d55a781f210ed139f900c693a0c87b308a57f14f999ff9041cd014383902',
  'parts.js': 'd6769b532863abaa5f3bc24a6f5b7826df1b97a39f095dc151dbf72f3fe848f7',
  'phong/cascadia-mono-latin.woff2': '63c934c2c9c87115caf5ab65bae2fa5f63d18a76b0010a8dac6efda993847c13',
  'phong/cascadia-mono-vietnamese.woff2': '78f33360d63b1725bcc7d398e268d1660dafec0bb55610cea7b70531cff78d18',
  'phong/LICENSE': '82c05d6c53dfa0c9025985c19e371810020b74ed2c61d51d370f2a8ab2506d52',
  'plan2d.js': '67e237deeadd5e4ab90d7f0ed465b05a2c2cc925a5293ab6f026600bf79f884d',
  'report-rules.js': '67040c51c9cccea25a9a51cceb59f28f44b68a667b8ce2dfbdf5b8bb5f3079ce',
  'reports.css': '3c941ffb4bfaa0c4e16e23e34100b3cefdd766e2f7c03bd7493b6c48eeabb326',
  'reports.js': 'b335ceefb384a9b86f338dee0ea49af2fd7fa1444615dd122cf364299246b5cd',
  'sample-line.js': '9af072a0e2df5314aa52c21234c0c20c2bcb3f4570ff266cdd62f6f8fff3ea08',
  'share.js': 'fc9afae1f73728893a6df8e56b3d631a46e9555aed6e65b08a8b77a2cf5c4cc9',
  'site.css': 'de52db649d487fa13dbae96a91c520be3f92492de9a1bed8127d1f2658c8f7ed',
  'site.js': '5c3498186efe3f906254db1d628750a732c834bac4f03c4f8ea25820d1420ff3',
  'site-info.js': '831b28894bf44a23f21a8f4377ca04605140de3d23d4af94ee12270f5657e637',
  'slab-steel.js': '3281064786dc778b327c4778aa6dfdb923b2059d89dc5843b8e594f1d30ccfbd',
  'story-beam.js': '3814dfd98376c7dc7064a21594b9df0997e940f61a62d421105ca0ef9cec3f6e',
  'style.css': '86c97e01b60caac92e6659a2ddb82d5830ce008b6245280d1328da2dfcd7f700',
  'tale.js': '33af876343b3d74b93262ed6658ddd1bb00087a00306cb128669c40cfcc98876',
  'theme.js': 'acfd7822c293dda558e2d63f46ad373b0518f51dca8db5ce4010e09604cd4acf',
  'theme-early.js': 'a4f4fb4bdffccdfc5d03896d3f08f12795d0217812dfe10a6ea94f961d8edf12',
  'vendor/three/LICENSE': '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
  'vendor/three/OrbitControls.js': 'e7fca2fe9e7670a828af9b28084669a5909445b7f36f1f26cee9bf8f2961c32c',
  'vendor/three/three.core.js': '613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578',
  'vendor/three/three.module.js': '104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341',
  'vert-steel.js': '8130faf71352ea4bde59d503efb1feb817642955bc1ea8200f4f45830df58200',
  'view3d.js': '812d449389929b41a92d1084625e03990e4c0e8b7d68ee45681278a9ab2cdd0f',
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
