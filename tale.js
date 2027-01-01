// How dcviet checks a beam, told by the scrolling (spec docs/specs/web-style.md, WST-R41...R44): the frame of a story, the moments on it, the section of one beam that falls short, the bars that mend it, the drawing.
// Drawing only: the numbers come from story-beam.js, nothing is worked out here. The house and its forces are made up, and the page says so.
import { vi } from './lang.js';
import * as THREE from 'three';
import { buildCage } from './cage3d.js';
import { demoHouse } from './demo-house.js';
import { M, RIGHT, SQUARE, UP, V, at, beamBox, beamNotes, chance, ease, isTie, paperBars, paperStage } from './paper3d.js';
import { AFTER, BEFORE, NEED } from './story-beam.js';

/** Where a scene begins along the way, and where its button goes (0...1). */
const STEPS = [0, 0.09, 0.27, 0.47, 0.67, 0.9], STOPS = [0, 0.18, 0.37, 0.575, 0.76, 1];
export const FACES = STEPS.length;
const HALF = 0.5, OUT = 1.5; // the cut in the middle of the span; how far outside a new bar waits, m

/** tale: the long section that is scrolled through, .stage in it stays on the screen; scroller: what scrolls; face(i): called when another scene is in front. Throws where the browser cannot draw it. */
export function createTale(tale, scroller, { face, lost }) {
  const stage = tale.querySelector('.stage'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let live = null;
  /** The card stands below the picture, not beside it: the same condition as in site.css. */
  const narrow = () => matchMedia('(max-width:799px),(max-aspect-ratio:1/1)').matches;

  function build(grown = false) { // grown: it only comes back in other colours
    const { stories, pick } = demoHouse(), low = stories[0], small = narrow(), lying = !small && stage.clientHeight < 520, close = small || lying, canvas = document.createElement('canvas'), page = document.createElement('div'); page.className = 'words'; page.ariaHidden = canvas.ariaHidden = 'true'; stage.prepend(canvas, page); // a canvas whose context was given back is of no more use: each picture brings its own
    const kit = paperStage(canvas, tale, { small, room: () => [stage.clientWidth, stage.clientHeight], sized: () => route() }), { scene, cam, sun, SUN, PX, ink, paperStone, strokes, fine, plain, view, size } = kit;
    const mA = new THREE.Matrix4(), vA = V(0, 0, 0), vB = V(0, 0, 0), none = new THREE.Quaternion();

    // ---- the frame of the story: beams and walls
    const grow = { uGrow: { value: 0 }, uSeam: { value: 0.95 } }, pieces = []; let picked = null;
    for (const b of low.beams) {
      const a = at(b.StartX, b.StartY, low.z), d = at(b.EndX, b.EndY, low.z).sub(a), l = d.length(), h = b.Height * M, pos = a.clone().addScaledVector(d, 0.5), turn = new THREE.Quaternion().setFromUnitVectors(RIGHT, d.clone().divideScalar(l)); pos.y -= h / 2;
      if (b.Code === pick.code) picked = { i: pieces.length, pos }; pieces.push({ pos, turn, size: V(l, h, b.Width * M), a, d, l });
    }
    for (const w of low.walls) { const a = at(w.StartX, w.StartY, 0), e = at(w.EndX, w.EndY, 0); pieces.push({ pos: V((a.x + e.x) / 2, ((w.TopZ + w.BottomZ) / 2) * M - 0.02, (a.z + e.z) / 2), turn: new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(a.z - e.z, e.x - a.x)), size: V(a.distanceTo(e), (w.TopZ - w.BottomZ) * M, w.Thickness * M) }); }
    const seed = (list) => new THREE.InstancedBufferAttribute(new Float32Array(list), 1), boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).setAttribute('aSeed', seed(pieces.map((_, i) => chance(i + 1)))), paperStone(grow), pieces.length);
    boxes.castShadow = boxes.receiveShadow = true; boxes.frustumCulled = false; scene.add(boxes);
    const bm = picked.pos, foot = V(23.4, low.z * M - 1, -10.5), beams = pieces.filter((p) => p.d);

    // ---- the moments, drawn on the side in tension as on the diagrams of dcviet: over the supports above the beam, in the span below. The heights follow the span only; the one number is the one of the beam that is checked.
    const TALL = 1.55, N = 32, bend = (u) => 1 - 8 * u * (1 - u), rise = { uUp: { value: 0 }, uPx: PX }, late = (p) => Math.min(1, p.a.clone().addScaledVector(p.d, 0.5).distanceTo(bm) / 30), LIFT = 'uniform float uUp;float up(float k){return smoothstep(k*.55,k*.55+.45,uUp);}\n';
    const zero = 0.5 - Math.SQRT1_2 / 2, steps = [...new Set([...Array.from({ length: N + 1 }, (_, i) => i / N), zero, 1 - zero])].sort((a, b) => a - b), pos = [], tall = [], idx = [], arcs = [[], []], more = [[], []];
    for (const p of beams) {
      const s = TALL * (p.l / 8.7) ** 2, k = late(p), first = pos.length / 3, y = (u) => bend(u) * s, on = (u) => p.a.clone().addScaledVector(p.d, u); if (s < 0.05) continue;
      steps.forEach((u, i) => {
        const c = on(u), m = Math.abs(bend(u)) < 1e-6 ? 0 : bend(u); for (const h of [0, m]) { pos.push(c.x, c.y, c.z); tall.push(h * s, k, h ? 1 : 0); }
        if (i) { const j = first + i * 2; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); const b = on(steps[i - 1]), side = bend((u + steps[i - 1]) / 2) > 0 ? 0 : 1; arcs[side].push(b.x, b.y, b.z, c.x, c.y, c.z); more[side].push(y(steps[i - 1]), y(u), k, 0); }
      });
      for (const u of [0, 1]) { const c = on(u); arcs[0].push(c.x, c.y, c.z, c.x, c.y, c.z); more[0].push(0, y(u), k, 0); }
    }
    const fillMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...rise, o: { value: 1 }, neg: { value: ink('steel') }, plus: { value: ink('orange') } }, vertexShader: `attribute vec3 aTall;varying float vH;${LIFT}void main(){vH=aTall.x;vec3 q=position;q.y+=aTall.x*up(aTall.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
      fragmentShader: 'uniform vec3 neg,plus;uniform float o,uPx;varying float vH;void main(){float h=abs(fract(gl_FragCoord.x/uPx/7.)-.5)*7.;gl_FragColor=vec4(vH>0.?neg:plus,mix(.13,.55,1.-smoothstep(.35,.95,h))*o);}' });
    const fill = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('aTall', new THREE.Float32BufferAttribute(tall, 3)).setIndex(idx), fillMat); fill.frustumCulled = false; fill.renderOrder = 4;
    const curves = arcs.map((a, i) => { const l = strokes(a, more[i], small ? 1 : 1.3, ink(i ? 'orange' : 'steel'), { uniforms: rise, head: LIFT, move: 'a.y+=aE.x*up(aE.z);b.y+=aE.y*up(aE.z);' }); l.renderOrder = 5; return l; });
    const diagram = new THREE.Group().add(fill, ...curves); scene.add(diagram);

    // ---- an orange line round the beam that is followed
    const box12 = (x, y, z, c = V(0, 0, 0)) => SQUARE.flatMap(([a, b], j) => { const [d, e] = SQUARE[(j + 1) % 4]; return [[-1, a, b, 1, a, b], [-1, a, b, -1, d, e], [1, a, b, 1, d, e]].flatMap((l) => l.map((n, i) => n * [x, y, z][i % 3] + [c.x, c.y, c.z][i % 3])); });
    const { LB, WB, HB, cx, cy, cz, X0, X1 } = beamBox(pick.line), full = pieces[picked.i].size, ring = strokes(box12(full.x / 2 + 0.03, full.y / 2 + 0.03, full.z / 2 + 0.03), null, small ? 1.6 : 2.2, ink('orange')); ring.position.copy(bm); ring.material.depthTest = false; ring.renderOrder = 6; scene.add(ring);

    // ---- the beam itself: concrete that is cut in the middle of the span, its bars, and the notes on them
    const cage = buildCage(pick.line), g = cage.group; g.position.copy(bm); g.visible = false; cage.concrete.visible = cage.edges.visible = false; scene.add(g); paperBars(kit, cage);
    const solid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).setAttribute('aSeed', seed([0.5])), paperStone({ uGrow: { value: 1.1 }, uSeam: { value: 0.9 } }), 1); solid.frustumCulled = false; solid.renderOrder = 2; solid.material.side = THREE.DoubleSide; solid.material.transparent = true; g.add(solid);
    const outline = strokes(box12(0.5, 0.5, 0.5), null, small ? 1.2 : 1.6, ink('pen')); outline.renderOrder = 3; g.add(outline);
    kit.R.localClippingEnabled = true; const cutPlane = new THREE.Plane(V(-1, 0, 0), 0), newPlane = new THREE.Plane(V(-1, 0, 0), 0), isNew = (s) => s.Role === 'Bottom' && s.Layer === 2;
    for (const b of cage.bars) b.material.clippingPlanes = [isNew(b.userData.set) ? newPlane : cutPlane];
    const notes = beamNotes(kit, cage, pick.line, { page, small });

    // ---- the section in the middle of the span: the ends of the bars, the zone in compression, the forces of the two
    const section = new THREE.Group(), flat = (name, o = {}) => new THREE.MeshBasicMaterial({ color: ink(name), fog: false, ...o }), ends = []; g.add(section);
    for (const s of pick.line.Sets.filter((n) => !isTie(n))) {
      let on = null; for (let i = 0; i + 5 < s.Path.length; i += 3) if (Math.min(s.Path[i], s.Path[i + 3]) < cx && Math.max(s.Path[i], s.Path[i + 3]) > cx) on = [s.Path[i + 1], s.Path[i + 2]]; if (!on) continue;
      for (const d of s.Shifts) { const r = (s.Diameter / 2) * M, dot = new THREE.Group().add(new THREE.Mesh(new THREE.CircleGeometry(r + 0.0035, 40).rotateY(Math.PI / 2), flat('pen')), new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateY(Math.PI / 2).translate(0.001, 0, 0), flat(s.Role === 'Bottom' ? 'orange' : 'steel'))); dot.position.set(0.004, (on[1] - cz) * M, (on[0] + d - cy) * M); section.add(dot); ends.push({ dot, fresh: isNew(s), low: s.Role === 'Bottom', at: dot.position }); }
    }
    /** An arrow along the beam, drawn from its point: to = +1 out of the face (pull), -1 into it (push). */
    const arrow = (name, to, thick) => { const a = new THREE.Group(), m = flat(name), shaft = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick, 1, 14).rotateZ(Math.PI / 2).translate(-0.5, 0, 0), m), tip = new THREE.Mesh(new THREE.ConeGeometry(thick * 2.6, thick * 13, 24).rotateZ(-Math.PI / 2).translate(-thick * 6.5, 0, 0), m); a.add(shaft, tip); a.scale.x = 1; if (to < 0) a.rotation.y = Math.PI; a.userData = { set: (l) => { shaft.scale.x = Math.max(0.001, l - thick * 12); shaft.position.x = -thick * 12; a.visible = l > thick * 13; } }; section.add(a); return a; };
    const pulls = ends.filter((e) => e.low).map((e) => ({ e, a: arrow('orange', 1, 0.0055) })), DEEP = 0.17;
    const press = new THREE.Group(), block = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: ink('steel'), transparent: true, opacity: 0.3, depthWrite: false, fog: false, side: THREE.DoubleSide })), frameOf = strokes(box12(0.5, 0.5, 0.5), null, 1.3, ink('steel')); block.renderOrder = 4; frameOf.renderOrder = 5; press.add(block, frameOf); section.add(press);
    const pushes = [-0.36, 0, 0.36].map((z) => ({ z: z * WB, a: arrow('steel', -1, 0.0055) })), above = ends.find((e) => !e.low)?.at.y ?? HB / 2; // without a zone in compression the bars above are pushed
    const verdict = ['bad', 'ok'].map((name) => { const p = SQUARE.flatMap(([a, b], j) => { const [c, d] = SQUARE[(j + 1) % 4]; return [0.006, (a * HB) / 2, (b * WB) / 2, 0.006, (c * HB) / 2, (d * WB) / 2]; }), l = strokes(p, null, small ? 2.2 : 3, ink(name)); l.renderOrder = 7; section.add(l); return l; });

    // ---- the sizes of the drawing at the end
    const yDim = -HB / 2 - (small ? 2 : 1.12), xa = -LB / 2, xb = LB / 2, nib = 0.07, dims = strokes([xa - 0.12, yDim, WB / 2, xb + 0.12, yDim, WB / 2, ...[xa, xb].flatMap((x) => [x - nib, yDim - nib, WB / 2, x + nib, yDim + nib, WB / 2, x, yDim - 0.1, WB / 2, x, -HB / 2 - 0.12, WB / 2])], null, 1.1, ink('pen')); g.add(dims);
    // ---- the words beside the things: [where, text, the side of the point they stand on]
    const pins = [], pin = (kind, side) => { const el = document.createElement('div'); el.className = `pin ${kind} ${side}`; page.append(el); const p = { el, at: V(0, 0, 0), text: '' }; pins.push(p); return p; };
    const say = (p, text, o) => { if (o > 0 && p.text !== text) { p.text = text; p.el.innerHTML = `<span>${text}</span>`; } p.el.style.opacity = o; if (!(o > 0)) return; vA.copy(p.at).project(cam); p.el.style.transform = `translate(${((vA.x + 1) / 2) * view.w}px,${((1 - vA.y) / 2) * view.h}px)`; };
    const name = pin('blue', 'up'), hogs = [pin('blue', 'up'), pin('blue', 'up')], sag = pin('rust', 'down'), zone = pin('blue', close ? 'up' : 'right'), pull = pin('rust', close ? 'down' : 'right'), length = pin('pen', 'on');

    // ---- the way of the camera: [place along the scrolling, where it stands, what it looks at, how far the picture moves aside]
    const eye = V(0, 0, 0), look = V(0, 0, 0); let stops = [];
    function route() {
      const wide = view.w / view.h, far = small ? 2.35 : Math.max(1, 1.62 / wide), near = small ? 1.55 : Math.max(1, 1.5 / wide), all = small ? 2.15 : Math.max(1, 1.62 / wide), off = (o, x, y, z, f) => o.clone().add(V(x, y, z).multiplyScalar(f)), b = bm.clone(), card = small ? [0, 0.36] : [0.42, 0], aside = small ? [0.02, 0.4] : [0.36, 0];
      stops = [[0, off(foot, -27, 27, 46, small ? far : far * 1.18), foot.clone(), small ? [0, view.h < 720 ? 0.56 : 0.38] : lying ? [-0.5, 0.05] : [-0.3, 0.42]], [0.08, off(foot, -27, 27, 46, small ? far : far * 1.18), foot.clone(), small ? [0, view.h < 720 ? 0.56 : 0.38] : lying ? [-0.5, 0.05] : [-0.3, 0.42]], [0.18, off(b, -11, 11, 25, far), b.clone(), card], [0.27, off(b, -9, 9, 23, far), b.clone(), card],
        [0.36, off(b, -5, 4, 19, all), b.clone(), card], [0.43, off(b, 0, 3.2, 19.5, all), b.clone(), card], [0.545, off(b, 2.05, 0.68, 1.9, near), off(b, 0.05, -0.02, 0, 1), aside], [0.8, off(b, 1.95, 0.6, 1.9, near), off(b, 0.05, -0.02, 0, 1), aside],
        [0.885, off(b, 5, 3.4, 18, all), b.clone(), card], [1, off(b, 0, 0, 20, all), b.clone(), card]];
    }

    // ---- one picture
    const goal = () => { const n = tale.offsetHeight - stage.clientHeight; return n > 0 ? Math.min(1, Math.max(0, (scroller.scrollTop - tale.offsetTop) / n)) : 0; }, within = () => scroller.scrollTop < tale.offsetTop + tale.offsetHeight;
    let cur = calm || grown ? goal() : 0, began = 0, before = 0, shown = -1, slow = false, times = [], raf = 0, stopped = false, mouse = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, last = '', main = fine;
    function draw(p, t) {
      let i = STEPS.length - 1; while (i && p < STEPS[i]) i--; if (i !== shown) { shown = i; face(i); }
      const gone = ease(0.42, 0.485, p), inside = p > 0.44, cut = 1 - (1 - HALF) * (ease(0.455, 0.52, p) - ease(0.845, 0.89, p)), at0 = (cut - 0.5) * LB, sect = ease(0.515, 0.55, p) * (1 - ease(0.79, 0.81, p)), fresh = ease(0.62, 0.675, p), mended = ease(0.67, 0.7, p), x = (BEFORE.x + (AFTER.x - BEFORE.x) * mended) * M, squeezed = Math.round(x / M) > 0;
      grow.uGrow.value = ease(0.2, 2.6, t) * (1 - gone * 1.02); boxes.visible = gone < 1; pieces.forEach((a, k) => boxes.setMatrixAt(k, mA.compose(a.pos, a.turn, k === picked.i && inside ? vB.set(0, 0, 0) : a.size))); boxes.instanceMatrix.needsUpdate = true;
      rise.uUp.value = ease(0.24, 0.36, p); const seen = 1 - ease(0.43, 0.475, p); diagram.visible = rise.uUp.value > 0 && seen > 0; fillMat.uniforms.o.value = seen; for (const c of curves) c.material.uniforms.o.value = seen;
      const mark = ease(0.1, 0.15, p) * (1 - ease(0.44, 0.47, p)); ring.visible = mark > 0; ring.material.uniforms.o.value = mark; scene.fog.density = 0.0035 + 0.012 * ease(0.1, 0.2, p) * (1 - ease(0.42, 0.47, p));
      g.visible = inside; const clear = ease(0.455, 0.51, p); solid.setMatrixAt(0, mA.compose(vA.set((LB * (cut - 1)) / 2, 0, 0), none, vB.set(LB * cut, HB, WB))); solid.instanceMatrix.needsUpdate = true; solid.material.depthWrite = !clear; solid.material.opacity = 1 - 0.72 * clear;
      outline.position.set((LB * (cut - 1)) / 2, 0, 0); outline.scale.set(LB * cut, HB, WB); outline.material.uniforms.o.value = 0.95;
      cutPlane.constant = bm.x + at0 + Math.max(0, cut - 0.98) * 40; /* uncut: past the face, where the bars turn down into the support */ newPlane.constant = cutPlane.constant + OUT * (1 - fresh); // new bars wait outside and are pushed into the cut face
      for (const b of cage.bars) { const s = isNew(b.userData.set); b.position.x = s ? OUT * (1 - fresh) : 0; b.visible = clear > 0 && (!s || fresh > 0); b.material.opacity = clear * (s ? ease(0, 0.12, fresh) : 1); }
      section.visible = sect > 0; section.position.x = at0;
      if (section.visible) {
        for (const e of ends) { e.dot.visible = !e.fresh || fresh > 0.02; e.dot.position.x = 0.004 + (e.fresh ? OUT * (1 - fresh) : 0); }
        for (const { e, a } of pulls) { a.position.set(e.at.x + 0.36 * sect, e.at.y, e.at.z); a.userData.set(e.fresh ? 0.36 * mended : 0.36 * sect); if (e.fresh) a.position.x = 0.004 + 0.36 * mended; }
        press.visible = squeezed; press.position.set((DEEP * sect) / 2 + 0.004, HB / 2 - x / 2, 0); press.scale.set(DEEP * sect, x, WB); for (const q of pushes) { q.a.position.set((squeezed ? DEEP * sect : 0) + 0.004, squeezed ? HB / 2 - x / 2 : above, q.z); q.a.userData.set(0.2 * sect); }
        verdict[0].material.uniforms.o.value = sect * (1 - mended); verdict[1].material.uniforms.o.value = sect * mended;
      }
      let k = 0; while (k < stops.length - 2 && p > stops[k + 1][0]) k++; const [p0, e0, l0, s0] = stops[k], [p1, e1, l1, s1] = stops[k + 1], u = ease(p0, p1, p); eye.lerpVectors(e0, e1, u); look.lerpVectors(l0, l1, u);
      const reach = Math.tan((cam.fov * Math.PI) / 360) * eye.distanceTo(look); cam.position.copy(eye); cam.lookAt(look); cam.updateMatrixWorld(); // the picture goes aside to leave the card its place: the whole camera moves, so that nothing is distorted
      vA.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(reach * cam.aspect * (s0[0] + (s1[0] - s0[0]) * u)); vB.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(-reach * (s0[1] + (s1[1] - s0[1]) * u)); eye.add(vA).add(vB); look.add(vA).add(vB);
      cam.position.copy(eye); cam.position.x += lean.x * reach * 0.12; cam.position.y -= lean.y * reach * 0.07; cam.lookAt(look); cam.updateMatrixWorld();
      sun.target.position.copy(foot); sun.position.copy(foot).add(SUN);
      notes(0.12 * ease(0.845, 0.915, p)); dims.material.uniforms.o.value = ease(0.92, 0.96, p); dims.visible = p > 0.92;
      const top = HB / 2 + TALL; name.at.copy(bm).add(V(0, HB / 2 + 0.25, 0)); say(name, vi`<b>Dầm ${pick.name}</b>300×600 · nhịp 8,7 m`, ease(0.13, 0.17, p) * (1 - ease(0.24, 0.27, p)));
      const said = ease(0.33, 0.37, p) * (1 - ease(0.42, 0.45, p)); hogs.forEach((h, j) => { h.at.copy(bm).add(V(((j ? 1 : -1) * full.x) / 2, top, 0)); say(h, `<b>−${NEED.M}</b>`, said); }); sag.at.copy(bm).add(V(0, HB / 2 - TALL, 0)); say(sag, `<b>+${NEED.M}</b>kN·m`, said);
      zone.at.copy(bm).add(V(at0 + DEEP, HB / 2 - (close ? 0 : x / 2), close ? 0 : -WB / 2)); say(zone, squeezed ? vi`<b>Bê tông nén</b>x = ${Math.round(x / M)} mm` : vi('<b>Thép trên</b>chịu nén'), ease(0.54, 0.56, p) * (1 - ease(0.785, 0.8, p)));
      const e = ends.find((n) => n.low && !n.fresh); pull.at.copy(bm).add(V(at0 + 0.36, e.at.y, close ? 0 : -WB / 2 + 0.05)); say(pull, vi`<b>Thép kéo</b>${mended > 0.5 ? '3Ø20 + 2Ø20' : '3Ø20'}`, ease(0.54, 0.56, p) * (1 - ease(0.785, 0.8, p)));
      length.at.copy(bm).add(V(0, yDim, WB / 2)); say(length, `${String(Math.round(X1 - X0)).replace(/\B(?=(\d{3})+$)/g, ' ')}`, ease(0.94, 0.97, p));
      kit.draw(main);
    }
    // Drawn only while something moves: at rest, and below the story, the page costs nothing.
    const tick = (now) => {
      if (stopped) return; raf = requestAnimationFrame(tick); if (!within()) { before = 0; return; } size(); began ||= now - (grown ? 9000 : 0); const t = calm ? 9 : (now - began) / 1000, dt = Math.min(100, before ? now - before : 16), f = calm ? 1 : 1 - Math.exp(-dt * 0.0052), to = goal(); before = now;
      cur += (to - cur) * f; if (Math.abs(to - cur) < 0.0002) cur = to; for (const a of ['x', 'y']) { lean[a] += ((calm ? 0 : mouse[a]) - lean[a]) * f; if (Math.abs(mouse[a] - lean[a]) < 0.002) lean[a] = mouse[a]; }
      const moving = cur !== to || t < 2.8, state = [cur, lean.x, lean.y, Math.min(t, 2.8), view.w, view.h, slow && moving].join(); if (state === last) { times = []; return; } last = state; main = slow && moving ? plain : fine; draw(cur, t);
      if (moving) times.push(dt); if (times.length > 45) { times.sort((a, b) => a - b); if (times[22] > 26) slow = true; times = []; }
    };
    const move = (e) => { if (e.pointerType === 'mouse') mouse = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; }, turned = () => { if (narrow() !== small || (!small && stage.clientHeight < 520) !== lying) { live.stop(); live = null; start(); } }, away = (e) => { e.preventDefault(); live?.stop(); live = null; lost(); };
    scroller.addEventListener('pointermove', move); addEventListener('resize', turned); canvas.addEventListener('webglcontextlost', away);
    const stop = () => { stopped = true; cancelAnimationFrame(raf); scroller.removeEventListener('pointermove', move); removeEventListener('resize', turned); canvas.removeEventListener('webglcontextlost', away); kit.dispose(); page.remove(); canvas.remove(); };
    try {
      size(); boxes.visible = g.visible = section.visible = diagram.visible = true; cam.position.copy(stops[6][1]); cam.lookAt(stops[6][2]); solid.setMatrixAt(0, mA.identity()); for (const m of [plain, fine]) kit.draw(m); // every material is made ready before the first picture
      if (kit.R.getContext().isContextLost()) throw new Error('no WebGL'); raf = requestAnimationFrame(tick);
    } catch (e) { stop(); throw e; }
    return { stop, get place() { return cur; } };
  }
  function start(grown) { try { live = build(grown); } catch (e) { console.warn('tale:', e.message); lost(); } }
  live = build();
  return { stop() { live?.stop(); live = null; }, repaint() { if (!live) return; live.stop(); live = null; start(true); }, go(i) { scroller.scrollTo({ top: tale.offsetTop + STOPS[i] * (tale.offsetHeight - stage.clientHeight), behavior: calm ? 'auto' : 'smooth' }); }, get place() { return live?.place; } };
}
