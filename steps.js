// Stepped beams (dầm giật cấp): a beam dcviet assembled from pieces whose sections or faces differ (Pieces of beam__geometry). Only read and told here: where a face stands is dcviet's.
import { LOCALE, vi } from './lang.js';

/** The pieces from end I to end J, or null for a beam of one section. */
export const piecesOf = (b) => (b?.Pieces?.length > 1 ? b.Pieces : null);
const r1 = (v) => Math.round(v * 10) / 10, mm = (v) => r1(v).toLocaleString(LOCALE), up = (list) => [...new Set(list)].sort((a, b) => a - b);

/** "250×550/600" as a stepped type is written; "250×550 / 300×600" when the width changes too; "250×600" for an ordinary beam. */
export function sizeOfBeam(b, by = '×') {
  const p = piecesOf(b); if (!p) return `${b.Width}${by}${b.Height}`;
  const wide = up(p.map((v) => r1(v.Width))), deep = (list) => up(list.map((v) => r1(v.Top - v.Bottom))).join('/');
  return wide.map((w) => w + by + deep(p.filter((v) => r1(v.Width) === w))).join(' / ');
}
/** The joints where a face changes level: x from end I, how far the top and the bottom move there (positive = up), the depth before and after, the lower top beside it. */
export function stepsOf(b) {
  return (piecesOf(b) || []).slice(1).map((q, i) => { const p = b.Pieces[i]; return { x: q.From, top: r1(q.Top - p.Top), bottom: r1(q.Bottom - p.Bottom), h0: r1(p.Top - p.Bottom), h1: r1(q.Top - q.Bottom) }; }).filter((s) => Math.abs(s.top) > 1 || Math.abs(s.bottom) > 1);
}
const moved = (v) => (v < 0 ? vi('hạ ') : vi('nâng ')) + mm(Math.abs(v));
/** "h 600 → 550, cách đầu I 2.725 mm: mặt trên hạ 50" */
export const stepText = (s) => vi`h ${mm(s.h0)} → ${mm(s.h1)}, cách đầu I ${mm(Math.round(s.x))} mm: ${s.top === s.bottom ? vi('cả dầm ') + moved(s.top) : [Math.abs(s.top) > 1 && vi('mặt trên ') + moved(s.top), Math.abs(s.bottom) > 1 && vi('mặt dưới ') + moved(s.bottom)].filter(Boolean).join(', ')}`;
export const NOT_CHOSEN = vi('Chưa chọn cách căn các đoạn trong DCFrame: tạm vẽ bằng mặt trên.');

/** Boxes { X0, X1, Y0, Y1, Z0, Z1 } that touch and have the same faces across, gathered: each run is one body with a stepped side, not boxes with walls between them. */
export function runsOf(boxes) {
  const out = []; for (const b of boxes) { const run = out[out.length - 1], a = run?.[run.length - 1]; if (a && Math.abs(a.X1 - b.X0) < 1 && Math.abs(a.Y0 - b.Y0) < 0.5 && Math.abs(a.Y1 - b.Y1) < 0.5) run.push(b); else out.push([b]); }
  return out;
}
/** The side of a run as a closed line of [X, Z]: along the top from I to J, back along the bottom. */
export function sideOf(run) {
  const put = [...run.flatMap((b) => [[b.X0, b.Z1], [b.X1, b.Z1]]), ...[...run].reverse().flatMap((b) => [[b.X1, b.Z0], [b.X0, b.Z0]])];
  return put.filter((p, i) => !i || Math.abs(p[0] - put[i - 1][0]) > 1 || Math.abs(p[1] - put[i - 1][1]) > 0.01);
}
/** The pieces of a beam as boxes in the frame of its bars (Y across, 0 on the axis). */
export const boxesOf = (b) => piecesOf(b).map((p) => ({ X0: p.From, X1: p.To, Y0: -p.Width / 2, Y1: p.Width / 2, Z0: p.Bottom, Z1: p.Top }));

export const isTie = (s) => s.Role === 'ClosedTie' || s.Role === 'CrossTie';
/** The centreline of the first bar of a set as [x, y, z] points. */
export const points = (s) => { const p = []; for (let i = 0; i + 2 < s.Path.length; i += 3) p.push([s.Path[i], s.Path[i + 1], s.Path[i + 2]]); return p; };
/** How a long bar ends at I or J when it is neither anchored in the support nor plainly cut. L, R: the faces of the supports.
 *  { x, hook, foot }: bent at a step of the beam, down or up by hook, then on along the beam by foot. { past }: it runs on beyond the face of the support by so much, without an anchorage of its own there. Null otherwise. */
export function endOf(s, end, L, R) {
  const I = end === 'I', x = I ? s.StartX : s.EndX, hook = I ? s.StartHook : s.EndHook; if (x == null) return null;
  if (hook > 0 && x > L + 1 && x < R - 1) {
    const p = points(s), leg = p.slice(1).map((q, i) => [Math.abs(q[2] - p[i][2]), (q[0] + p[i][0]) / 2]).filter((v) => (I ? v[1] < (s.StartX + s.EndX) / 2 : v[1] > (s.StartX + s.EndX) / 2)).reduce((a, b) => (b[0] > a[0] ? b : a), [0, x])[1], tip = p[I ? 0 : p.length - 1][0];
    return { x: leg, hook, foot: Math.abs(tip - leg), tip };
  }
  const past = I ? L - x : x - R; return !((I ? s.StartAnchorage : s.EndAnchorage) > 0) && past > 1 ? { past } : null;
}

/** The oblique parts of a long bar over the steps of the beam: { a, b } where it leaves one level and reaches the other (the corners, not the arcs), rise (up +) and k of the slope 1 : k. */
export function rampsOf(s) {
  const p = points(s), out = []; let run = null, z = p[0]?.[2];
  for (let i = 1; i < p.length; i++) {
    const [u, v] = [p[i - 1], p[i]], dx = v[0] - u[0], dz = v[2] - u[2];
    if (Math.abs(dz) > 0.01) { const d = Math.hypot(dx, dz); if (!run) run = { from: i > 1 ? z : null, d: 0 }; if (d > run.d) Object.assign(run, { d, x: u[0], z: u[2], dx, dz }); continue; }
    if (run && run.from != null && Math.abs(run.dx) > 1 && Math.abs(v[2] - run.from) > 1) { const g = run.dz / run.dx, at = (h) => run.x + (h - run.z) / g; out.push({ a: at(run.from), b: at(v[2]), rise: v[2] - run.from, k: Math.abs(1 / g) }); }
    run = null; z = v[2];
  }
  // A cut bar may end with its oblique part.
  if (run && run.from != null && Math.abs(run.dx) > 1 && Math.abs(run.dx) >= Math.abs(run.dz) - 1) { const e = p[p.length - 1], g = run.dz / run.dx; out.push({ a: run.x + (run.from - run.z) / g, b: e[0], rise: e[2] - run.from, k: Math.abs(1 / g) }); }
  return out;
}
export const slopeText = (r) => `1:${mm(r.k)}`;

/** What the plane X = x meets: the concrete there, every bar that crosses it, and the stirrups standing nearest to it. */
export function cutAt(line, x) {
  const box = (line.Concrete || []).find((b) => x >= b.X0 - 0.5 && x <= b.X1 + 0.5) || null, bars = [], ties = [];
  for (const s of line.Sets || []) {
    const p = points(s);
    if (isTie(s)) { const at = s.Shifts.map((v) => p[0][0] + v), own = box ? at.filter((v) => v > box.X0 - 1 && v < box.X1 + 1) : at; if (!own.length) continue; const d = Math.min(...own.map((v) => Math.abs(v - x))); ties.push({ s, d, outline: p.map((q) => [q[1], q[2]]) }); continue; }
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]]; if (Math.abs(b[0] - a[0]) < 1e-6 || (x - a[0]) * (x - b[0]) > 0 || x === a[0]) continue;
      const t = (x - a[0]) / (b[0] - a[0]); bars.push({ s, z: a[2] + (b[2] - a[2]) * t, y: s.Shifts.map((v) => a[1] + (b[1] - a[1]) * t + v) });
    }
  }
  // Beside a step only the stirrups of the same piece count: the next one may be of another height.
  // The ties of one station stand a bar or two apart (dcviet draws them nested): all of them belong to the section.
  const near = Math.min(...ties.map((t) => t.d));
  return { box, bars, ties: ties.filter((t) => t.d <= near + 3 * t.s.Diameter + 1), near };
}
