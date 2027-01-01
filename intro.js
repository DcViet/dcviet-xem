// The opening page (spec docs/specs/web-style.md, WST): the made-up house as a drawing on squared paper, and a way into it that follows the scrolling: the house, its stories apart, one story,
// one beam, its bars. Drawing only; nothing of a real project is ever shown here. The colours are the ones of paper.css. Scene: metres, Y up; the data: mm, Z up.
import { vi } from './lang.js';
import * as THREE from 'three';
import { buildCage, setText } from './cage3d.js';
import { demoHouse } from './demo-house.js';
import { ABOUT, GET, GUIDE, SAMPLE, cue, pageLinks, siteFoot } from './nav.js';
import { plan } from './site.js';
import { M, RIGHT, SQUARE, UP, V, at, beamBox, beamNotes, chance, css3d, ease, esc, isTie, paperBars, paperStage } from './paper3d.js';
import { onPaper } from './theme.js';

const TITLE = vi('Kiểm soát tổng thể\nđến từng cấu kiện.');
const CUT = 0.3; // the part of the beam that keeps its concrete at the end
const STEPS = [0, 0.17, 0.44, 0.755, 0.93], STOPS = [0, 0.3, 0.58, 0.835, 1]; // where a scene begins, and where its button goes, along the scrolling (0…1)

/** go: [{ text, run }], the main way in first; the project on the screen behind, if any, for the row of links. Where the browser cannot draw in 3D the page is a flat sheet with the same words and ways (WST-R56). */
export function createIntro(host) {
  let live = null, go = [], project = null;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /** The scrolling that belongs to the picture; under it comes the end of the page, an ordinary sheet. */
  const length = () => (host.querySelector('.way')?.offsetHeight || 0) - host.clientHeight;
  function open(actions, open = null) {
    go = actions || go; project = open; if (live) close(); host.hidden = false; document.body.classList.add('fronted'); onPaper();
    try { live = build(); } catch (e) { console.warn('intro:', e.message); flat(); }
    host.focus({ preventScroll: true });
  }
  const acts = () => `<div class="acts">${go.map((g, i) => `<button type="button" data-go="${i}">${esc(g.text)}</button>`).join('')}</div>`;
  /** The end of the page: the ways to the other pages. */
  const end = () => vi`<section class="end" aria-label="Bắt đầu"><div class="sheet"><h2>Bắt đầu từ đây.</h2><div class="doors">${[[ABOUT, vi('Giới thiệu'), vi('Một dầm đi qua DCFrame, từ mô hình đến bản vẽ.')], [SAMPLE, vi('Dự án mẫu'), vi('Mặt bằng, 3D, thép, nội lực. Mở ngay trên web.')], [GET, vi('Tải về'), vi('Chương trình cho Windows.')], [GUIDE, vi('Hướng dẫn'), vi('Cài đặt, nối AI, chia sẻ dự án.')]].map(([to, name, words], i) => `<a href="${to}"><i>${i + 1}</i><b>${name}</b><span>${words}</span></a>`).join('')}</div>${siteFoot()}</div></section>`;
  function flat() { live = null; host.classList.add('flat'); host.innerHTML = `<div class="top">${pageLinks('home', project, false)}</div><section class="plain"><div><h1>${TITLE}</h1>${acts()}</div>${plan()}</section>${end()}`; }
  function close() { live?.stop(); live = null; host.hidden = true; host.classList.remove('flat'); host.innerHTML = ''; document.body.classList.remove('fronted'); onPaper(); }

  /** grown: the house stands already, and the picture is where the page is: it only comes back in other colours. */
  function build(grown = false) {
    const house = demoHouse(), { stories, pick } = house, low = stories[0], small = innerWidth < 800;
    const sum = (k, list = stories) => list.reduce((n, s) => n + s[k].length, 0), counts = (list) => vi`${sum('beams', list)} dầm · ${sum('walls', list)} vách · ${sum('slabs', list)} ô sàn`;
    const ties = pick.line.Sets.filter(isTie), tie = ties[0], hoops = tie && vi`SH${tie.Mark} · Ø${tie.Diameter} · ${ties.reduce((n, s) => n + s.Shifts.length, 0)} đai · ${[...new Set(ties.map((s) => 'a' + Math.round(s.Spacing)))].join(', ')}`; // the stirrups on one line
    const steel = [vi('Cốt thép minh họa'), ...pick.line.Sets.filter((s) => !isTie(s)).map(setText), hoops].filter(Boolean).join('\n');
    const scenes = [
      [vi('Tòa nhà'), TITLE, vi`Nhà minh họa\n${counts(stories)}\nkhông phải dự án thật`], [vi('Tách tầng'), vi('Mỗi tầng\nmột lớp dữ liệu.'), vi('Tách tầng\ntên tầng, cao độ, số cấu kiện')],
      [vi`Mặt bằng ${low.name.toLowerCase()}`, vi`Xuống ${low.name.toLowerCase()}.`, `${low.name}\n${counts([low])}`], [vi('Vào dầm'), vi`Vào trong\ndầm ${pick.name}.`, steel], [vi('Bố trí thép'), '', steel]];
    // The picture and its words are held by position: sticky, not fixed: over a fixed element a wheel or a finger would not scroll this page (WST-R54).
    host.innerHTML = vi`<div class="held"><div class="stage" aria-hidden="true"><canvas></canvas><i class="cx"></i><i class="cy"></i><i class="cb"></i></div><div class="sheet-frame"></div><div class="cr" aria-hidden="true"><b></b><span></span></div>
      <p class="note"></p><h1></h1>${cue('data-step="next"')}
      ${acts()}
      <nav class="strip" aria-label="Các cảnh">${scenes.map((s, i) => `<button type="button" data-step="${i}" aria-label="${esc(s[0])}"><i>0${i + 1}</i><em>${esc(s[0])}</em></button>`).join('')}<button type="button" class="in" data-go="0">${esc(go[0]?.text)}</button></nav></div><div class="top">${pageLinks('home', project, false)}</div><div class="way"></div>
      ${end()}`;
    const q = (s) => host.querySelector(s), stage = q('.stage'), canvas = q('canvas');
    const kit = paperStage(canvas, host, { small, room: () => [innerWidth, innerHeight], sized: () => route() }), { R, scene, cam, sun, SUN, ink, paperStone, strokes, fine, plain, view, size } = kit, grow = { uGrow: { value: 0 }, uSeam: { value: 0.95 } }; let main = fine;
    const draw = () => kit.draw(main), onScreen = (matrix) => kit.onScreen(matrix, mA);

    // ---- the pieces: beams and walls are boxes, slabs are plates
    const all = stories.flatMap((s) => s.slabs.flatMap((p) => p.Corners)), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs) * M, x1 = Math.max(...xs) * M, z0 = -Math.max(...ys) * M, z1 = -Math.min(...ys) * M;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, pieces = [], plates = []; let picked = null;
    const put = (pos, turn, size, k, info) => pieces.push({ pos, turn, size, k, info, r: [chance(pieces.length + 1), chance(pieces.length + 91)] });
    stories.forEach((s, k) => {
      for (const b of s.beams) {
        const a = at(b.StartX, b.StartY, s.z), d = at(b.EndX, b.EndY, s.z).sub(a), l = d.length(), h = b.Height * M, pos = a.addScaledVector(d, 0.5), turn = new THREE.Quaternion().setFromUnitVectors(RIGHT, d.divideScalar(l)); pos.y -= h / 2;
        if (b.Code === pick.code) picked = { i: pieces.length, pos, turn }; put(pos, turn, V(l, h, b.Width * M), k, [vi('Dầm ') + b.Code, vi`tiết diện ${b.Width}×${b.Height} mm`]);
      }
      for (const w of s.walls) {
        const a = at(w.StartX, w.StartY, 0), e = at(w.EndX, w.EndY, 0);
        put(V((a.x + e.x) / 2, ((w.TopZ + w.BottomZ) / 2) * M, (a.z + e.z) / 2), new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(a.z - e.z, e.x - a.x)), V(a.distanceTo(e), (w.TopZ - w.BottomZ) * M, w.Thickness * M), k, [vi('Vách ') + w.Label, vi`dày ${w.Thickness} mm · ${w.Material}`]);
      }
    });
    const box = new THREE.BoxGeometry(1, 1, 1).setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(pieces.map((p) => p.r[0])), 1)), boxes = new THREE.InstancedMesh(box, paperStone(grow), pieces.length);
    boxes.castShadow = boxes.receiveShadow = true; boxes.frustumCulled = false; boxes.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1e6); scene.add(boxes);
    // All slabs are one mesh; the story of each plate tells the graphics card how far it is lifted. The lowest story waits far below until the way goes down to it, and then the others go up out of the picture.
    const RISE = { uOpen: { value: 0 }, uFloor: { value: 0 }, uLow: { value: 0 }, uHigh: { value: 0 } }, lift = 'uniform float uOpen,uFloor,uLow,uHigh;float up(float k){return k<.5?uFloor*3.4-uLow:((k-1.6)*6.2+1.5+step(3.5,k)*12.)*uOpen+uHigh;}\n';
    const risen = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, RISE); s.vertexShader = 'attribute float aK;' + lift + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y+=up(aK);'); }; return m; };
    const apart = (k) => (k - 1.6) * 6.2 + (k > 3 ? 12 : 0), plateRise = (k) => (k ? (apart(k) + 1.5) * RISE.uOpen.value + RISE.uHigh.value : RISE.uFloor.value * 3.4), pieceRise = (k) => (k ? apart(k) * RISE.uOpen.value + RISE.uHigh.value : -RISE.uLow.value); // the roof goes out of the picture
    const sp = [], sn = [], sk = [], seeds = [], ep = [], ek = [], flat = new THREE.Matrix4();
    stories.forEach((s, k) => { for (const p of s.slabs) {
      const h = p.ThicknessMm * M, y = p.ElevationMm * M, geo = new THREE.ExtrudeGeometry(new THREE.Shape(p.Corners.map(([a, b]) => new THREE.Vector2(a * M, b * M))), { depth: h, bevelEnabled: false }), seed = chance(plates.length + 7);
      geo.applyMatrix4(flat.makeRotationX(-Math.PI / 2).setPosition(0, y - h, 0)); plates.push({ k, y, h, pt: p.Corners.map(([a, b]) => [a * M, -b * M]), info: [vi('Sàn ') + p.Name, vi`dày ${p.ThicknessMm} mm · ${p.Material}`] });
      const e = new THREE.EdgesGeometry(geo, 25).attributes.position.array; for (const v of geo.attributes.position.array) sp.push(v); for (const v of geo.attributes.normal.array) sn.push(v); for (let i = 0; i < geo.attributes.position.count; i++) { sk.push(k); seeds.push(seed); }
      for (const v of e) ep.push(v); for (let i = 0; i < e.length / 6; i++) ek.push(k, 0, 0, 0);
    } });
    const F = (a, n) => new THREE.Float32BufferAttribute(a, n), slabMat = risen(paperStone(grow)); slabMat.side = THREE.DoubleSide;
    const slab = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', F(sp, 3)).setAttribute('normal', F(sn, 3)).setAttribute('aK', F(sk, 1)).setAttribute('aSeed', F(seeds, 1)), slabMat);
    slab.castShadow = slab.receiveShadow = true; slab.frustumCulled = false; slab.customDepthMaterial = risen(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    const rims = strokes(ep, ek, 1, ink('pen'), { uniforms: RISE, head: lift, move: 'a.y+=up(aE.x);b.y+=up(aE.x);' }); scene.add(slab, rims);
    // ---- the frame that is drawn first: every edge of every piece, with the moment at which it appears
    const wp = [], wt = [], v = V(0, 0, 0), edge = (p, a, b, t, u) => { for (const c of [a, b]) { v.set((c[0] * p.size.x) / 2, (c[1] * p.size.y) / 2, (c[2] * p.size.z) / 2).applyQuaternion(p.turn).add(p.pos); wp.push(v.x, v.y, v.z); } wt.push(t, u, 0, 0); };
    for (const p of pieces) { const t = 0.15 + p.r[1] * 0.6 + (p.k ? 0 : 6); SQUARE.forEach((a, j) => { const b = SQUARE[(j + 1) % 4]; edge(p, [-1, ...a], [1, ...a], t, t + 0.22); edge(p, [-1, ...a], [-1, ...b], t, t + 0.05); edge(p, [1, ...a], [1, ...b], t + 0.2, t + 0.25); }); }
    const wire = strokes(wp, wt, small ? 1 : 1.25, ink('pen'), { when: 'mix(aE.x,aE.y,position.x)' }); scene.add(wire);

    // ---- the one beam with its bars, by the same code as the close view of the page itself
    const cage = buildCage(pick.line), { LB, WB, HB } = beamBox(pick.line);
    cage.group.position.copy(picked.pos); cage.group.quaternion.copy(picked.turn); cage.group.visible = false; cage.concrete.visible = cage.edges.visible = false; scene.add(cage.group);
    const solid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array([pieces[picked.i].r[0]]), 1)), paperStone({ uGrow: { value: 1.1 }, uSeam: { value: 0.9 } }), 1);
    solid.frustumCulled = false; solid.renderOrder = 2; solid.material.side = THREE.DoubleSide; solid.material.transparent = true; cage.group.add(solid);
    const outline = cage.edges.children.map((e) => { const p = e.position, l = strokes(Array.from(e.geometry.attributes.position.array, (n, i) => n + [p.x, p.y, p.z][i % 3]), null, small ? 1.2 : 1.6, ink('pen')); l.renderOrder = 3; cage.group.add(l); return l; });
    paperBars(kit, cage);
    const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), vA = V(0, 0, 0), vB = V(0, 0, 0), none = new THREE.Quaternion(), notes = beamNotes(kit, cage, pick.line, { page: stage, small, cut: CUT });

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
    const goal = () => { const n = length(); host.classList.toggle('past', host.scrollTop > n + host.clientHeight * 0.35); return n > 0 ? Math.min(1, Math.max(0, host.scrollTop / n)) : 0; };
    function words(p) {
      let i = STEPS.length - 1; while (i && p < STEPS[i]) i--; if (i === face) return; face = i; q('h1').textContent = scenes[i][1]; q('.note').textContent = scenes[i][2]; host.dataset.face = i;
      host.querySelectorAll('.strip [data-step]').forEach((b, j) => { b.classList.toggle('on', j === i); if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    }
    function frame(now) {
      if (!began) { began = now - (grown ? 9000 : 0); if (grown) cur = goal(); } const t = calm ? 9 : (now - began) / 1000; cur += (goal() - cur) * (calm ? 1 : 1 - Math.exp(-Math.min(250, Math.max(1, now - (before || now - 16))) * 0.0047));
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
      words(p); host.classList.toggle('pass', p > 0.655 && p < 0.755); notes(Math.max(0, p - 0.86)); drawSizes(p, t); drawCursor(p, t);
      labels.forEach((el, k) => { const y = stories[k].z * M + pieceRise(k), pt = vA.set(x1, y, z1).project(cam), sy = (0.5 - pt.y / 2) * view.h, on = (k ? open > 0.55 : RISE.uFloor.value > 0.5 && !small) && pt.z < 1 && sy > 110; el.style.opacity = on ? 1 : 0; if (on) el.style.transform = `translate(${view.w - (small ? 172 : 252)}px,${sy - (small ? 40 : 10)}px)`; });
      draw(); if (before && !resting) times.push(now - before); before = now; if (times.length > 45) { times.sort((a, b) => a - b); if (times[22] > 26 && main === fine) slow = true; times = []; }
    }
    // At rest a slow machine draws a few fine pictures a second; while the page moves it draws plain ones.
    const tick = (now) => {
      if (stopped) return; raf = requestAnimationFrame(tick); size(); const was = resting; resting = Math.abs(goal() - cur) < 0.0006 && now - mouse.at > 250 && now - began > 6500; if (was !== resting) times = [];
      if (resting && slow && was && now - seen < 140) return; seen = now; main = slow && !resting ? plain : fine; frame(now);
    };
    const move = (e) => { if (e.pointerType !== 'mouse') return; const over = !e.target.closest?.('button,.pages,.end'); mouse.at = performance.now(); mouse.x = over ? e.clientX : -1; mouse.y = e.clientY; }, leave = () => { mouse.x = -1; };
    // Turned from upright to lying (or the window crossed the width of a phone): the notes have another size, so all is made again.
    const turned = () => { if ((innerWidth < 800) !== small) { const p = goal(); live.stop(); live = build(); host.scrollTop = p * length(); } };
    const lost = (e) => { e.preventDefault(); live.stop(); flat(); }; // the graphics card is gone
    host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave); addEventListener('resize', turned); canvas.addEventListener('webglcontextlost', lost);
    const stop = () => {
      stopped = true; cancelAnimationFrame(raf); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); removeEventListener('resize', turned); canvas.removeEventListener('webglcontextlost', lost); host.classList.remove('cad', 'hit', 'pass', 'past'); delete host.dataset.face;
      kit.dispose();
    };
    try {
      size(); // every material is made ready before the first picture, so that nothing stops when the beam comes into view
      cam.position.copy(stops[7][1]); cam.lookAt(stops[7][2]); sun.target.position.copy(foot); sun.position.copy(foot).add(SUN); solid.setMatrixAt(0, mA.identity()); cage.group.visible = true; for (main of [plain, fine]) draw(); cage.group.visible = false;
      if (R.getContext().isContextLost()) throw new Error('no WebGL'); words(0); raf = requestAnimationFrame(tick);
    } catch (e) { stop(); throw e; }
    return { stop, get place() { return cur; }, info: () => ({ calls: R.info.render.calls, pieces: pieces.length, plates: plates.length, slow }) };
  }

  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go],[data-step]'); if (!b) return; if (b.dataset.go) return go[b.dataset.go].run();
    const step = b.dataset.step === 'next' ? Math.min(STOPS.length - 1, +host.dataset.face + 1) : b.dataset.step;
    host.scrollTo({ top: STOPS[step] * length(), behavior: calm ? 'auto' : 'smooth' });
  });
  /** Light to dark and back. */
  function repaint() { if (!live) return; const y = host.scrollTop; live.stop(); try { live = build(true); } catch (e) { console.warn('intro:', e.message); flat(); } host.scrollTop = y; }
  return { open, close, repaint, get isOpen() { return !host.hidden; }, get live() { return live; } };
}
