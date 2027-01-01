// Keeps the page's own files on the device, so that it opens without a network. Registered only on a plain web host (offline.js), never on the page of a running dcviet.
// The two lines below are filled in when the page is published (dang-trang.ps1): BUILD names this set of files, FILES holds the SHA-256 of each one. Empty = keep nothing.
const BUILD = '9e74c5da081d';
const FILES = {
  '404.html': 'cbfc4c8346afa753c3ef41582e089aa5d51a1df039186bd3d03e62bd93f9eba1',
  'account.js': '46d71ac2631ce1265115b7467e66da2f9259c0dc1b5848b6f60cbb5f6dd26d87',
  'anh-ban-ve.webp': 'b8697a7f9c9f3d121bb033e9a33bea5d264e32ba1c7f128d70b394f1fdda59b1',
  'anh-bo-tri.webp': 'a93d7f7f439968757b66f0dd1e96976b3bc1ef446c8b3486adb3b06a1b44c950',
  'anh-chia-se.png': 'd0a137afe4799d3edc93177fb2cc7a0fd3ea8896517468ae14948e8f5a310b08',
  'anh-cot-vach.webp': '0b49d9feb2aff7dbb662c7d9e731797564ba9a0396d2bab03fab9258f34383fa',
  'anh-cua-so.webp': '9c70c7ddcebbfaf89f96d842251728c43a8f38aa421ce5349696a380e148b502',
  'anh-khai-trien.webp': 'd13860cde5e272b2a2dfd691563e12e9123adcd1d39ff4a20ad1b1f610826255',
  'anh-kiem-tra.webp': '9d4ca9383803f5ca2d5bd44d8a4e0e2d871e5d27b0b2554b5bbdf61247049dca',
  'anh-mat-bang.webp': '554679f2fb5359a8576e2965bb4f481979af841bcb8857a646a9640a0b443221',
  'anh-thep-3d.webp': '62f20e3fb3c5b57010b52b63caa849ed0c02b76373ec94d78642580e116c57a9',
  'app.js': '3bfbd62bf667bd78e13885703d252858b2237f3bc4054be0a0a73d2c316e9016',
  'beamwin.js': '2cd696030a54d789d21aae8fd11214372fcc11acb8d739f64386147136cff0cb',
  'cage3d.js': 'dbc14c46156e5c1bf4eb0ef5ab6b1776687637926eb9fa973619ef079c7f277e',
  'curves.js': 'd14accc2ebbdb55f71243e00c4fa07ef69939eaa5f1a9f0741a127781ccd3c63',
  'demo-bars.js': '8e4f6e0183f77fa820e3955b35d432f07136a794ec6a02ac54fb11126ced31e5',
  'demo-house.js': '5245c6f492b333744187714c3e047460b0077206a3fa9cb4d53a8a9a4e52edab',
  'en.js': '01e12de423be5f97019f09b282813cc02b8d92df5dac9d51a4ca3650e859bb04',
  'floors.js': 'ffe7609e33609a8ba107611b69b9005ecd1bc0d19ac28761c21b7b081ea3708c',
  'floor-turn.js': 'f71d96fe2869917ed4872626f53fbab7992e1b19936bd52a8adcbee498e497a3',
  'forces.js': '6ae2853568fa152a5be717996fbcf37a84ff763097f6d8deadae5a6a31121e30',
  'gate.js': 'd12debbaf03212bc5f920562a4ad133af57491d0ef76cb919106266e9bb594a6',
  'icons/app-192.png': 'f1cd3723919016246696b93d88ee641272fba9423c5b6d586f2fee3635830b4f',
  'icons/app-32.png': '9e4b3a29ea349a1c2dfdf3bd5d6ceda8dc22b870dac839f06cfdc4cc5bc29cfe',
  'icons/app-512.png': '42eef3a86cbebfa4e9d6918215a58a653932b2195264ad8647efbe7aa02ea776',
  'icons/app-maskable-512.png': '59c3054a8fb0aa63d1e11cd771a4e2bd324afedc71512d702c528a159df9ea51',
  'icons/app-touch-180.png': '0b068d8cbe875e0e2bd34f97b45514d0c9841034c5f911913e0d14b498b7084e',
  'in-app.js': '4a2cb4d1742608bbfb353058e6767e917ae4df406e453a87934d92a8882422a0',
  'index.html': 'dadf7753e4c29a4f852067e1d4f6b674a662c5f21f521762886c8f5f73fb5f53',
  'intro.js': '6448d0e933924e97e6f706aea36f50d9fd00b88eae0a08de984940e701efbdf7',
  'lang.js': '62e7eedde8408220f9cd1324ac868f54fe8290e9f9e820651e220b3feda34bb2',
  'layers.js': '5ed4fa1452ca465b2d9df2a5b6dc20b5f15742ee8d7aa2d91e2fbfc99a1e0697',
  'manage.js': 'f185fdab8b1dd72295234019bcb9a44c963499863f2d62f6d9df1dd7eef25e37',
  'manifest.webmanifest': '401c64992627d96ceb81b3b4d23889711cced00de2b11429802bbc139959dc3f',
  'nav.js': 'af915e940c5c245e2cfc5813fad1044c91983b907afb187ddc4c4b504845d9e4',
  'nha-mau.bin': '42559cac1f2a910b645dfd9ace76f7efee3c4576592c356dbab1a6c6a7de7a0d',
  'offline.js': '2b9d954193573328c60db5fb78f081c10832a14f8336f3943693476d66cabe42',
  'package.js': '0e4d0a32d60cceb513a57a5f982c40000cf24ca047f55590410064bc694a1cf4',
  'paper.css': 'b64e1d73fb463a1e4299268edcb47e2eefb6411b228558324dd9df3c2fd7b0c4',
  'paper3d.js': '930502740c6fcb2a35f65a966c81abea1e3ded31728c912adf93e5df3ce0da0e',
  'paper-view.css': 'dbcd81bebf97e448a5dd879f92a4a76221e2356c0f914c3a3bbdb441dddf535a',
  'part-forces.js': '685b009a5e2a2e46cd387b858bd120ed095ff370d7a3a2faa6a18166ebee3e74',
  'parts.js': '87dbf90ad0c72bd0a8f7dec19aa820d5dbe9c989024bd8fe5e308bdfbb2980a2',
  'phong/cascadia-mono-latin.woff2': '63c934c2c9c87115caf5ab65bae2fa5f63d18a76b0010a8dac6efda993847c13',
  'phong/cascadia-mono-vietnamese.woff2': '78f33360d63b1725bcc7d398e268d1660dafec0bb55610cea7b70531cff78d18',
  'phong/LICENSE': '82c05d6c53dfa0c9025985c19e371810020b74ed2c61d51d370f2a8ab2506d52',
  'plan2d.js': '673e8086abfe877298e3b11719e82bc0926c3d5e750c0f3ff8094b79de224f47',
  'policy.js': 'ea4cff9064e354fd38f8ac313d931b3ae2cd1b029c7d5b4209e2dfd51274af54',
  'report-rules.js': '67040c51c9cccea25a9a51cceb59f28f44b68a667b8ce2dfbdf5b8bb5f3079ce',
  'reports.css': '3c941ffb4bfaa0c4e16e23e34100b3cefdd766e2f7c03bd7493b6c48eeabb326',
  'reports.js': '11c7b384dbc552d8413a5b54540dd559270d8f411f6f9041f03ec19b37b891fd',
  'sample-line.js': 'ad146244bdd3c868a0bbc1e04fb63f1739f96cd1ccb1c2975cd0ae07df7a078e',
  'share.js': '9ba69a427b3dbb041f5ce6a21f2f5c5a8c779bfd89c4f56b83f044c410cefabb',
  'site.css': '977b1afb322b08dff8da4fa09f0828b022e09adae6425701b0928c3531c82d64',
  'site.js': '92cc964838d34ba5367a5e898a980fda3221a8561eb483647e61b250663aa425',
  'site-info.js': '5b9692a203aa929ef0f4ea7acc3354351bdab5e18e5e31000fedb4aea240a25b',
  'slab-steel.js': '7e00f7fab3d58ee33ef8e2e48014d5cfba94d6ecfe5aedf5f1748ff7833076c5',
  'steps.js': 'df4f54b8144a4a0a8470a1e0ad46caa7df2977757cd5b9e534ac8b6d3b381eaa',
  'story-beam.js': '0be14b96c0fdcb4cd00c6f1849bddb183bd455a525ebbc0074f0dc1d94586fc6',
  'style.css': '800b3a638adf6990b7f4669221f40ea47567ee41242b92ab44f8c47301232301',
  'tale.js': 'dda8c2018d5422206fac1850ad2882d44916501cf4ec0ce277cd28379c8c9299',
  'terms.js': 'ad182e09e9245061940241cf0385bd1db25cdc25dc331a140ab289724da2db22',
  'theme.js': 'ce40ad4f7d3235a6bbbe59afa4e7e44f741e59f7877c736d12fb325a27038dfd',
  'theme-early.js': 'a4f4fb4bdffccdfc5d03896d3f08f12795d0217812dfe10a6ea94f961d8edf12',
  'vendor/three/LICENSE': '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
  'vendor/three/OrbitControls.js': 'e7fca2fe9e7670a828af9b28084669a5909445b7f36f1f26cee9bf8f2961c32c',
  'vendor/three/three.core.js': '613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578',
  'vendor/three/three.module.js': '104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341',
  'vert-steel.js': '67d90476d81ae8774e1129ae524f0dd5e1ba884422b266e8bdeb0f56fbbafeaa',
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
