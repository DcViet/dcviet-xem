// The concrete and the bars of one beam (beam__rebar-model), drawn at their real size. Pure drawing: every line, bend, hook and place is dcviet's own.
// Frame of the data, mm: X from end I to end J, Y to the right looking from I to J, Z up from the top face. Local scene axes: x = X, y = Z, z = Y.
import { POINT, vi } from './lang.js';
import * as THREE from 'three';
import { isLight, tone, tinted } from './theme.js';
import { bender } from './curves.js';
import { runsOf, sideOf } from './steps.js';

export const ROLES = tinted({
  Top: { vn: vi('Thép trên'), color: 0x5aa9ff }, Bottom: { vn: vi('Thép dưới'), color: 0xff9a4a }, Side: { vn: vi('Thép giữa'), color: 0xb6dd4e },
  ClosedTie: { vn: vi('Đai'), color: 0xc9d3e4 }, CrossTie: { vn: vi('Đai C'), color: 0xc08bff },
});
const M = 0.001, SIDES = 8;

/** A tube round a line of points: a ring at each point, turned as little as possible from the one before, and a flat cap at both ends. */
export function tube(points, radius) {
  const p = points.filter((q, i) => i === 0 || q.distanceToSquared(points[i - 1]) > 1e-10), n = p.length;
  if (n < 2) return null;
  const pos = [], nor = [], idx = [], side = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3();
  const dir = (i) => new THREE.Vector3().subVectors(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)]).normalize();
  let t = new THREE.Vector3().subVectors(p[1], p[0]).normalize();
  side.set(Math.abs(t.x) < 0.9 ? 1 : 0, Math.abs(t.x) < 0.9 ? 0 : 1, 0).cross(t).normalize();
  for (let i = 0; i < n; i++) {
    t = i === 0 ? t : i === n - 1 ? new THREE.Vector3().subVectors(p[n - 1], p[n - 2]).normalize() : dir(i);
    side.addScaledVector(t, -side.dot(t)).normalize(); up.crossVectors(t, side);
    for (let k = 0; k < SIDES; k++) {
      const a = (k / SIDES) * Math.PI * 2; v.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      pos.push(p[i].x + v.x * radius, p[i].y + v.y * radius, p[i].z + v.z * radius); nor.push(v.x, v.y, v.z);
      if (i > 0) { const c = i * SIDES + k, d = i * SIDES + ((k + 1) % SIDES); idx.push(c - SIDES, c, d - SIDES, c, d, d - SIDES); }
    }
  }
  for (let k = 1; k < SIDES - 1; k++) { const e = (n - 1) * SIDES; idx.push(0, k, k + 1, e, e + k + 1, e + k); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

/** A box from x0 to x1 (across y0…y1, up z0…z1) that follows an arc, in steps of about 3°: its faces and the lines of its edges. at(x, y): the place in the plan, { x, y }; everything in one unit. */
export function bentBox(x0, x1, y0, y1, z0, z1, angle, at) {
  const n = Math.max(1, Math.ceil(Math.abs(angle) / 0.052)), pos = [], line = [], put = (to, ...q) => q.forEach((p) => to.push(...p));
  const ring = Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n, a = at(x, y0), b = at(x, y1); return [[a.x, z0, a.y], [b.x, z0, b.y], [b.x, z1, b.y], [a.x, z1, a.y]]; });
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, [p, q] = [ring[i], ring[i + 1]]; put(pos, p[k], q[k], q[j], p[k], q[j], p[j]); put(line, p[k], q[k]); }
  for (const [r, back] of [[ring[0], false], [ring[n], true]]) { put(pos, ...(back ? [r[0], r[2], r[1], r[0], r[3], r[2]] : [r[0], r[1], r[2], r[0], r[2], r[3]])); for (let k = 0; k < 4; k++) put(line, r[k], r[(k + 1) % 4]); }
  const made = (list) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); return g; }, body = made(pos); body.computeVertexNormals();
  return { body, edges: made(line) };
}
/** Several tubes as one geometry: bars side by side on an arc have each a length of their own, so one shape cannot stand for all of them. */
function together(list) {
  const pos = [], nor = [], idx = []; for (const g of list) { const from = pos.length / 3; for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); for (const v of g.index.array) idx.push(from + v); g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx); return out;
}

/** Boxes of the same section one after the other are one piece of concrete: no seam is drawn where only the region of the design changes. */
export function join(list) {
  const out = [];
  for (const b of [...list].sort((p, q) => p.X0 - q.X0)) {
    const a = out[out.length - 1];
    if (a && Math.abs(a.X1 - b.X0) < 1 && ['Y0', 'Y1', 'Z0', 'Z1'].every((k) => Math.abs(a[k] - b[k]) < 0.5)) a.X1 = b.X1; else out.push({ ...b });
  }
  return out;
}

/** "a100", and "(thực 91,7)" when the stirrups stand closer than the spacing entered. */
export const spacingText = (s) => (s.Spacing ? '-a' + Math.round(s.Spacing) + (s.ActualSpacing && Math.abs(s.ActualSpacing - s.Spacing) > 0.5 ? vi` (thực ${String(s.ActualSpacing).replace('.', POINT)})` : '') : '');

/** One geometry for a list of boxes, moved by (-cx, -cz, -cy) and brought to metres: x along the beam, y up, z across. */
export function solidOf(boxes, cx, cy, cz, M = 0.001) {
  const pos = [], nor = [];
  for (const run of runsOf(boxes)) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(sideOf(run).map(([x, z]) => new THREE.Vector2((x - cx) * M, (z - cz) * M))), { depth: (run[0].Y1 - run[0].Y0) * M, bevelEnabled: false }).translate(0, 0, (run[0].Y0 - cy) * M);
    for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); g.dispose();
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return out;
}

/** Group with the concrete boxes and one instanced mesh per set of bars, its origin at the centre of the concrete (as the 3D view of dcviet places the cage on the beam).
 *  curve (a value of curvesOf in curves.js, or its run): the same bars at the same places along the beam, which follows its arc; the origin is then the middle of the chord. on(X): where the beam is at X, and how far it is turned there. */
export function buildCage(line, curve = null) {
  const g = new THREE.Group(), boxes = join(line.Concrete || []);
  const lim = (lo, hi) => (boxes.length ? (Math.min(...boxes.map((b) => b[lo])) + Math.max(...boxes.map((b) => b[hi]))) / 2 : 0);
  const cx = curve ? curve.len / 2 : lim('X0', 'X1'), cy = lim('Y0', 'Y1'), cz = lim('Z0', 'Z1'), bend = curve && bender(curve), rad = curve && curve.angle / curve.len;
  const at = (X, Y) => { const p = bend(X, Y - cy); return { x: (p.x - cx) * M, y: p.y * M }; };
  const concrete = new THREE.Group(), edges = new THREE.Group(), bars = [];
  g.add(concrete, edges);
  // A stepped beam is one body with a stepped side: no wall and no line stands inside it where a face changes level.
  for (const run of bend ? boxes.map((b) => [b]) : runsOf(boxes)) {
    const b = run[0], whole = run.length > 1, bent = bend && bentBox(b.X0, b.X1, b.Y0, b.Y1, (b.Z0 - cz) * M, (b.Z1 - cz) * M, (b.X1 - b.X0) * rad, at), place = bent || whole ? [0, 0, 0] : [((b.X0 + b.X1) / 2 - cx) * M, ((b.Z0 + b.Z1) / 2 - cz) * M, ((b.Y0 + b.Y1) / 2 - cy) * M];
    const geo = bent ? bent.body : whole ? solidOf(run, cx, cy, cz) : new THREE.BoxGeometry((b.X1 - b.X0) * M, (b.Z1 - b.Z0) * M, (b.Y1 - b.Y0) * M);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tone(0x9fb4d0), roughness: 0.9, transparent: true, opacity: 0.13, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.position.set(...place); m.renderOrder = 2; concrete.add(m);
    const e = new THREE.LineSegments(bent ? bent.edges : new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: tone(0xcfe6ff), transparent: true, opacity: 0.45, fog: false }));
    e.position.set(...place); edges.add(e);
  }
  const mat4 = new THREE.Matrix4(), on = (X) => (bend ? { ...at(X, cy), turn: -bend(X).turn } : { x: (X - cx) * M, y: 0, turn: 0 });
  /** The line of a long bar shifted by d across the beam, cut into short steps where it follows the arc. */
  const follow = (path, d) => {
    const out = [], put = (x, y, z) => { const p = at(x, y + d); out.push(new THREE.Vector3(p.x, (z - cz) * M, p.y)); };
    for (let i = 0; i + 2 < path.length; i += 3) { const [x, y, z] = [path[i], path[i + 1], path[i + 2]]; if (i) { const [a, b, c] = [path[i - 3], path[i - 2], path[i - 1]], n = Math.max(1, Math.ceil((Math.abs(x - a) * rad) / 0.052)); for (let k = 1; k < n; k++) put(a + ((x - a) * k) / n, b + ((y - b) * k) / n, c + ((z - c) * k) / n); } put(x, y, z); }
    return out;
  };
  for (const s of line.Sets || []) {
    const tie = s.Role === 'ClosedTie' || s.Role === 'CrossTie', from = bend && tie ? s.Path[0] : cx, pts = []; for (let i = 0; i + 2 < s.Path.length; i += 3) pts.push(new THREE.Vector3((s.Path[i] - from) * M, (s.Path[i + 2] - cz) * M, (s.Path[i + 1] - cy) * M));
    const geo = !bend || tie ? tube(pts, (s.Diameter / 2) * M) : together(s.Shifts.map((d) => tube(follow(s.Path, d), (s.Diameter / 2) * M)).filter(Boolean)); if (!geo?.index?.count) continue;
    const color = (ROLES[s.Role] || ROLES.ClosedTie).color;
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.3, emissive: color, emissiveIntensity: isLight() ? 0.42 : 0.6, fog: false }), bend && !tie ? 1 : s.Shifts.length);
    if (bend && !tie) mesh.setMatrixAt(0, mat4.identity());
    else if (bend) s.Shifts.forEach((d, i) => { const p = on(from + d); mesh.setMatrixAt(i, mat4.makeRotationY(p.turn).setPosition(p.x, 0, p.y)); }); // a stirrup stays flat, square to the arc
    else s.Shifts.forEach((d, i) => mesh.setMatrixAt(i, tie ? mat4.makeTranslation(d * M, 0, 0) : mat4.makeTranslation(0, 0, d * M)));
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    mesh.userData = { set: s, role: s.Role }; bars.push(mesh); g.add(mesh);
  }
  return { group: g, concrete, edges, bars, on, middle: cx }; // middle: the X its origin stands at
}

/** "SH3 · 2Ø22 · thép dưới lớp 1 · dài 6540 mm" / "SH7 · Ø10-a100 · 24 đai": what dcviet says of the set, nothing worked out here but the count of its places. */
export function setText(s) {
  const tie = s.Role === 'ClosedTie' || s.Role === 'CrossTie', n = s.Shifts.length, len = s.CutLength ? vi` · dài ${Math.round(s.CutLength)} mm` : '';
  return tie ? `SH${s.Mark} · Ø${s.Diameter}${spacingText(s)} · ${n} ${ROLES[s.Role].vn.toLowerCase()}${len}`
    : `SH${s.Mark} · ${n}Ø${s.Diameter} · ${(ROLES[s.Role]?.vn || '').toLowerCase()}${s.Layer ? vi(' lớp ') + s.Layer : ''}${len}`;
}
