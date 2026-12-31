// Keeps the page's own files on the device, so that it opens without a network. Registered only on a plain web host (offline.js), never on the page of a running dcviet.
// The two lines below are filled in when the page is published (dang-trang.ps1): BUILD names this set of files, FILES holds the SHA-256 of each one. Empty = keep nothing.
const BUILD = '6177d571424d';
const FILES = {
  '404.html': '668d3e6aa29d426ca3e386c9356a3fe58e9e00d299bd84851932d7da63813d9d',
  'account.js': '7e67ab34905c474ca6ac334e1128676517a9f673a09cfa2a5196e7a7cdfc465f',
  'anh-ban-ve.webp': 'b8697a7f9c9f3d121bb033e9a33bea5d264e32ba1c7f128d70b394f1fdda59b1',
  'anh-bo-tri.webp': '20b35f911ffb7bd6ce61834c945493575b6ffed486164b48bd373e6dd8ff0ca8',
  'anh-chia-se.png': 'd0a137afe4799d3edc93177fb2cc7a0fd3ea8896517468ae14948e8f5a310b08',
  'anh-cot-vach.webp': '0b49d9feb2aff7dbb662c7d9e731797564ba9a0396d2bab03fab9258f34383fa',
  'anh-cua-so.webp': '1c62d516ea08d79c4e5db4e7ffe23b4e80dec8904e3c0d7f94be84cb2bad27ca',
  'anh-khai-trien.webp': 'd13860cde5e272b2a2dfd691563e12e9123adcd1d39ff4a20ad1b1f610826255',
  'anh-kiem-tra.webp': '9d4ca9383803f5ca2d5bd44d8a4e0e2d871e5d27b0b2554b5bbdf61247049dca',
  'anh-mat-bang.webp': '554679f2fb5359a8576e2965bb4f481979af841bcb8857a646a9640a0b443221',
  'anh-thep-3d.webp': '62f20e3fb3c5b57010b52b63caa849ed0c02b76373ec94d78642580e116c57a9',
  'app.js': '9c9909d9528e693431e8b09a3b659f6419978c5fbe9467f94239d63114454080',
  'beamwin.js': 'fdbf33fca6c31e7fa773a7e6c8f0d4e8e2dc628c1a6b19d3eef891bf20b603a0',
  'cage3d.js': 'e8c7a4399be92562740c6738b444bf7ffb354ee008122cad5d91091f3332a995',
  'curves.js': 'd14accc2ebbdb55f71243e00c4fa07ef69939eaa5f1a9f0741a127781ccd3c63',
  'demo-bars.js': '76895afe720ee29821980079cf9e4ec662329158afc6f527bfc3d517073ee65d',
  'demo-house.js': '9ee1493e85ee0f6a11a1ec59901ea65d5032b65e92453a530a935b0a2ae7c696',
  'floors.js': '70e29c5d123f1f31aa7b5d47bb29ac2134432c1ef37eae5ae57da3297bb4a67d',
  'floor-turn.js': 'f71d96fe2869917ed4872626f53fbab7992e1b19936bd52a8adcbee498e497a3',
  'forces.js': 'cad0ebf75995a28248706d01e8fe52451833c16f1e8ccf245c572227fb767e41',
  'gate.js': '1b1752cb79873816422052830e41d3d0e408cfa671bc564bc05d2c59ef3da83d',
  'icons/app-192.png': 'f1cd3723919016246696b93d88ee641272fba9423c5b6d586f2fee3635830b4f',
  'icons/app-32.png': '9e4b3a29ea349a1c2dfdf3bd5d6ceda8dc22b870dac839f06cfdc4cc5bc29cfe',
  'icons/app-512.png': '42eef3a86cbebfa4e9d6918215a58a653932b2195264ad8647efbe7aa02ea776',
  'icons/app-maskable-512.png': '59c3054a8fb0aa63d1e11cd771a4e2bd324afedc71512d702c528a159df9ea51',
  'icons/app-touch-180.png': '0b068d8cbe875e0e2bd34f97b45514d0c9841034c5f911913e0d14b498b7084e',
  'in-app.js': '4a2cb4d1742608bbfb353058e6767e917ae4df406e453a87934d92a8882422a0',
  'index.html': '34910bdc98be63bdeaa7388631844780dd6b2c290291d2f86ecf30b1ea2ee589',
  'intro.js': '75ad77c22d933c9eefb7d984160697c40a3ac30f9deb2847605ca74a621c5e98',
  'layers.js': 'ffaf4a5921d58a258733d7e1db281718d9689084bf7a7c52c78b9b64466bb8a4',
  'manage.js': '9ae6c07226a2613e7c9a302825729f79e0e76a29f29b14220f66808fd9b3beef',
  'manifest.webmanifest': '401c64992627d96ceb81b3b4d23889711cced00de2b11429802bbc139959dc3f',
  'nav.js': '06b880c9547aaa94702a2e40c2a46241bddf94df8d46c1182777aae7f2fac70c',
  'nha-mau.bin': '42559cac1f2a910b645dfd9ace76f7efee3c4576592c356dbab1a6c6a7de7a0d',
  'offline.js': '2b9d954193573328c60db5fb78f081c10832a14f8336f3943693476d66cabe42',
  'package.js': '70bf234946877a7e9e24382f85d0127c9f9089c7a97bc9e01ff3e553f7b9b034',
  'paper.css': '4e23267adb075b3b01cbb6d99c80de53271cd564ab50df5a24545c63e36a7052',
  'paper3d.js': '930502740c6fcb2a35f65a966c81abea1e3ded31728c912adf93e5df3ce0da0e',
  'paper-view.css': '4403436ba8f66b1aec088d4b904356e251805d42952dcf4b9fa1e0a207930589',
  'part-forces.js': 'a4e3d55a781f210ed139f900c693a0c87b308a57f14f999ff9041cd014383902',
  'parts.js': '19d46ef32b18b409341a49527f3315aa00b85dc5edb0167067fb2a5a078d96f5',
  'phong/cascadia-mono-latin.woff2': '63c934c2c9c87115caf5ab65bae2fa5f63d18a76b0010a8dac6efda993847c13',
  'phong/cascadia-mono-vietnamese.woff2': '78f33360d63b1725bcc7d398e268d1660dafec0bb55610cea7b70531cff78d18',
  'phong/LICENSE': '82c05d6c53dfa0c9025985c19e371810020b74ed2c61d51d370f2a8ab2506d52',
  'plan2d.js': 'b3c8a20611f175e67eb5e4629da0f2b91e575600ab8ff85e6f7dc8caf2711b9f',
  'policy.js': '2fba5fdcce1dfd869e9487de788d5b271e7ef902800cdc7b87878e586d58ee73',
  'report-rules.js': '67040c51c9cccea25a9a51cceb59f28f44b68a667b8ce2dfbdf5b8bb5f3079ce',
  'reports.css': '3c941ffb4bfaa0c4e16e23e34100b3cefdd766e2f7c03bd7493b6c48eeabb326',
  'reports.js': '410302765519dab03813d452e4e2f16dc7f73cebf3239db29996fdff4f79f067',
  'sample-line.js': 'ad146244bdd3c868a0bbc1e04fb63f1739f96cd1ccb1c2975cd0ae07df7a078e',
  'share.js': '3fd25480c4d8c4dc9fbb286fe0fc0bda1f2ed9ca565a579d4b340a2c2f10a68f',
  'site.css': '977b1afb322b08dff8da4fa09f0828b022e09adae6425701b0928c3531c82d64',
  'site.js': '8043b481d568f401a336eecf009ff059d1b58c4e965801dd9ae5daf68f0f9fdc',
  'site-info.js': 'ac2a2da126e55de557c007347296b328bdc72a265debc4118821a3a08196ae8b',
  'slab-steel.js': '3281064786dc778b327c4778aa6dfdb923b2059d89dc5843b8e594f1d30ccfbd',
  'steps.js': 'e244b2d1f70dc6ed301f926091d8cc74bcce6ce9bc2e1fe2b93150964c760128',
  'story-beam.js': '0be14b96c0fdcb4cd00c6f1849bddb183bd455a525ebbc0074f0dc1d94586fc6',
  'style.css': 'fb1543a00b48765243e08c17df5769881b82ca661c2a2d9a0f9cd26a4a40e9d0',
  'tale.js': 'dc41a6a75ead4f49a4196466ba780a369aa3af360a1b7d9dc0a47431f54e3868',
  'theme.js': 'ce40ad4f7d3235a6bbbe59afa4e7e44f741e59f7877c736d12fb325a27038dfd',
  'theme-early.js': 'a4f4fb4bdffccdfc5d03896d3f08f12795d0217812dfe10a6ea94f961d8edf12',
  'vendor/three/LICENSE': '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
  'vendor/three/OrbitControls.js': 'e7fca2fe9e7670a828af9b28084669a5909445b7f36f1f26cee9bf8f2961c32c',
  'vendor/three/three.core.js': '613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578',
  'vendor/three/three.module.js': '104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341',
  'vert-steel.js': '5e5bb9e31832e27400d9fabe8614e921f5a690da386c64b09cd182f4b1f70ab8',
  'view3d.js': '19845ecc80dfb6d2b05af9713ce50f272e2f09a0730becf8de13f74afc31c026',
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
