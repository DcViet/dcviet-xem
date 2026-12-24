// 3D picture of the beams (Three.js). Pure drawing: positions and sections come from dcviet (beam__geometry); colours follow the same
// check state as the map. Nothing here calculates engineering values.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { buildCage, setText } from './cage3d.js';
import { TINT, CURVE, fmt } from './forces.js';
import { tone, tinted, isLight } from './theme.js';

const COLORS = tinted({ passed: 0x32f0a4, failed: 0xff5468, stale: 0xffb340, incomplete: 0xffb340, notcalculated: 0x8fa0ba, plain: 0x5b9bd5 }); // plain: this reader is not given the check results
const M = 0.001; // mm -> m (scene unit). ETABS is Z-up, three.js Y-up: (x, y, z) -> (x, z, -y).
const toScene = (x, y, z) => new THREE.Vector3(x * M, z * M, -y * M);

export function createView3d(host, { onPick, onHover }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 2000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  // Slow drift until the engineer touches the model: a showcase, stops for good at the first drag / wheel.
  controls.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; controls.autoRotateSpeed = 0.55;
  controls.addEventListener('start', () => { controls.autoRotate = false; });
  scene.fog = new THREE.FogExp2(0x070a10, 0.006);
  const sky = new THREE.HemisphereLight(0x9fc0ff, 0x0a0f18, 0.9); scene.add(sky);
  const sun = new THREE.DirectionalLight(0xbfd6ff, 1.1); sun.position.set(30, 60, 20); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xa78bfa, 0.8); rim.position.set(-40, 25, -30); scene.add(rim);
  /** The haze and the lights of the light or dark page; what is drawn takes its colours when it is built. */
  function relight() { scene.fog.color.setHex(tone(0x070a10)); sky.groundColor.setHex(tone(0x0a0f18)); sky.color.setHex(isLight() ? 0xffffff : 0x9fc0ff); sky.intensity = isLight() ? 1.6 : 0.9; rim.intensity = isLight() ? 0.3 : 0.8; }
  relight();

  const root = new THREE.Group(), detail = new THREE.Group(), forces = new THREE.Group(); scene.add(root, detail, forces);
  let curtains = [], labels = [];
  let cages = [], barHover = null, glide = null, lit = null, home = null;
  const show = { concrete: 'soft', Top: true, Bottom: true, Side: true, ClosedTie: true, CrossTie: true };
  let parts = [], quietBeams = false, pickedPart = null;
  let picks = [], hovered = null, selectedKey = null, framed = null, running = false, raf = 0;
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();

  const dispose = (g) => { g.traverse((o) => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); o.isInstancedMesh && o.dispose(); }); g.clear(); };
  function clear() { dispose(root); picks = []; parts = []; hovered = null; }

  function beamMesh(b, story, faded) {
    const s = toScene(b.StartX, b.StartY, b.StartZ), e = toScene(b.EndX, b.EndY, b.EndZ);
    const dir = e.clone().sub(s), len = dir.length();
    if (len < 1e-6) return null;
    const h = b.Height * M, w = b.Width * M;
    const state = String(typeof b.Overall === 'string' ? b.Overall : ['notcalculated', 'incomplete', 'passed', 'failed', 'stale'][b.Overall]).toLowerCase();
    const color = COLORS[state] ?? COLORS.notcalculated;
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25, emissive: color, emissiveIntensity: faded ? 0.04 : 0.28, transparent: true, opacity: faded ? 0.18 : 0.96 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), mat);
    // Vertical position by the ETABS cardinal point; without it the line is taken as top centre (ETABS default). Horizontal offsets and end offsets are not applied. Not verified against a real model.
    const cp = b.CardinalPoint, up = cp >= 1 && cp <= 3 ? h / 2 : (cp >= 4 && cp <= 6) || cp === 10 || cp === 11 ? 0 : -h / 2;
    mesh.position.copy(s.clone().add(e).multiplyScalar(0.5)).add(new THREE.Vector3(0, up, 0));
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.normalize());
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: tone(0xdff4ff), transparent: true, opacity: faded ? 0.1 : 0.4 }));
    mesh.add(edges);
    mesh.userData = { a: s, b: e, story, code: b.Code, section: `${b.Width}×${b.Height}`, state, baseColor: color, faded };
    return mesh;
  }

  function slabMesh(slab, z, faded, own) {
    const pts = String(slab.Corners || '').split('|').map((p) => p.split(';').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));
    if (pts.length < 3) return null;
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * M, y * M)));
    (slab.Openings || []).forEach((o) => {
      const hp = String(o).split('|').map((p) => p.split(';').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));
      if (hp.length >= 3) shape.holes.push(new THREE.Path(hp.map(([x, y]) => new THREE.Vector2(x * M, y * M))));
    });
    const t = Math.max(0.05, (slab.ThicknessMm || 150) * M);
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color: own ? own.color : tone(0x4f78b8), emissive: own ? own.color : tone(0x1a3a70), emissiveIntensity: own ? 0.22 : 0.5, transparent: true, opacity: faded ? 0.05 : own ? (own.off ? 0.06 : 0.62) : 0.18, depthWrite: !!own && !own.off, side: THREE.DoubleSide }));
    if (own && !own.off) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: tone(0xdff4ff), transparent: true, opacity: 0.35 })));
    mesh.rotation.x = -Math.PI / 2; // plan (x, y) -> scene (x, -z)
    mesh.position.y = z * M - t;    // slab top at the story level
    return mesh;
  }

  function verticalMesh(v, faded, own) {
    const mat = new THREE.MeshStandardMaterial({ color: own ? own.color : v.Kind === 'Wall' ? tone(0xb4c2d8) : tone(0xc7d4e8), roughness: 0.5, metalness: 0.2, transparent: true, opacity: faded ? 0.1 : own?.off ? 0.12 : own ? 0.95 : 0.82 });
    const height = Math.max(0.01, (v.TopZ - v.BottomZ) * M); let mesh;
    if (v.Kind === 'Wall') {
      const a = toScene(v.StartX, v.StartY, 0), c = toScene(v.EndX, v.EndY, 0), len = a.distanceTo(c); if (len < 1e-6) return null;
      mesh = new THREE.Mesh(new THREE.BoxGeometry(len, height, Math.max(0.05, v.Thickness * M)), mat);
      mesh.position.set((a.x + c.x) / 2, (v.BottomZ + v.TopZ) / 2 * M, (a.z + c.z) / 2);
      mesh.rotation.y = Math.atan2(-(c.z - a.z), c.x - a.x);
    } else {
      mesh = new THREE.Mesh(v.Shape === 'Circular' ? new THREE.CylinderGeometry(v.Depth * M / 2, v.Depth * M / 2, height, 24) : new THREE.BoxGeometry(v.Depth * M, height, v.Width * M), mat);
      mesh.position.set(v.CenterX * M, (v.BottomZ + v.TopZ) / 2 * M, -v.CenterY * M);
      mesh.rotation.y = (v.Rotation || 0) * Math.PI / 180; // plan rotation, counter-clockwise seen from above
    }
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: tone(0xdff4ff), transparent: true, opacity: faded ? 0.06 : 0.28 })));
    return mesh;
  }

  /** stories: [{ name, elevation, beams, slabs, verticals }]; paint: { mode: 'vert' | 'slab', of(part) → { color, off } } when the columns and walls, or the slabs, of the story are in front. */
  function setData(stories, activeStory, paint) {
    clear(); quietBeams = !!paint;
    const own = (mode, x, faded) => (!faded && paint?.mode === mode ? paint.of(x) : null), take = (m, mode, i, faded) => { if (!m) return null; root.add(m); if (!faded) { m.userData.part = { mode, i }; parts.push(m); } return m; };
    const box = new THREE.Box3(), active = new THREE.Box3(); // the whole model, and the story shown
    for (const st of stories) {
      const faded = !!activeStory && st.name !== activeStory;
      for (const b of st.beams || []) { const m = beamMesh(b, st.name, faded); if (m) { root.add(m); picks.push(m); box.expandByObject(m); if (!faded) active.expandByObject(m); } }
      (st.verticals || []).forEach((v, i) => { const m = take(verticalMesh(v, faded, own('vert', v, faded)), 'vert', i, faded); if (m) { box.expandByObject(m); if (!faded) active.expandByObject(m); } });
      (st.slabs || []).forEach((sl, i) => { const m = take(slabMesh(sl, sl.ElevationMm ?? st.elevation ?? 0, faded, own('slab', sl, faded)), 'slab', i, faded); if (m && !(st.beams || []).length) { box.expandByObject(m); active.expandByObject(m); } });
    }
    if (!box.isEmpty()) {
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const grid = new THREE.GridHelper(Math.max(size.x, size.z) * 1.6 + 10, 40, tone(0x3f6f9c), tone(0x1b2a40));
      grid.position.set(c.x, box.min.y - 0.01, c.z); root.add(grid);
      if (framed !== activeStory) { const near = active.isEmpty() ? box : active; frame(near.getCenter(new THREE.Vector3()), near.getSize(new THREE.Vector3())); framed = activeStory; }
    }
    root.traverse((o) => { if (o.material) o.material.userData.opacity = o.material.opacity; });
    applySelection();
  }

  function frame(c, size) {
    const r = Math.max(size.x, size.y, size.z) * 0.78 + 6;
    // The haze follows the size of the building: a fixed one hid a 70 m floor.
    home = { target: c.clone(), pos: new THREE.Vector3(c.x + r * 0.7, c.y + r * 0.85, c.z + r), fog: 0.28 / r };
    if (cages.length) return; // the bars of a beam are in view: the camera stays on them
    glide = null; scene.fog.density = home.fog; camera.position.copy(home.pos); controls.target.copy(home.target); controls.update();
  }

  // ---- the bars of the picked beam(s) ----
  /** list: [{ story, geo: beam__geometry line, line: beam__rebar-model line }] or empty; focusOn: codes the camera glides to, null = the camera stays. */
  function setDetail(list, focusOn) {
    const had = cages.length > 0;
    dispose(detail); cages = []; barHover = null; lit = null;
    const box = new THREE.Box3();
    let along = null;
    for (const d of list || []) {
      const s = toScene(d.geo.StartX, d.geo.StartY, d.geo.StartZ), e = toScene(d.geo.EndX, d.geo.EndY, d.geo.EndZ), u = e.clone().sub(s), body = beamMesh(d.geo, d.story, false);
      if (!body) continue;
      u.normalize();
      const right = new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, u);
      const cage = buildCage(d.line);
      cage.group.position.copy(body.position); cage.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, up, right));
      if (!focusOn || focusOn.has(d.geo.Code)) { box.expandByObject(body); along = along || u; }
      body.geometry.dispose(); body.material.dispose();
      cage.key = d.story + '\u0000' + d.geo.Code; cage.story = d.story; cage.code = d.geo.Code;
      detail.add(cage.group); cages.push(cage);
    }
    applyShow(); applySelection();
    if (cages.length && focusOn && along) {
      const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), long = Math.hypot(size.x, size.z), half = Math.tan((camera.fov * Math.PI) / 360);
      const dist = Math.max(long / 2 / (half * camera.aspect) + 0.3, size.y / half) * 1.22;
      // From the side the eye is already on, a little above and towards one end, so the stirrups are seen as loops.
      const out = new THREE.Vector3(-along.z, 0, along.x); if (out.dot(camera.position.clone().sub(c)) < 0) out.negate();
      const eye = out.multiplyScalar(0.8).add(new THREE.Vector3(0, 0.42, 0)).addScaledVector(along, -0.42).normalize();
      flyTo(c.clone().addScaledVector(eye, dist), c, 0.1 / dist);
    } else if (!cages.length && had && home) flyTo(home.pos, home.target, home.fog);
  }
  // ---- force diagrams: curtains in the vertical plane of each beam (dcviet's 3D view, PDO-R38): ordinate = value × k, drawn down for a positive value, so M < 0 stands above the beam. ----
  /** list: [{ story, geo: beam__geometry line, d: diagramOf(...), k: metres per unit }] or empty. */
  function setForces(list) {
    forces.traverse((o) => o.material?.map?.dispose()); dispose(forces); curtains = []; labels = [];
    const areas = {}, curve = [];
    for (const { story, geo, d, k } of list || []) {
      const body = beamMesh(geo, story, false); if (!body) continue;
      const { a, b } = body.userData, u = b.clone().sub(a), len = u.length(), lift = body.position.clone().sub(a.clone().add(b).multiplyScalar(0.5)); u.normalize();
      body.geometry.dispose(); body.material.dispose();
      const at = (s, v) => a.clone().add(lift).addScaledVector(u, (s / d.L) * len).add(new THREE.Vector3(0, -v * k, 0));
      for (const p of d.pieces) {
        const out = areas[p.state] = areas[p.state] || [];
        for (let i = 1; i < p.pts.length; i++) { const [s0, v0] = p.pts[i - 1], [s1, v1] = p.pts[i], q = [at(s0, 0), at(s1, 0), at(s1, v1), at(s0, v0)]; for (const j of [0, 1, 2, 0, 2, 3]) out.push(q[j].x, q[j].y, q[j].z); }
      }
      for (const v of [d.hi, d.lo]) for (let i = 1; i < d.s.length; i++) { const p = at(d.s[i - 1], v[i - 1]), q = at(d.s[i], v[i]); curve.push(p.x, p.y, p.z, q.x, q.y, q.z); }
      // An unseen sheet as high as the diagram: what the mouse meets, so that a value can be read anywhere on it.
      const hi = Math.max(0, ...d.hi), lo = Math.min(0, ...d.lo), sheet = new THREE.Mesh(new THREE.PlaneGeometry(len, Math.max(0.05, (hi - lo) * k)), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      sheet.position.copy(at(d.L / 2, (hi + lo) / 2)); sheet.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(u.x, 0, u.z).normalize()); sheet.visible = false; sheet.updateMatrixWorld();
      sheet.userData = { a, b, story, code: geo.Code, section: `${geo.Width}×${geo.Height}`, state: body.userData.state }; forces.add(sheet); curtains.push(sheet);
      for (const [s, v] of d.tops) labels.push({ v, text: fmt(v), pos: at(s, v), a, b, sign: Math.sign(v), inward: s < d.L * 0.12 ? 1 : s > d.L * 0.88 ? -1 : 0 });
    }
    for (const state in areas) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(areas[state], 3));
      forces.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: TINT[state], transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })));
    }
    if (curve.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(curve, 3)); forces.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: tone(CURVE), transparent: true, opacity: 0.95 }))); }
    labels.sort((p, q) => Math.abs(q.v) - Math.abs(p.v));
    for (const l of labels) {
      const cv = document.createElement('canvas'), x = cv.getContext('2d'), font = '700 26px "JetBrains Mono","Cascadia Mono",Consolas,monospace'; x.font = font;
      cv.width = Math.ceil(x.measureText(l.text).width) + 12; cv.height = 36; x.font = font; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = tone('#070b12'); x.strokeText(l.text, 6, 19); x.fillStyle = tone('#ffffff'); x.fillText(l.text, 6, 19);
      l.w = cv.width / 2; l.h = cv.height / 2;
      const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
      l.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, sizeAttenuation: false, depthTest: false, fog: false })); l.sprite.position.copy(l.pos); l.sprite.renderOrder = 5; l.sprite.center.set(0.5, l.sign > 0 ? 1.1 : -0.1); forces.add(l.sprite);
    }
    applySelection();
  }
  const seen = new THREE.Vector3();
  /** The values keep one size on the screen; the largest first, one that would stand on another or is wider than its beam looks waits for a closer view. */
  function placeLabels() {
    if (!labels.length) return;
    const w = host.clientWidth, h = host.clientHeight, unit = (2 * Math.tan((camera.fov * Math.PI) / 360)) / h, taken = [];
    const px = (p) => { seen.copy(p).project(camera); return [((seen.x + 1) / 2) * w, ((1 - seen.y) / 2) * h, seen.z]; };
    for (const l of labels) {
      const [x, y, z] = px(l.pos), [ax, ay] = px(l.a), [bx, by] = px(l.b), top = l.sign > 0 ? y : y - l.h, side = l.inward * Math.sign(bx - ax), x0 = side ? (side > 0 ? x : x - l.w) : x - l.w / 2, box = [x0, top, x0 + l.w, top + l.h]; // at a support each span keeps its value on its own side
      const ok = z < 1 && Math.hypot(bx - ax, by - ay) > l.w * 1.05 && taken.every((o) => box[0] > o[2] || box[2] < o[0] || box[1] > o[3] || box[3] < o[1]);
      l.sprite.visible = ok; if (ok) { taken.push(box); l.sprite.center.x = side ? (side > 0 ? 0 : 1) : 0.5; l.sprite.scale.set(l.w * unit, l.h * unit, 1); }
    }
  }

  function flyTo(pos, target, fog) {
    controls.autoRotate = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { camera.position.copy(pos); controls.target.copy(target); scene.fog.density = fog; glide = null; return; }
    glide = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), f0: scene.fog.density, pos: pos.clone(), target: target.clone(), fog };
  }
  controls.addEventListener('start', () => { glide = null; });
  function step() {
    if (!glide) return;
    const k = Math.min(1, (performance.now() - glide.t0) / 900), e = 1 - Math.pow(1 - k, 3);
    camera.position.lerpVectors(glide.p0, glide.pos, e); controls.target.lerpVectors(glide.q0, glide.target, e); scene.fog.density = glide.f0 + (glide.fog - glide.f0) * e;
    if (k === 1) glide = null;
  }
  function applyShow() {
    for (const c of cages) {
      c.concrete.visible = show.concrete === 'soft'; c.edges.visible = show.concrete !== 'none';
      for (const b of c.bars) b.visible = show[b.userData.role] !== false;
    }
  }
  function setShow(next) { Object.assign(show, next); applyShow(); }
  /** Lights the bars of one mark of one beam (a row of the bar list, or the bar under the mouse); null = none. */
  function light(code, mark) {
    const key = code == null ? null : code + '\u0000' + mark; if (key === lit) return; lit = key;
    for (const c of cages) for (const b of c.bars) {
      const on = key === c.code + '\u0000' + b.userData.set.Mark;
      b.material.emissiveIntensity = on ? 1.1 : key ? 0.1 : 0.42;
    }
  }

  function applySelection() {
    const drawn = new Set(cages.map((c) => c.key)), quiet = cages.length > 0;
    // With bars in view the rest of the building steps back; the box of a beam gives its place to its own concrete.
    for (const o of root.children) o.traverse((m) => { if (m.material) { if (m.isGridHelper) m.material.transparent = true; m.material.opacity = (m.material.userData.opacity ?? 1) * (quiet ? (m.isGridHelper ? 0.3 : 0.13) : curtains.length && !m.isGridHelper ? 0.42 : 1); } });
    for (const m of picks) {
      m.visible = !drawn.has(m.userData.story + '\u0000' + m.userData.code); m.material.depthWrite = !quiet;
      const on = selectedKey && selectedKey === m.userData.story + '\u0000' + m.userData.code;
      if (m.userData.faded) continue;
      if (quietBeams) m.material.opacity *= 0.3;
      const own = curtains.length || quietBeams ? tone(0x5f7596) : m.userData.baseColor; // beside the diagrams, which carry the check, the beam itself is neutral (as on the plan)
      m.material.color.setHex(own); m.material.emissive?.setHex(on ? (isLight() ? 0x00a3c7 : 0xffffff) : own);
      m.material.emissiveIntensity = on ? 0.7 : 0.28;
    }
    for (const m of parts) {
      const on = pickedPart && pickedPart.mode === m.userData.part.mode && pickedPart.i === m.userData.part.i, mat = m.material, was = mat.userData; was.emissive ??= mat.emissive.getHex(); was.glow ??= mat.emissiveIntensity;
      mat.emissive.setHex(on ? tone(0x7df3ff) : was.emissive); mat.emissiveIntensity = on ? 0.75 : was.glow; if (on && !quiet) mat.opacity = Math.max(mat.opacity, 0.7);
    }
  }
  function select(story, code, part = null) { pickedPart = part; selectedKey = story != null && code != null ? story + '\u0000' + code : null; applySelection(); }

  function aim(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
  }
  function pick() {
    const beam = ray.intersectObjects(picks, false)[0], sheet = curtains.length ? ray.intersectObjects(curtains, false)[0] : null, hit = sheet && (!beam || beam.object.userData.faded || sheet.distance < beam.distance) ? sheet : beam;
    // With the bars of a beam in view everything else is far background: a click there leaves the bars. Otherwise a wall in front of the beam is taken, and a slab only where no beam or wall is.
    if (!cages.length && !curtains.length) {
      const seen = ray.intersectObjects(parts.filter((m) => m.material.opacity > 0.1), false), wall = seen.find((h) => h.object.userData.part.mode === 'vert'), slab = seen.find((h) => h.object.userData.part.mode === 'slab');
      const near = hit && !hit.object.userData.faded && !quietBeams ? hit.distance : Infinity;
      if (wall && wall.distance < near) return !slab || !quietBeams || wall.distance <= slab.distance ? wall.object : slab.object;
      if (slab && near === Infinity) return slab.object;
    }
    if (!hit) return null;
    const { a, b } = hit.object.userData; if (a) hit.object.userData.along = Math.min(1, Math.max(0, hit.point.clone().sub(a).dot(b.clone().sub(a)) / b.distanceToSquared(a)));
    return hit.object;
  }
  /** The bar under the mouse; the concrete is see-through, so a bar is taken before the box around it. */
  function pickBar() {
    if (!cages.length) return null;
    const hit = ray.intersectObjects(cages.flatMap((c) => c.bars.filter((b) => b.visible)), false)[0];
    return hit ? { bar: hit.object, cage: cages.find((c) => c.bars.includes(hit.object)) } : null;
  }
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
    aim(e);
    let b = pickBar();
    // A finger is wider than a bar: look a little around the point too, nearest first.
    if (!b && e.pointerType === 'touch' && cages.length) for (const [r, n] of [[6, 6], [13, 10]]) for (let i = 0; i < n && !b; i++) {
      aim({ clientX: e.clientX + r * Math.cos((i / n) * 2 * Math.PI), clientY: e.clientY + r * Math.sin((i / n) * 2 * Math.PI) }); b = pickBar();
    }
    if (!b) aim(e);
    const m = b ? { userData: b.cage } : pick();
    // No hovering with a finger: a tap on a bar of the picked beam says what it is.
    if (e.pointerType === 'touch') {
      light(null); onHover?.(null);
      if (b && selectedKey === b.cage.key) { light(b.cage.code, b.bar.userData.set.Mark); return onHover?.({ text: setText(b.bar.userData.set), x: e.clientX, y: e.clientY }); }
    }
    onPick?.(m ? { story: m.userData.story, code: m.userData.code, part: m.userData.part } : null);
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.buttons || e.pointerType === 'touch') return; // turning the model: nothing to read under the mouse
    aim(e);
    const b = pickBar();
    if (b) {
      barHover = b.bar; hovered = null; renderer.domElement.style.cursor = 'pointer'; light(b.cage.code, b.bar.userData.set.Mark);
      return onHover?.({ text: setText(b.bar.userData.set), x: e.clientX, y: e.clientY });
    }
    if (barHover) { barHover = null; light(null); onHover?.(null); }
    const m = pick();
    renderer.domElement.style.cursor = m ? 'pointer' : 'grab';
    if (m !== hovered) { hovered = m; onHover?.(m ? { ...m.userData, x: e.clientX, y: e.clientY } : null); }
    else if (m) onHover?.({ ...m.userData, x: e.clientX, y: e.clientY });
  });
  renderer.domElement.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    hovered = null; if (barHover) { barHover = null; light(null); } onHover?.(null); });

  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  function loop() { if (!running) return; step(); controls.update(); placeLabels(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); }
  return {
    setData, select, resize, relight, setDetail, setForces, setShow, light,
    reframe() { framed = false; },
    start() { if (!running) { running = true; resize(); loop(); } },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
