// The concrete and the bars of one beam (beam__rebar-model), drawn at their real size. Pure drawing: every line, bend, hook and place is dcviet's own.
// Frame of the data, mm: X from end I to end J, Y to the right looking from I to J, Z up from the top face. Local scene axes: x = X, y = Z, z = Y.
import * as THREE from 'three';
import { isLight, tone, tinted } from './theme.js';

export const ROLES = tinted({
  Top: { vn: 'Thép trên', color: 0x5aa9ff }, Bottom: { vn: 'Thép dưới', color: 0xff9a4a }, Side: { vn: 'Thép giữa', color: 0xb6dd4e },
  ClosedTie: { vn: 'Đai', color: 0xc9d3e4 }, CrossTie: { vn: 'Đai C', color: 0xc08bff },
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
export const spacingText = (s) => (s.Spacing ? '-a' + Math.round(s.Spacing) + (s.ActualSpacing && Math.abs(s.ActualSpacing - s.Spacing) > 0.5 ? ` (thực ${String(s.ActualSpacing).replace('.', ',')})` : '') : '');

/** Group with the concrete boxes and one instanced mesh per set of bars, its origin at the centre of the concrete (as the 3D view of dcviet places the cage on the beam). */
export function buildCage(line) {
  const g = new THREE.Group(), boxes = join(line.Concrete || []);
  const lim = (lo, hi) => (boxes.length ? (Math.min(...boxes.map((b) => b[lo])) + Math.max(...boxes.map((b) => b[hi]))) / 2 : 0);
  const cx = lim('X0', 'X1'), cy = lim('Y0', 'Y1'), cz = lim('Z0', 'Z1');
  const concrete = new THREE.Group(), edges = new THREE.Group(), bars = [];
  g.add(concrete, edges);
  for (const b of boxes) {
    const geo = new THREE.BoxGeometry((b.X1 - b.X0) * M, (b.Z1 - b.Z0) * M, (b.Y1 - b.Y0) * M), at = [((b.X0 + b.X1) / 2 - cx) * M, ((b.Z0 + b.Z1) / 2 - cz) * M, ((b.Y0 + b.Y1) / 2 - cy) * M];
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tone(0x9fb4d0), roughness: 0.9, transparent: true, opacity: 0.13, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.position.set(...at); m.renderOrder = 2; concrete.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: tone(0xcfe6ff), transparent: true, opacity: 0.45, fog: false }));
    e.position.set(...at); edges.add(e);
  }
  const mat4 = new THREE.Matrix4();
  for (const s of line.Sets || []) {
    const pts = []; for (let i = 0; i + 2 < s.Path.length; i += 3) pts.push(new THREE.Vector3((s.Path[i] - cx) * M, (s.Path[i + 2] - cz) * M, (s.Path[i + 1] - cy) * M));
    const geo = tube(pts, (s.Diameter / 2) * M); if (!geo) continue;
    const tie = s.Role === 'ClosedTie' || s.Role === 'CrossTie', color = (ROLES[s.Role] || ROLES.ClosedTie).color;
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.3, emissive: color, emissiveIntensity: isLight() ? 0.42 : 0.6, fog: false }), s.Shifts.length);
    s.Shifts.forEach((d, i) => mesh.setMatrixAt(i, tie ? mat4.makeTranslation(d * M, 0, 0) : mat4.makeTranslation(0, 0, d * M)));
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    mesh.userData = { set: s, role: s.Role }; bars.push(mesh); g.add(mesh);
  }
  return { group: g, concrete, edges, bars };
}

/** "SH3 · 2Ø22 · thép dưới lớp 1 · dài 6540 mm" / "SH7 · Ø10-a100 · 24 đai": what dcviet says of the set, nothing worked out here but the count of its places. */
export function setText(s) {
  const tie = s.Role === 'ClosedTie' || s.Role === 'CrossTie', n = s.Shifts.length, len = s.CutLength ? ` · dài ${Math.round(s.CutLength)} mm` : '';
  return tie ? `SH${s.Mark} · Ø${s.Diameter}${spacingText(s)} · ${n} ${ROLES[s.Role].vn.toLowerCase()}${len}`
    : `SH${s.Mark} · ${n}Ø${s.Diameter} · ${(ROLES[s.Role]?.vn || '').toLowerCase()}${s.Layer ? ' lớp ' + s.Layer : ''}${len}`;
}
