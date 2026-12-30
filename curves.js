// Curved beams (spec docs/specs/web-layers.md WLY-R39 to R42). ETABS models a curve as short straight beams one after the other, and dcviet has each of them as a beam of its own. Here the pieces that
// lie on one circle are found again, so that the page can draw them along their arc or laid out straight. Geometry of the picture only: no length, bar or check of dcviet is changed. Units: mm, radians.
const JOINT = 5, OFF = 5, LEAST = 2 * Math.PI / 180, MOST = 35 * Math.PI / 180; // ends that meet, nodes off the circle, the turn from one piece to the next

const found = new WeakMap();
/** The curved pieces of one story: Map code → { r, side: 1 when the arc bulges to the right of I→J, else -1, len: the piece (chord), angle: its share of the arc, before, after: the arc of the run on either side of it, run }.
 *  run: { codes in order, back: [runs against the order], lens, r, side, len, angle }. Three pieces or more of one section on one circle; two always fit a circle, so they tell nothing. */
export function curvesOf(beams) {
  if (!beams?.length) return new Map(); if (found.has(beams)) return found.get(beams);
  const out = new Map(), at = new Map(), cell = (v) => Math.round(v / JOINT), all = beams.map((b) => ({ b, ends: [[b.StartX, b.StartY, b.StartZ], [b.EndX, b.EndY, b.EndZ]], len: Math.hypot(b.EndX - b.StartX, b.EndY - b.StartY) })).filter((p) => p.len > 50 && Math.abs(p.ends[0][2] - p.ends[1][2]) < 1);
  for (const p of all) p.ends.forEach((e, i) => { const k = cell(e[0]) + ',' + cell(e[1]); if (!at.has(k)) at.set(k, []); at.get(k).push({ p, i }); });
  const meeting = (e) => { const list = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const x of at.get(cell(e[0]) + i + ',' + (cell(e[1]) + j)) || []) if (Math.hypot(x.p.ends[x.i][0] - e[0], x.p.ends[x.i][1] - e[1]) < JOINT && Math.abs(x.p.ends[x.i][2] - e[2]) < 1) list.push(x); return list; };
  // A step: a piece taken from one of its ends to the other. next: the steps that go on from it with the same section and a small turn; turn > 0: to the left.
  const step = (p, i) => ({ p, back: i === 1, from: p.ends[i], to: p.ends[1 - i] }), turn = (s, t) => { const a = Math.atan2(s.to[1] - s.from[1], s.to[0] - s.from[0]), b = Math.atan2(t.to[1] - t.from[1], t.to[0] - t.from[0]); return Math.atan2(Math.sin(b - a), Math.cos(b - a)); };
  const next = (s, used) => meeting(s.to).filter((x) => !used.has(x.p) && !out.has(x.p.b.Code) && x.p.b.Width === s.p.b.Width && x.p.b.Height === s.p.b.Height).map((x) => step(x.p, x.i)).filter((t) => { const a = Math.abs(turn(s, t)); return a > LEAST && a < MOST; });
  const on = (c, e) => Math.abs(Math.hypot(e[0] - c.x, e[1] - c.y) - c.r) < OFF;
  const grow = (steps, c, sign) => { for (;;) { const used = new Set(steps.map((s) => s.p)), last = steps[steps.length - 1], t = next(last, used).find((v) => Math.sign(turn(last, v)) === sign && on(c, v.to)); if (!t) return steps; steps.push(t); } };
  for (const p of all) {
    if (out.has(p.b.Code)) continue;
    let best = null;
    for (const i of [0, 1]) { const s = step(p, i); for (const t of next(s, new Set([p]))) { const c = circle(s.from, s.to, t.to), sign = Math.sign(turn(s, t)); if (!c) continue; const run = grow([s, t], c, sign); if (run.length > (best?.length || 2)) best = run; } }
    if (!best) continue;
    // From the far end back: the pieces before the first one. Then the circle once more through the whole run, where a rounded coordinate counts least.
    const back = best.map((s) => ({ p: s.p, back: !s.back, from: s.to, to: s.from })).reverse(), c0 = circle(best[0].from, best[1].from, best[best.length - 1].to); if (!c0) continue;
    const run = grow(back, c0, Math.sign(turn(back[0], back[1]))), nodes = [run[0].from, ...run.map((s) => s.to)], closed = Math.hypot(nodes[0][0] - nodes[nodes.length - 1][0], nodes[0][1] - nodes[nodes.length - 1][1]) < JOINT;
    const c = circle(nodes[0], nodes[Math.floor(nodes.length / (closed ? 3 : 2))], nodes[closed ? Math.floor((2 * nodes.length) / 3) : nodes.length - 1]); if (!c || !nodes.every((e) => on(c, e))) continue;
    if (run[0].back && run.filter((s) => s.back).length * 2 > run.length) { run.reverse(); run.forEach((s, i) => { run[i] = { p: s.p, back: !s.back, from: s.to, to: s.from }; }); } // the way most pieces run
    const side = turn(run[0], run[1]) > 0 ? 1 : -1, angles = run.map((s) => 2 * Math.asin(Math.min(1, s.p.len / 2 / c.r))), total = angles.reduce((a, v) => a + v, 0), len = run.reduce((a, s) => a + s.p.len, 0);
    const whole = { codes: run.map((s) => s.p.b.Code), back: run.map((s) => s.back), lens: run.map((s) => s.p.len), r: c.r, side, len, angle: total, before: 0, after: 0 };
    let gone = 0; run.forEach((s, i) => { const rest = total - gone - angles[i]; out.set(s.p.b.Code, { r: c.r, side: s.back ? -side : side, len: s.p.len, angle: angles[i], before: s.back ? rest : gone, after: s.back ? gone : rest, run: whole }); gone += angles[i]; });
  }
  found.set(beams, out); return out;
}
function circle(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-6) return null;
  const q = (p) => p[0] * p[0] + p[1] * p[1], x = (q(a) * (b[1] - c[1]) + q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / d, y = (q(a) * (c[0] - b[0]) + q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / d;
  return { x, y, r: Math.hypot(a[0] - x, a[1] - y) };
}

/** Where a place of the straight piece (X from end I along it, Y to the right) stands once the piece follows its arc, in the same frame, whose ends I and J do not move. c: a value of curvesOf, or its run.
 *  Answers { x, y, turn: how far it is turned to the right there }. A bar that runs past the piece follows the arc to the end of the run, then goes on straight. */
export function bender(c) {
  const h = c.angle / 2, s = Math.sin(h), d = c.r * Math.cos(h);
  return (X, Y = 0) => {
    const past = X < 0 ? X : X > c.len ? X - c.len : 0, want = past ? (past < 0 ? -h : h) + past / c.r : (X / c.len - 0.5) * c.angle, a = Math.max(-h - c.before, Math.min(h + c.after, want)), on = (want - a) * c.r, r = c.r + c.side * Y;
    return { x: c.r * s + r * Math.sin(a) + on * Math.cos(a), y: c.side * (r * Math.cos(a) - d - on * Math.sin(a)), turn: -c.side * a };
  };
}

/** The bars of the pieces of a run as those of one straight beam, X along the pieces laid end to end (beam__rebar-model lines, by code). Every bar stays as dcviet has it; only its place is told from the start of the run.
 *  The pieces number their bars each on their own, so the marks are given anew: the same stirrup in several pieces is one mark, a bar of a piece keeps one of its own. */
export function runLine(run, lines) {
  const out = { Code: run.codes[0], Concrete: [], Sets: [], Lengths: [], Laps: [] }, marks = new Map(), tally = new Map(); let off = 0, some = false; // some: a lap to show
  run.codes.forEach((code, i) => {
    const line = lines[code], back = run.back[i], L = run.lens[i], X = (x) => off + (back ? L - x : x), own = new Map();
    const span = (a, b) => (a == null || b == null ? [a, b] : back ? [X(b), X(a)] : [X(a), X(b)]), face = (s, mirror) => s && { ...s, Face: X(s.Face), ...mirror };
    if (line) {
      for (const b of line.Concrete || []) { const [X0, X1] = span(b.X0, b.X1), [Y0, Y1] = back ? [-b.Y1, -b.Y0] : [b.Y0, b.Y1]; out.Concrete.push({ ...b, X0, X1, Y0, Y1 }); }
      if (i === 0) out.StartSupport = face(back ? line.EndSupport : line.StartSupport); if (i === run.codes.length - 1) out.EndSupport = face(back ? line.StartSupport : line.EndSupport);
      for (const l of line.Lengths || []) if (!out.Lengths.some((v) => v.Diameter === l.Diameter)) out.Lengths.push(l);
      for (const l of line.Laps || []) { some = true; const [X0, X1] = span(l.X0, l.X1); out.Laps.push({ ...l, X0, X1 }); }
      for (const s of line.Sets || []) {
        const tie = s.Role === 'ClosedTie' || s.Role === 'CrossTie', key = tie ? [s.Role, s.Diameter, s.CutLength, s.Path.length].join() : i + ':' + s.Mark; if (!marks.has(key)) marks.set(key, marks.size + 1);
        const Mark = marks.get(key), most = tie && back ? Math.max(...s.Shifts) : 0, pts = []; for (let k = 0; k + 2 < s.Path.length; k += 3) pts.push([X(s.Path[k]) - most, back ? -s.Path[k + 1] : s.Path[k + 1], s.Path[k + 2]]); if (back) pts.reverse();
        const [ZoneStart, ZoneEnd] = span(s.ZoneStart, s.ZoneEnd), set = { ...s, Mark, Path: pts.flat(), Shifts: !back ? s.Shifts : tie ? s.Shifts.map((v) => most - v).sort((p, q) => p - q) : s.Shifts.map((v) => -v), StartX: undefined, EndX: undefined, ZoneStart, ZoneEnd };
        if (back) { set.StartAnchorage = s.EndAnchorage; set.EndAnchorage = s.StartAnchorage; set.StartHook = s.EndHook; set.EndHook = s.StartHook; }
        for (const k of ['StartAnchorage', 'EndAnchorage']) if (!(set[k] > 0)) set[k] = undefined; // where a bar stops is said of a piece too
        out.Sets.push(set); own.set(s.Mark + s.Role, { Mark, set: s }); // the count and the weight of a mark are written on each of its sets: taken once a piece
      }
      for (const { Mark, set } of own.values()) { const t = tally.get(Mark) || { n: 0, w: 0, known: true }; t.n += set.Count || 0; t.w += set.Weight || 0; t.known &&= !!set.Count; tally.set(Mark, t); }
    }
    off += L;
  });
  for (const s of out.Sets) { const t = tally.get(s.Mark); s.Count = t.known ? t.n : undefined; s.Weight = t.w || undefined; }
  if (!some) delete out.Laps; // no word on laps: what dcviet says of them is said of a piece; nor StartX and EndX, or a bar would be measured from the ends of the run, a length dcviet does not give
  for (const k of ['StartSupport', 'EndSupport']) if (!out[k]) delete out[k];
  return out;
}
