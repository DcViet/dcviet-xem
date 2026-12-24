// The opening page (spec docs/specs/web-style.md, WST): the made-up house as a drawing on squared paper, and a way into it that follows the scrolling: the house, its stories apart, one story,
// one beam, its bars. Drawing only; nothing of a real project is ever shown here. The colours are the ones of paper.css. Scene: metres, Y up; the data: mm, Z up.
import * as THREE from 'three';
import { buildCage, setText } from './cage3d.js';
import { demoHouse } from './demo-house.js';
import { onPaper } from './theme.js';

const M = 0.001, V = (x, y, z) => new THREE.Vector3(x, y, z), at = (x, y, z) => V(x * M, z * M, -y * M), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const chance = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const isTie = (s) => s.Role === 'ClosedTie' || s.Role === 'CrossTie';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const CUT = 0.3; // the part of the beam that keeps its concrete at the end
const STEPS = [0, 0.17, 0.44, 0.755, 0.93], STOPS = [0, 0.3, 0.58, 0.835, 1]; // where a scene begins, and where its button goes, along the scrolling (0…1)

/** go: [{ text, run }], the main way in first. open() answers false where the browser cannot draw it. */
export function createIntro(host) {
  let live = null, go = [];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  function open(actions) {
    go = actions || go; if (live) close(); host.hidden = false; document.body.classList.add('fronted'); onPaper(true);
    try { live = build(); } catch (e) { console.warn('intro:', e.message); close(); return false; }
    host.focus({ preventScroll: true }); return true;
  }
  function close() { live?.stop(); live = null; host.hidden = true; host.innerHTML = ''; document.body.classList.remove('fronted'); onPaper(document.body.classList.contains('gated')); }

  function build() {
    const house = demoHouse(), { stories, pick } = house, low = stories[0], small = innerWidth < 800;
    const sum = (k, list = stories) => list.reduce((n, s) => n + s[k].length, 0), counts = (list) => `${sum('beams', list)} dầm · ${sum('walls', list)} vách · ${sum('slabs', list)} ô sàn`;
    const steel = 'Cốt thép minh họa\n' + pick.line.Sets.map(setText).join('\n');
    const scenes = [
      ['Tòa nhà', 'Hồ sơ kết cấu,\nnhìn từ bên trong.', `Nhà minh họa\n${counts(stories)}\nkhông phải dự án thật`], ['Tách tầng', 'Mỗi tầng\nmột lớp dữ liệu.', 'Tách tầng\ntên tầng, cao độ, số cấu kiện'],
      ['Mặt bằng ' + low.name.toLowerCase(), `Xuống ${low.name.toLowerCase()}.`, `${low.name}\n${counts([low])}`], ['Vào dầm', `Vào trong\ndầm ${pick.name}.`, steel], ['Bố trí thép', '', steel]];
    host.innerHTML = `<div class="stage" aria-hidden="true"><canvas></canvas><i class="cx"></i><i class="cy"></i><i class="cb"></i></div><div class="sheet-frame"></div><div class="cr" aria-hidden="true"><b></b><span></span></div>
      <header><strong>dcviet</strong><span>Hồ sơ kết cấu · chỉ xem</span></header><p class="note"></p><h1></h1><p class="cue">cuộn để đi tiếp</p>
      <div class="acts">${go.map((g, i) => `<button type="button" data-go="${i}">${esc(g.text)}</button>`).join('')}</div>
      <nav class="strip" aria-label="Các cảnh">${scenes.map((s, i) => `<button type="button" data-step="${i}" aria-label="${esc(s[0])}"><i>0${i + 1}</i><em>${esc(s[0])}</em></button>`).join('')}<button type="button" class="in" data-go="0">${esc(go[0]?.text)}</button></nav><div class="way"></div>`;
    const q = (s) => host.querySelector(s), stage = q('.stage'), canvas = q('canvas');
    const css = getComputedStyle(host), ink = (name) => new THREE.Color(css.getPropertyValue('--' + name).trim());
    const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 600); scene.background = ink('paper'); scene.fog = new THREE.FogExp2(ink('paper'), 0.0075);
    const PX = { value: 1 }, SIZE = { value: new THREE.Vector2(1, 1) }; // device pixels in a CSS pixel; the picture in CSS pixels
    const sun = new THREE.DirectionalLight(0xffffff, 3.2), fill = new THREE.DirectionalLight(0xd4dbe6, 0.75), SUN = V(-44, 46, 24);
    sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 220 });
    fill.position.set(46, 14, 30); scene.add(new THREE.HemisphereLight(0xffffff, 0x8b8f98, 0.75), sun, sun.target, fill);

    // ---- the material: white in the sun, blue in the shade, an ink line round every face; a piece grows along its length and goes the same way
    const grow = { uGrow: { value: 0 }, uSeam: { value: 0.95 } }, INK = { cLit: { value: ink('face') }, cShade: { value: ink('shade') }, cBlue: { value: ink('blue') }, cPen: { value: ink('pen') } };
    function paperStone(own = grow) {
      const m = new THREE.MeshStandardMaterial({ color: 0xdcdddf, roughness: 0.86, metalness: 0 });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, own, INK, { uPx: PX });
        s.vertexShader = 'attribute float aSeed;varying vec3 vS,vH,vNo;varying float vSeed;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
          vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vS=position*sc;vH=sc*.5;
          #else
          vS=position;vH=vec3(0.);
          #endif
          vSeed=aSeed;vNo=normal;`);
        const w = small ? '.35' : '.62';
        s.fragmentShader = 'varying vec3 vS,vH,vNo;varying float vSeed;uniform float uGrow,uSeam,uPx;uniform vec3 cLit,cShade,cBlue,cPen;\n' + s.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
          float along=vH.x>0.?(vS.x+vH.x)/(2.*vH.x):.5,front=uGrow*1.3-(along*.55+vSeed*.7);if(front<0.)discard;float fresh=(1.-smoothstep(.0,.05,front))*step(uGrow,.995);
          float seam=0.;if(vH.x>0.){vec3 d=vH-abs(vS),a=abs(vNo);float e=a.x>.5?min(d.y,d.z):a.y>.5?min(d.x,d.z):min(d.x,d.y),fw=fwidth(e)*uPx;seam=1.-smoothstep(fw*${w},fw*${w}+fwidth(e)*1.2,e);}`)
          .replace('#include <opaque_fragment>', `vec3 fc=mix(cShade,cLit,smoothstep(.13,.62,dot(outgoingLight,vec3(.3333))));
          if(opacity<.999){float ht=abs(fract((gl_FragCoord.x-gl_FragCoord.y)/uPx/6.5)-.5)*6.5;fc=cBlue;diffuseColor.a=mix(.07,.5,1.-smoothstep(.35,.95,ht))*smoothstep(1.,.5,opacity);} // cut concrete is hatched
          fc=mix(mix(fc,cBlue,fresh),cPen,seam*uSeam);diffuseColor.a=mix(diffuseColor.a,1.,seam*uSeam*step(opacity,.999));outgoingLight=fc;
          #include <opaque_fragment>`);
      };
      return m;
    }
    /** Lines as strips of a fixed width on the screen (w: half of it, CSS px): one draw for all of them, sharp at any distance. pos: six numbers a line; more: four numbers of its own for each line. */
    function strokes(pos, more, w, color, o = {}) {
      const n = pos.length / 6, g = new THREE.InstancedBufferGeometry(), ends = new THREE.InstancedInterleavedBuffer(new Float32Array(pos), 6, 1);
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
      g.setAttribute('aA', new THREE.InterleavedBufferAttribute(ends, 3, 0)); g.setAttribute('aB', new THREE.InterleavedBufferAttribute(ends, 3, 3)); g.setAttribute('aE', new THREE.InstancedBufferAttribute(new Float32Array(more || n * 4), 4));
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 9 }, o: { value: 1 }, haze: { value: 0 }, w: { value: w }, ink: { value: color }, size: SIZE, ...o.uniforms },
        vertexShader: `attribute vec3 aA,aB;attribute vec4 aE;uniform float w;uniform vec2 size;varying float vT,vD;${o.head || ''}void main(){vec3 a=aA,b=aB;${o.move || ''}vec4 p=modelViewMatrix*vec4(a,1.),q=modelViewMatrix*vec4(b,1.);
          const float N=-.12;if(p.z>N&&q.z<N)p=mix(q,p,(N-q.z)/(p.z-q.z));else if(q.z>N&&p.z<N)q=mix(p,q,(N-p.z)/(q.z-p.z));vD=-mix(p.z,q.z,position.x);vT=${o.when || '0.'};p.xyz*=.9985;q.xyz*=.9985;
          vec4 c=projectionMatrix*p,e=projectionMatrix*q;vec2 k=(e.xy/e.w-c.xy/c.w)*size;k=length(k)>1e-6?normalize(k):vec2(1.,0.);vec4 r=position.x<.5?c:e;r.xy+=(vec2(-k.y,k.x)*position.y+k*(position.x*2.-1.))*w/size*r.w;gl_Position=r;}`,
        fragmentShader: 'uniform float t,o,haze;uniform vec3 ink;varying float vT,vD;void main(){if(vT>t)discard;gl_FragColor=vec4(ink,o*exp(-haze*haze*vD*vD));}' });
      const l = new THREE.Mesh(g, m); l.frustumCulled = false; return l;
    }

    // ---- the pieces: beams and walls are boxes, slabs are plates
    const all = stories.flatMap((s) => s.slabs.flatMap((p) => p.Corners)), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs) * M, x1 = Math.max(...xs) * M, z0 = -Math.max(...ys) * M, z1 = -Math.min(...ys) * M;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, pieces = [], plates = []; let picked = null;
    const put = (pos, turn, size, k, info) => pieces.push({ pos, turn, size, k, info, r: [chance(pieces.length + 1), chance(pieces.length + 91)] });
    stories.forEach((s, k) => {
      for (const b of s.beams) {
        const a = at(b.StartX, b.StartY, s.z), d = at(b.EndX, b.EndY, s.z).sub(a), l = d.length(), h = b.Height * M, pos = a.addScaledVector(d, 0.5), turn = new THREE.Quaternion().setFromUnitVectors(RIGHT, d.divideScalar(l)); pos.y -= h / 2;
        if (b.Code === pick.code) picked = { i: pieces.length, pos, turn }; put(pos, turn, V(l, h, b.Width * M), k, ['Dầm ' + b.Code, `tiết diện ${b.Width}×${b.Height} mm`]);
      }
      for (const w of s.walls) {
        const a = at(w.StartX, w.StartY, 0), e = at(w.EndX, w.EndY, 0);
        put(V((a.x + e.x) / 2, ((w.TopZ + w.BottomZ) / 2) * M, (a.z + e.z) / 2), new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(a.z - e.z, e.x - a.x)), V(a.distanceTo(e), (w.TopZ - w.BottomZ) * M, w.Thickness * M), k, ['Vách ' + w.Label, `dày ${w.Thickness} mm · ${w.Material}`]);
      }
    });
    const box = new THREE.BoxGeometry(1, 1, 1).setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(pieces.map((p) => p.r[0])), 1)), boxes = new THREE.InstancedMesh(box, paperStone(), pieces.length);
    boxes.castShadow = boxes.receiveShadow = true; boxes.frustumCulled = false; boxes.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1e6); scene.add(boxes);
    // All slabs are one mesh; the story of each plate tells the graphics card how far it is lifted. The lowest story waits far below until the way goes down to it, and then the others go up out of the picture.
    const RISE = { uOpen: { value: 0 }, uFloor: { value: 0 }, uLow: { value: 0 }, uHigh: { value: 0 } }, lift = 'uniform float uOpen,uFloor,uLow,uHigh;float up(float k){return k<.5?uFloor*3.4-uLow:((k-1.6)*6.2+1.5+step(3.5,k)*12.)*uOpen+uHigh;}\n';
    const risen = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, RISE); s.vertexShader = 'attribute float aK;' + lift + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y+=up(aK);'); }; return m; };
    const apart = (k) => (k - 1.6) * 6.2 + (k > 3 ? 12 : 0), plateRise = (k) => (k ? (apart(k) + 1.5) * RISE.uOpen.value + RISE.uHigh.value : RISE.uFloor.value * 3.4), pieceRise = (k) => (k ? apart(k) * RISE.uOpen.value + RISE.uHigh.value : -RISE.uLow.value); // the roof goes out of the picture
    const sp = [], sn = [], sk = [], seeds = [], ep = [], ek = [], flat = new THREE.Matrix4();
    stories.forEach((s, k) => { for (const p of s.slabs) {
      const h = p.ThicknessMm * M, y = p.ElevationMm * M, geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.Corners.map(([a, b]) => new THREE.Vector2(a * M, b * M))), { depth: h, bevelEnabled: false }), seed = chance(plates.length + 7);
      geo.applyMatrix4(flat.makeRotationX(-Math.PI / 2).setPosition(0, y - h, 0)); plates.push({ k, y, h, pt: p.Corners.map(([a, b]) => [a * M, -b * M]), info: ['Sàn ' + p.Name, `dày ${p.ThicknessMm} mm · ${p.Material}`] });
      const e = new THREE.EdgesGeometry(geo, 25).attributes.position.array; for (const v of geo.attributes.position.array) sp.push(v); for (const v of geo.attributes.normal.array) sn.push(v); for (let i = 0; i < geo.attributes.position.count; i++) { sk.push(k); seeds.push(seed); }
      for (const v of e) ep.push(v); for (let i = 0; i < e.length / 6; i++) ek.push(k, 0, 0, 0);
    } });
    const F = (a, n) => new THREE.Float32BufferAttribute(a, n), slabMat = risen(paperStone()); slabMat.side = THREE.DoubleSide;
    const slab = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', F(sp, 3)).setAttribute('normal', F(sn, 3)).setAttribute('aK', F(sk, 1)).setAttribute('aSeed', F(seeds, 1)), slabMat);
    slab.castShadow = slab.receiveShadow = true; slab.frustumCulled = false; slab.customDepthMaterial = risen(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    const rims = strokes(ep, ek, 1, ink('pen'), { uniforms: RISE, head: lift, move: 'a.y+=up(aE.x);b.y+=up(aE.x);' }); scene.add(slab, rims);
    // ---- the frame that is drawn first: every edge of every piece, with the moment at which it appears
    const wp = [], wt = [], v = V(0, 0, 0), edge = (p, a, b, t, u) => { for (const c of [a, b]) { v.set((c[0] * p.size.x) / 2, (c[1] * p.size.y) / 2, (c[2] * p.size.z) / 2).applyQuaternion(p.turn).add(p.pos); wp.push(v.x, v.y, v.z); } wt.push(t, u, 0, 0); };
    for (const p of pieces) { const t = 0.15 + p.r[1] * 0.6 + (p.k ? 0 : 6); SQUARE.forEach((a, j) => { const b = SQUARE[(j + 1) % 4]; edge(p, [-1, ...a], [1, ...a], t, t + 0.22); edge(p, [-1, ...a], [-1, ...b], t, t + 0.05); edge(p, [1, ...a], [1, ...b], t + 0.2, t + 0.25); }); }
    const wire = strokes(wp, wt, small ? 1 : 1.25, ink('pen'), { when: 'mix(aE.x,aE.y,position.x)' }); scene.add(wire);

    // ---- the one beam with its bars, by the same code as the close view of the page itself
    const cage = buildCage(pick.line), C = pick.line.Concrete, side = (k, f) => Math[f](...C.map((c) => c[k])), X0 = side('X0', 'min'), X1 = side('X1', 'max'), cx = (X0 + X1) / 2, cy = (side('Y0', 'min') + side('Y1', 'max')) / 2, cz = (side('Z0', 'min') + side('Z1', 'max')) / 2;
    const LB = (X1 - X0) * M, WB = (side('Y1', 'max') - side('Y0', 'min')) * M, HB = (side('Z1', 'max') - side('Z0', 'min')) * M;
    cage.group.position.copy(picked.pos); cage.group.quaternion.copy(picked.turn); cage.group.visible = false; cage.concrete.visible = cage.edges.visible = false; scene.add(cage.group);
    const solid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array([pieces[picked.i].r[0]]), 1)), paperStone({ uGrow: { value: 1.1 }, uSeam: { value: 0.9 } }), 1);
    solid.frustumCulled = false; solid.renderOrder = 2; solid.material.side = THREE.DoubleSide; solid.material.transparent = true; cage.group.add(solid);
    const outline = cage.edges.children.map((e) => { const p = e.position, l = strokes(Array.from(e.geometry.attributes.position.array, (n, i) => n + [p.x, p.y, p.z][i % 3]), null, small ? 1.2 : 1.6, ink('pen')); l.renderOrder = 3; cage.group.add(l); return l; });
    const BAR = { Top: ink('blue'), Bottom: ink('orange') }, TIE = ink('tie');
    for (const b of cage.bars) { const color = BAR[b.userData.role] || TIE; b.material.dispose(); b.material = new THREE.MeshLambertMaterial({ color, emissive: color, fog: false, transparent: true }); b.renderOrder = 1; }

    // ---- the notes, as dcviet writes them on a section: a rake with a leg on every bar (slashes on stirrups), a square way out of the beam, a bubble with the mark and "nØd" beside it
    const K = small ? 2 : 1, BR = 0.112 * K, FONT = 0.14 * K, STUB = 0.13 * K, GAP = 0.05 * K, ROD = 0.0085 * K, zF = WB / 2 + 0.22, tags = [], rodsAt = [], beads = [];
    {
      const lx = (n) => (n - cx) * M, ly = (n) => (n - cz) * M, lz = (n) => (n - cy) * M, right = lx(Math.max(X1, ...pick.line.Sets.filter((s) => !isTie(s)).map((s) => Math.max(...s.Path.filter((_, i) => i % 3 === 0)))));
      const items = pick.line.Sets.map((s) => {
        const tie = isTie(s), text = s.Shifts.length + 'Ø' + s.Diameter + (tie ? 'a' + Math.round(s.Spacing) : ''), px = tie ? [s.Path[0] + Math.min(...s.Shifts), s.Path[0] + Math.max(...s.Shifts)] : s.Path.filter((_, i) => i % 3 === 0), level = tie ? 0 : s.Role === 'Bottom' ? Math.min(...s.Path.filter((_, i) => i % 3 === 2)) : Math.max(...s.Path.filter((_, i) => i % 3 === 2));
        return { s, tie, text, level, a: lx(Math.min(...px)), b: lx(Math.max(...px)), row: tie ? 2 : s.Role === 'Bottom' ? -1 : 1, w: STUB + 2 * BR + GAP + text.length * 0.6 * FONT };
      });
      // Places along the beam: no note over another one, none across the riser of a higher row, everything inside the length of the bars.
      const place = (list) => {
        let best = null;
        const next = (i, cost, set) => {
          if (best && cost >= best.cost) return; if (i === list.length) { best = { cost, set: [...set] }; return; }
          const n = list[i];
          for (let k = 1; k < 14; k++) {
            const u = k / 14, x = n.a + (n.b - n.a) * u; if (x + n.w > right + 0.02) continue;
            const free = set.every((y, j) => y === null || (list[j].row === n.row ? x > y + list[j].w + 0.08 * K || y > x + n.w + 0.08 * K : (y < x - 0.06 * K || y > x + n.w + 0.03 * K) && Math.abs(x - y) > 0.32));
            if (free) { set.push(x); next(i + 1, cost + Math.abs(u - 0.42) + (Math.abs(x + LB / 2 - LB * CUT) < 0.3 ? 0.3 : 0), set); set.pop(); }
          }
          set.push(null); next(i + 1, cost + 9, set); set.pop();
        };
        next(0, 0, []); return best.set;
      };
      const line = (a, b, from, to) => rodsAt.push({ a, b, from, to, tag: tags.length }), slash = 0.024 * Math.sqrt(K);
      for (const list of [items.filter((n) => n.row > 0).sort((p, n) => n.row - p.row || p.a - n.a), items.filter((n) => n.row < 0).sort((p, n) => p.a - n.a)]) place(list).forEach((x, i) => {
        if (x === null) return; const { s, tie, text, row, level } = list[i], dir = row > 0 ? 1 : -1, rowY = dir * (HB / 2 + (row === 2 ? 0.8 : row === 1 ? 0.42 : 0.44) * K); let y;
        if (tie) {
          const z = lz(Math.max(...s.Path.filter((_, k) => k % 3 === 1))), each = s.Shifts.map((d) => lx(s.Path[0] + d)), n = Math.max(1, Math.min(each.length - 2, each.reduce((m, e, j) => (Math.abs(e - x) < Math.abs(each[m] - x) ? j : m), 0))), near = each.slice(n - 1, n + 2);
          x = each[n]; y = 0.06; line(V(near[0], y, z + 0.008), V(near.at(-1), y, z + 0.008), 0, 0.25); for (const e of near) line(V(e - slash, y - slash, z + 0.01), V(e + slash, y + slash, z + 0.01), 0, 0.15); line(V(x, y, z + 0.008), V(x, y, zF), 0.2, 0.4);
        } else {
          const by = ly(level), each = s.Shifts.map((d) => lz(s.Path[1] + d)), outer = s.Layer <= 1, to = outer ? dir : -dir, r = (s.Diameter / 2) * M; y = outer ? dir * (HB / 2 + 0.12) : by - dir * 0.05;
          for (const z of each) { line(V(x, by + to * r, z), V(x, y, z), 0, 0.2); beads.push({ at: V(x, by + to * r, z), tag: tags.length }); } line(V(x, y, Math.min(...each)), V(x, y, zF), 0.15, 0.4);
        }
        line(V(x, y, zF), V(x, rowY, zF), 0.38, 0.72); line(V(x, rowY, zF), V(x + STUB, rowY, zF), 0.7, 0.82);
        const color = BAR[s.Role] || TIE, centre = V(x + STUB + BR, rowY, zF), disc = new THREE.Group(), face = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, 0.035 * K, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: ink('face'), fog: false })), rim = new THREE.Mesh(new THREE.TorusGeometry(BR, 0.0115 * K, 12, 64), new THREE.MeshBasicMaterial({ color, fog: false }));
        rim.position.z = 0.0175 * K; disc.add(face, rim); disc.position.copy(centre); cage.group.add(disc);
        const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = `<i>${esc(s.Mark)}</i><b style="left:${((BR + GAP) / FONT) * 40}px;color:var(--${s.Role === 'Bottom' ? 'rust' : s.Role === 'Top' ? 'blue' : 'tie'})">${esc(text)}</b>`; stage.append(el);
        tags.push({ el, disc, at: centre.clone().add(V(0, 0, 0.02 * K)), late: (x + LB / 2) / LB, q: 0 });
      });
    }
    const pen = new THREE.MeshBasicMaterial({ color: ink('pen'), fog: false }), rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), pen, rodsAt.length), dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), pen, Math.max(1, beads.length)); rods.frustumCulled = dots.frustumCulled = false; cage.group.add(rods, dots);
    const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), mC = new THREE.Matrix4(), vA = V(0, 0, 0), vB = V(0, 0, 0), vC = V(0, 0, 0), none = new THREE.Quaternion(), turn = new THREE.Quaternion(); let notesAt = -1;
    /** The words lie in the drawing: the view of the picture under them, handed to the browser as a matrix. */
    const onScreen = (matrix) => mA.set(view.w / 2, 0, 0, view.w / 2, 0, -view.h / 2, 0, view.h / 2, 0, 0, 0, 0, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(matrix), css3d = (m) => 'matrix3d(' + m.elements.map((n, i) => (i === 10 ? 1 : +(n / m.elements[15]).toFixed(9))).join() + ')';
    function drawNotes(p) {
      const now = Math.max(0, p - 0.86); rods.visible = dots.visible = now > 0; for (const g of tags) g.q = Math.min(1, Math.max(0, (now - 0.03 * g.late) / 0.085));
      if (now !== notesAt) {
        notesAt = now;
        rodsAt.forEach((s, i) => { const u = Math.min(1, Math.max(0, (tags[s.tag].q - s.from) / (s.to - s.from))), l = vA.copy(s.b).sub(s.a).length(); vB.copy(s.a).addScaledVector(vA, u / 2); rods.setMatrixAt(i, mA.compose(vB, turn.setFromUnitVectors(UP, vA.divideScalar(l)), vC.set(u ? ROD : 0, u ? l * u + ROD : 0, u ? ROD : 0))); }); rods.instanceMatrix.needsUpdate = true;
        beads.forEach((b, i) => dots.setMatrixAt(i, mA.compose(b.at, none, vC.setScalar(ease(0, 0.12, tags[b.tag].q) * 0.013 * Math.sqrt(K))))); dots.instanceMatrix.needsUpdate = true;
      }
      onScreen(cage.group.matrixWorld);
      for (const g of tags) { const u = ease(0.8, 0.95, g.q); g.disc.visible = u > 0; g.disc.scale.setScalar(Math.max(0.001, u)); g.el.style.opacity = ease(0.88, 1, g.q); if (u > 0) g.el.style.transform = css3d(mB.copy(mA).multiply(mC.makeTranslation(g.at)).scale(vC.set(FONT / 40, -FONT / 40, 1))); }
    }

    // ---- the overall sizes, on the ground beside the edge of the slabs
    const floorOf = (k) => Math.min(...pieces.filter((p) => (k ? p.k > 0 : !p.k)).map((p) => p.pos.y - p.size.y / 2)), sizes = [[1, floorOf(1), 0], [0, floorOf(0), 1]].map(([k, y, left]) => {
      const off = small ? 4.4 : 3.4, pos = [], words = [], h = (small ? 2.6 : 1.9) / 40, xe = left ? x0 - off : x1 + off;
      for (const [a, b, out, along, up] of [[V(x0, y, z1 + off), V(x1, y, z1 + off), V(0, 0, 1), V(1, 0, 0), V(0, 0, -1)], [V(xe, y, z0), V(xe, y, z1), V(left ? -1 : 1, 0, 0), V(0, 0, left ? 1 : -1), V(left ? 1 : -1, 0, 0)]]) {
        const d = b.clone().sub(a), l = d.length(); d.divideScalar(l); const seg = (p, n) => pos.push(...p.toArray(), ...n.toArray()); seg(a.clone().addScaledVector(d, -0.9), b.clone().addScaledVector(d, 0.9));
        for (const c of [a, b]) { const t = d.clone().add(out).multiplyScalar(0.55); seg(c.clone().sub(t), c.clone().add(t)); seg(c.clone().addScaledVector(out, 0.6 - off), c.clone().addScaledVector(out, 0.9)); }
        const el = document.createElement('div'); el.className = 'tag size'; el.innerHTML = `<b>${String(Math.round(l * 1000)).replace(/\B(?=(\d{3})+$)/g, ' ')}</b>`; stage.append(el);
        words.push({ el, m: new THREE.Matrix4().makeBasis(along.clone().multiplyScalar(h), up.clone().multiplyScalar(-h), V(0, h, 0)).setPosition(a.clone().add(b).multiplyScalar(0.5).addScaledVector(up, h * 26)) });
      }
      const l = strokes(pos, null, 1.1, ink('pen')); scene.add(l); return { k, l, words };
    });
    function drawSizes(p, t) { for (const d of sizes) { const o = d.k ? ease(4.2, 5, t) * (1 - ease(0.1, 0.15, p)) : ease(0.53, 0.58, p) * (1 - ease(0.62, 0.655, p)); d.l.visible = o > 0; d.l.material.uniforms.o.value = o; for (const w of d.words) { w.el.style.opacity = o; if (o > 0) w.el.style.transform = css3d(mB.copy(onScreen(w.m))); } } }
    const labels = stories.map((s) => { const el = document.createElement('div'); el.className = 'lab'; el.innerHTML = `<b>${esc(s.name)}</b> +${(s.z * M).toFixed(3)}<small>${esc(counts([s]))}</small>`; stage.append(el); return el; });

    // ---- the picture is drawn aside; where faces meet it is darkened a little, and the squares of the paper show where nothing stands in front of it
    const target = (samples) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer: !!samples, ...(samples && { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }) }), fine = target(4), plain = target(4), dusk = [target(0), target(0)];
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flatScene = new THREE.Scene().add(sheet), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const pass = (code, uniforms) => new THREE.ShaderMaterial({ depthTest: false, uniforms, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform highp sampler2D z;float Z(vec2 u){return 60./(600.-textureLod(z,u,0.).r*599.9);}' + code });
    const shade = pass(`uniform vec2 tn,px;vec3 P(vec2 u){float s=Z(u);return vec3((u*2.-1.)*tn*s,-s);}
      void main(){vec3 p=P(v);if(-p.z>400.){gl_FragColor=vec4(1.);return;}vec2 X=vec2(px.x,0.),Y=vec2(0.,px.y);vec3 r=P(v+X)-p,l=p-P(v-X),u=P(v+Y)-p,b=p-P(v-Y),N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
      float R=min(2.6,-p.z*.034),s=0.,g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));vec2 k=R/(-p.z)/tn*.5;
      for(int i=0;i<14;i++){float a=(float(i)+g)/14.,h=(float(i)+g)*2.39996+g*6.2832;vec3 w=P(v+vec2(cos(h),sin(h))*k*sqrt(a))-p;float d=length(w);s+=max(0.,dot(N,w)/max(d,1e-4)-.07)*max(0.,1.-d*d/(R*R*1.6));}
      gl_FragColor=vec4(vec3(clamp(1.-s*.3,0.,1.)),1.);}`, { z: { value: null }, tn: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } });
    const soft = pass('uniform sampler2D a;uniform vec2 px;void main(){float c=Z(v),s=0.,k=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 u=v+(vec2(float(i),float(j))-1.5)*px;float w=max(1e-3,1.-abs(Z(u)-c)/(c*.012));s+=texture2D(a,u).r*w;k+=w;}gl_FragColor=vec4(vec3(s/k),1.);}', { z: { value: null }, a: { value: null }, px: { value: new THREE.Vector2() } });
    const last = pass(`uniform sampler2D a,b;uniform float uPx;void main(){vec3 x=texture2D(a,v).rgb*mix(vec3(.66,.73,.88),vec3(1.),texture2D(b,v).r);x=mix(x*12.92,1.055*pow(max(x,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,x));
      if(texture2D(z,v).r>=1.){vec2 g=floor(gl_FragCoord.xy/uPx),f=step(mod(g,18.),vec2(.5)),c=step(mod(g,90.),vec2(.5));x*=mix(vec3(1.),vec3(.76,.85,.96),max(max(f.x,f.y)*.2,max(c.x,c.y)*.42));}gl_FragColor=vec4(x,1.);}`, { z: { value: null }, a: { value: null }, b: { value: null }, uPx: PX });
    const run = (m, to) => { sheet.material = m; R.setRenderTarget(to); R.render(flatScene, flatCam); };
    const view = { w: 0, h: 0 }, own = Math.max(1, devicePixelRatio); let HI = 2, main = fine;
    function size() {
      const w = innerWidth, h = innerHeight; if (w === view.w && h === view.h) return; view.w = w; view.h = h; HI = Math.max(Math.min(own, 2), Math.min(3, Math.max(2, own), Math.sqrt(9e6 / (w * h)))); const lo = Math.min(own, HI);
      R.setPixelRatio(HI); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); SIZE.value.set(w, h); fine.setSize((w * HI) | 0, (h * HI) | 0); plain.setSize((w * lo) | 0, (h * lo) | 0); for (const t of dusk) t.setSize((w * HI) / 2 | 0, (h * HI) / 2 | 0); route();
    }
    function draw() {
      PX.value = main === fine ? HI : Math.min(own, HI); R.setRenderTarget(main); R.render(scene, cam); const y = Math.tan((cam.fov * Math.PI) / 360);
      for (const m of [shade, soft]) { m.uniforms.z.value = main.depthTexture; m.uniforms.px.value.set(1 / dusk[0].width, 1 / dusk[0].height); } shade.uniforms.tn.value.set(y * cam.aspect, y); run(shade, dusk[0]); soft.uniforms.a.value = dusk[0].texture; run(soft, dusk[1]);
      PX.value = HI; last.uniforms.a.value = main.texture; last.uniforms.b.value = dusk[1].texture; last.uniforms.z.value = main.depthTexture; run(last, null);
    }

    // ---- the way of the camera: [place along the scrolling, where it stands, what it looks at]; on a narrow screen it stands further off
    const top = V(mx, stories[1].z * M + 0.2, mz), foot = V(mx, low.z * M - 0.9, mz), bm = picked.pos, eye = V(0, 0, 0), look = V(0, 0, 0); let stops = [];
    function route() {
      const wide = view.w / view.h, far = small ? 2.85 : Math.max(1, 1.6 / wide), near = small ? 3.1 : Math.max(1, 1.5 / wide), gap = top.y - foot.y, off = (o, d, f) => o.clone().addScaledVector(d, f), t0 = top.clone().add(V(small ? 0 : -5, -3.4, 0));
      stops = [[0, off(top, V(47, 30, 67), far), t0], [0.13, off(top, V(40, 28, 68), far), t0], [0.34, off(top, V(-38, 22, 66), far * (small ? 1.1 : 1.3)), top.clone().add(V(small ? 0 : 3, small ? 0 : -3.5, 0))],
        [0.47, V(mx - 30, foot.y + gap * 0.59, mz + 62 * far), V(mx, foot.y + gap * 0.33, mz)], [0.58, off(foot, V(-24, 33, 44), far * (small ? 1.45 : 1.4)), foot.clone().add(small ? V(0, -3, 0) : V(2.2, -6.4, 0))], [0.68, off(foot, V(-28, 20, 34), far), V(bm.x + 8, foot.y + 0.2, mz + 6)],
        [0.8, bm.clone().add(V(-5.5, 2.7, 12.5 * near)), bm.clone().add(V(small ? 0 : -0.6, -0.5, 0))], [1, bm.clone().add(V(small ? 1.5 : 4.2, small ? 4.6 : 2.3, (small ? 11.2 : 10.9) * near)), bm.clone().add(V(small ? 0.22 : -0.55, small ? -0.5 : -0.55, 0))]];
    }

    // ---- the cursor reads the piece it is on
    const ray = new THREE.Raycaster(), mouse = { x: -1, y: -1, at: 0 }, mark = strokes(new Array(2400).fill(0), null, 2.8, ink('orange')), marks = mark.geometry.attributes.aA.data; mark.material.depthTest = false; mark.renderOrder = 6; mark.visible = false; scene.add(mark);
    const cross = [q('.cx'), q('.cy'), q('.cb')], card = q('.cr');
    function under() {
      let best = null; const h = ray.intersectObject(boxes, false)[0], o = ray.ray.origin, d = ray.ray.direction;
      if (h) { boxes.getMatrixAt(h.instanceId, mA); const p = pieces[h.instanceId]; best = { d: h.distance, p, i: h.instanceId, at: h.point.clone().applyMatrix4(mB.copy(mA).invert()).applyMatrix4(mB.compose(p.pos, p.turn, p.size)) }; } // back to its place in the building
      for (const p of plates) {
        if (!p.k && RISE.uLow.value > 0) continue; const y = p.y + plateRise(p.k), l = (y - o.y) / d.y; if (!(l > 0) || (best && l >= best.d)) continue; const x = o.x + d.x * l, z = o.z + d.z * l; let on = false;
        for (let i = 0, j = p.pt.length - 1; i < p.pt.length; j = i++) { const a = p.pt[i], b = p.pt[j]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) on = !on; }
        if (on) best = { d: l, p, y, at: V(x, p.y, z) };
      }
      if (!best) return null; let n = 0; const seg = (a, b) => { if (n < 400) marks.array.set([...a, ...b], n++ * 6); };
      if (best.y !== undefined) { const { pt, h: t } = best.p, y = best.y; pt.forEach((c, i) => { const e = pt[(i + 1) % pt.length]; seg([c[0], y, c[1]], [e[0], y, e[1]]); seg([c[0], y - t, c[1]], [e[0], y - t, e[1]]); if (pt.length < 9) seg([c[0], y, c[1]], [c[0], y - t, c[1]]); }); }
      else { boxes.getMatrixAt(best.i, mA); const w = (x, y, z) => vA.set(x / 2, y / 2, z / 2).applyMatrix4(mA).toArray(); SQUARE.forEach((a, j) => { const b = SQUARE[(j + 1) % 4]; seg(w(-1, ...a), w(1, ...a)); seg(w(-1, ...a), w(-1, ...b)); seg(w(1, ...a), w(1, ...b)); }); }
      marks.needsUpdate = true; mark.geometry.instanceCount = n; return best;
    }
    function drawCursor(p, t) {
      const on = !small && mouse.x >= 0 && p < 0.66; host.classList.toggle('cad', on); mark.visible = false; if (!on) return;
      ray.setFromCamera(new THREE.Vector2((mouse.x / view.w) * 2 - 1, 1 - (mouse.y / view.h) * 2), cam); const got = t > 4.4 ? under() : null; mark.visible = !!got; host.classList.toggle('hit', !!got);
      cross[0].style.transform = `translateX(${mouse.x}px)`; cross[1].style.transform = `translateY(${mouse.y}px)`; cross[2].style.transform = `translate(${mouse.x}px,${mouse.y}px)`; card.style.transform = `translate(${Math.min(mouse.x + 12, view.w - 250)}px,${Math.min(mouse.y + 12, view.h - 130)}px)`;
      if (got) { card.firstChild.textContent = got.p.info[0]; card.lastChild.textContent = `${got.p.info[1]}\nX ${got.at.x.toFixed(2)}  Y ${(-got.at.z).toFixed(2)}  Z ${got.at.y.toFixed(2)} m`; }
    }

    // ---- one picture
    let cur = 0, began = 0, before = 0, face = -1, resting = false, slow = false, seen = 0, times = [], raf = 0, stopped = false;
    const goal = () => { const n = host.scrollHeight - host.clientHeight; return n > 0 ? Math.min(1, Math.max(0, host.scrollTop / n)) : 0; };
    function words(p) {
      let i = STEPS.length - 1; while (i && p < STEPS[i]) i--; if (i === face) return; face = i; q('h1').textContent = scenes[i][1]; q('.note').textContent = scenes[i][2]; host.dataset.face = i;
      host.querySelectorAll('[data-step]').forEach((b, j) => { b.classList.toggle('on', j === i); if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    }
    function frame(now) {
      began ||= now; const t = calm ? 9 : (now - began) / 1000; cur += (goal() - cur) * (calm ? 1 : 1 - Math.exp(-Math.min(250, Math.max(1, now - (before || now - 16))) * 0.0047));
      const p = cur, open = ease(0.13, 0.31, p) * (1 - ease(0.4, 0.5, p)), back = ease(0.655, 0.69, p), inside = p > 0.62;
      grow.uGrow.value = ease(1.1, 4.2, t) * (1 - ease(0.655, 0.745, p) * 1.02); RISE.uOpen.value = open; RISE.uFloor.value = ease(0.5, 0.6, p) * (1 - ease(0.62, 0.7, p)); RISE.uLow.value = 70 * (1 - ease(0.33, 0.42, p)); RISE.uHigh.value = 90 * ease(0.45, 0.53, p);
      scene.fog.density = (small ? 0.0026 : 0.0044) + 0.006 * ease(0.38, 0.45, p) * (1 - ease(0.5, 0.58, p)) + 0.016 * ease(0.69, 0.8, p); const haze = scene.fog.density * 0.6;
      const r = rims.material.uniforms, w = wire.material.uniforms; r.o.value = 0.85 * ease(0.75, 1, grow.uGrow.value); r.haze.value = w.haze.value = haze; rims.visible = r.o.value > 0.01 && grow.uGrow.value > 0.7;
      w.t.value = back ? 9 : calm ? 2 : t / 2.6; w.o.value = back ? 0.85 * back * (1 - 0.8 * ease(0.73, 0.82, p)) : 0.5 * (1 - ease(3, 6, t)); wire.visible = t < 6 || back > 0;
      /* a finger under the top of the slab: two faces at one height would flicker */ pieces.forEach((a, i) => { vA.copy(a.pos).y += pieceRise(a.k) - 0.015; boxes.setMatrixAt(i, mA.compose(vA, a.turn, i === picked.i && inside ? vB.set(0, 0, 0) : a.size)); }); boxes.instanceMatrix.needsUpdate = true; boxes.visible = slab.visible = p < 0.745;
      const clear = ease(0.74, 0.84, p), cut = 1 - (1 - CUT) * ease(0.77, 0.93, p), sm = solid.material; cage.group.visible = inside; solid.setMatrixAt(0, mA.compose(vA.set((LB * (cut - 1)) / 2, 0, 0), none, vB.set(LB * cut, HB, WB))); solid.instanceMatrix.needsUpdate = true;
      sm.depthWrite = !clear; sm.opacity = 1 - 0.7 * clear; for (const l of outline) l.material.uniforms.o.value = 0.95 * ease(0.74, 0.8, p); for (const b of cage.bars) { b.visible = clear > 0; b.material.opacity = clear; }
      let i = 0; while (i < stops.length - 2 && p > stops[i + 1][0]) i++; const u = ease(stops[i][0], stops[i + 1][0], p); eye.lerpVectors(stops[i][1], stops[i + 1][1], u); look.lerpVectors(stops[i][2], stops[i + 1][2], u); cam.position.copy(eye);
      if (mouse.x >= 0 && !calm) { const far = 0.03 * eye.distanceTo(look); cam.position.x += (mouse.x / view.w - 0.5) * far; cam.position.y -= (mouse.y / view.h - 0.5) * far * 0.6; } if (!calm && p < 0.12) cam.position.x += Math.sin(t * 0.16) * 3; cam.lookAt(look); cam.updateMatrixWorld();
      sun.target.position.copy(p < 0.47 ? top : foot); sun.position.copy(sun.target.position).add(SUN);
      words(p); host.classList.toggle('pass', p > 0.655 && p < 0.755); drawNotes(p); drawSizes(p, t); drawCursor(p, t);
      labels.forEach((el, k) => { const y = stories[k].z * M + pieceRise(k), pt = vA.set(x1, y, z1).project(cam), sy = (0.5 - pt.y / 2) * view.h, on = (k ? open > 0.55 : RISE.uFloor.value > 0.5 && !small) && pt.z < 1 && sy > 110; el.style.opacity = on ? 1 : 0; if (on) el.style.transform = `translate(${view.w - (small ? 172 : 252)}px,${sy - (small ? 40 : 10)}px)`; });
      draw(); if (before && !resting) times.push(now - before); before = now; if (times.length > 45) { times.sort((a, b) => a - b); if (times[22] > 26 && main === fine) slow = true; times = []; }
    }
    // At rest a slow machine draws a few fine pictures a second; while the page moves it draws plain ones.
    const tick = (now) => {
      if (stopped) return; raf = requestAnimationFrame(tick); size(); const was = resting; resting = Math.abs(goal() - cur) < 0.0006 && now - mouse.at > 250 && now - began > 6500; if (was !== resting) times = [];
      if (resting && slow && was && now - seen < 140) return; seen = now; main = slow && !resting ? plain : fine; frame(now);
    };
    const move = (e) => { if (e.pointerType !== 'mouse') return; const over = !e.target.closest?.('button'); mouse.at = performance.now(); mouse.x = over ? e.clientX : -1; mouse.y = e.clientY; }, leave = () => { mouse.x = -1; };
    // Turned from upright to lying (or the window crossed the width of a phone): the notes have another size, so all is made again.
    const turned = () => { if ((innerWidth < 800) !== small) { const p = goal(); live.stop(); live = build(); host.scrollTop = p * (host.scrollHeight - host.clientHeight); } };
    const lost = (e) => { e.preventDefault(); close(); go[0]?.run(); }; // the graphics card is gone: on to the page behind
    host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave); addEventListener('resize', turned); canvas.addEventListener('webglcontextlost', lost);
    const stop = () => {
      stopped = true; cancelAnimationFrame(raf); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); removeEventListener('resize', turned); canvas.removeEventListener('webglcontextlost', lost); host.classList.remove('cad', 'hit', 'pass'); delete host.dataset.face;
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); for (const t of [fine, plain, ...dusk]) { t.depthTexture?.dispose(); t.dispose(); } for (const m of [shade, soft, last]) m.dispose(); sun.shadow.map?.dispose(); R.dispose(); R.forceContextLoss();
    };
    try {
      size(); // every material is made ready before the first picture, so that nothing stops when the beam comes into view
      cam.position.copy(stops[7][1]); cam.lookAt(stops[7][2]); sun.target.position.copy(foot); sun.position.copy(foot).add(SUN); solid.setMatrixAt(0, mA.identity()); cage.group.visible = true; for (main of [plain, fine]) draw(); cage.group.visible = false;
      if (R.getContext().isContextLost()) throw new Error('no WebGL'); words(0); raf = requestAnimationFrame(tick);
    } catch (e) { stop(); throw e; }
    return { stop, get place() { return cur; }, info: () => ({ calls: R.info.render.calls, pieces: pieces.length, plates: plates.length, slow }) };
  }

  host.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) return go[b.dataset.go].run();
    host.scrollTo({ top: STOPS[b.dataset.step] * (host.scrollHeight - host.clientHeight), behavior: calm ? 'auto' : 'smooth' });
  });
  return { open, close, get isOpen() { return !host.hidden; }, get live() { return live; } };
}
