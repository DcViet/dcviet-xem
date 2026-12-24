// Made-up forces for "?demo": the shape of a beam__force-diagrams line.
export function demoForces(code, L, i) {
  const m = L / 1000, q = 22 + (i % 5) * 9, n = 12, s = Array.from({ length: n + 1 }, (_, k) => (m * k) / n), r = (v) => Math.round(v * 100) / 100;
  const M = (x) => (q * x * (m - x)) / 2 - (q * m * m) / 12, V = (x) => q * (x - m / 2), T = (x) => (i % 4 - 1.5) * 6 * (1 - (2 * x) / m), side = (f, a, b) => s.map((x) => r(Math[a](f(x) * 1.1, f(x) * 0.7) + b));
  const ok = { Top: 'Passed', Bottom: 'Passed', Shear: i % 7 === 4 ? 'Failed' : 'Passed' }, none = { Top: null, Bottom: null, Shear: null };
  return { Code: code, Combo: 'ULS1', Stations: s, MomentMax: side(M, 'max', 0), MomentMin: side(M, 'min', 0), ShearMax: side(V, 'max', 4), ShearMin: side(V, 'min', -4), TorsionMax: side(T, 'max', 1), TorsionMin: side(T, 'min', -1), Bounds: [0, m / 4, (3 * m) / 4, m], Checks: i % 6 === 5 ? [none, none, none] : [ok, ok, ok] };
}
// Made-up bars for "?demo" (the page says "minh họa"): the shape of a beam__rebar-model answer, not a design.
export function demoBars(code, L, b, h) {
  const c = 45, w = b / 2 - c, sets = [];
  const run = (from, to, step) => { const r = []; for (let x = from; x <= to + 1; x += step) r.push(x - from); return r; };
  const spread = (n) => Array.from({ length: n }, (_, i) => (2 * w * i) / (n - 1));
  const x0 = 200, x1 = L - 200, tieTop = -30, tieLow = -h + 30, tw = b / 2 - 30;
  sets.push({ Mark: 1, Role: 'Top', Layer: 1, Diameter: 20, CutLength: L + 460, Path: [30, -w, -c - 300, 30, -w, -c, L - 30, -w, -c, L - 30, -w, -c - 300], Shifts: spread(2) });
  sets.push({ Mark: 2, Role: 'Top', Layer: 2, Diameter: 18, CutLength: L * 0.3 + 300, Path: [30, -w, -c - 345, 30, -w, -c - 45, L * 0.3, -w, -c - 45], Shifts: spread(3) });
  sets.push({ Mark: 3, Role: 'Top', Layer: 2, Diameter: 18, CutLength: L * 0.3 + 300, Path: [L * 0.7, -w, -c - 45, L - 30, -w, -c - 45, L - 30, -w, -c - 345], Shifts: spread(3) });
  sets.push({ Mark: 4, Role: 'Bottom', Layer: 1, Diameter: 22, CutLength: L - 60, Path: [30, -w, -h + c, L - 30, -w, -h + c], Shifts: spread(3) });
  sets.push({ Mark: 5, Role: 'Bottom', Layer: 2, Diameter: 20, CutLength: L * 0.7, Path: [L * 0.15, -w, -h + c + 47, L * 0.85, -w, -h + c + 47], Shifts: spread(2) });
  sets.push({ Mark: 6, Role: 'Side', Layer: 0, Diameter: 12, CutLength: L - 60, Path: [30, -w, -h / 2, L - 30, -w, -h / 2], Shifts: [0, 2 * w] });
  const tie = (mark, from, to, step) => sets.push({ Mark: mark, Role: 'ClosedTie', Layer: 0, Diameter: 8, CutLength: 2 * (b + h) - 60, Spacing: step, Path: [from, -tw + 55, tieTop - 55, from, -tw, tieTop, from, -tw, tieLow, from, tw, tieLow, from, tw, tieTop, from, -tw, tieTop, from, -tw + 12, tieTop - 70], Shifts: run(from, to, step) });
  tie(7, x0 + 50, L * 0.25, 100); tie(8, L * 0.25 + 100, L * 0.75 - 100, 200); tie(9, L * 0.75, x1 - 50, 100);
  return { Code: code, Concrete: [{ X0: x0, X1: x1, Y0: -b / 2, Y1: b / 2, Z0: -h, Z1: 0 }], Sets: sets };
}

// Made-up forces of the columns, the walls and the design strips of the sample building, in the shape planned for dcviet (spec docs/specs/web-layers.md, section 2). Not an analysis of anything.
const r1 = (v) => Math.round(v * 10) / 10;
const envelope = (s, f, spread, floor = 0) => { const v = s.map(f); return { hi: v.map((x) => r1(Math.max(x * (1 + spread), x * (1 - spread)) + floor)), lo: v.map((x) => r1(Math.min(x * (1 + spread), x * (1 - spread)) - floor)) }; };
/** verts: the columns and walls of one story; above: how many floors rest on it. Stations in m from the foot. */
export function demoMembers(verts, above) {
  return verts.map((v, i) => {
    const h = (v.TopZ - v.BottomZ) / 1000, wall = v.Kind === 'Wall', n = wall ? 1 : 4, s = Array.from({ length: n + 1 }, (_, k) => r1((h * k) / n)), t = (x) => x / h;
    const size = wall ? 4.5 : v.Depth >= 600 ? 1.9 : 1, side = i % 2 ? -1 : 1, turn = wall ? 1 : 0;
    const part = { Axial: envelope(s, (x) => -(260 * size * above + 22 * size * (1 - t(x))), 0.12), Moment3: envelope(s, (x) => (turn ? 620 * above * (1 - 0.55 * t(x)) : side * (38 + 9 * above) * size * (1 - 1.9 * t(x))), 0.3, turn ? 60 : 6), Moment2: envelope(s, (x) => (turn ? 14 : (24 + 7 * (i % 4)) * size) * (1.8 * t(x) - 0.9), 0.35, 3),
      Shear2: envelope(s, () => (turn ? 210 * above : -side * (22 + 4 * above) * size), 0.3, 4), Shear3: envelope(s, () => (turn ? 9 : (12 + 3 * (i % 4)) * size), 0.35, 2), Torsion: envelope(s, () => (turn ? 18 : 2.5 * side), 0.4, 1) };
    return { Kind: v.Kind, Label: v.Label, Combo: 'ULS1', Stations: s, ...Object.fromEntries(Object.entries(part).flatMap(([k, e]) => [[k + 'Max', e.hi], [k + 'Min', e.lo]])) };
  });
}
/** gx, gy: the axes of the sample building, mm. Column strips on the axes, middle strips between them, and two strips drawn by hand. The values are per metre of width (kN.m/m, kN/m), as asked by the user (WLY-D3). */
export function demoStrips(gx, gy, floor) {
  const list = [], add = (Name, Layer, a, b, WidthMm, spans, q) => {
    const S = [], M = [], V = []; let x0 = 0;
    for (const l of spans) { for (let k = 0; k <= 8; k++) { const x = (l * k) / 8; S.push(Math.round((x0 + x) * 1000) / 1000); M.push((q * x * (l - x)) / 2 - (q * l * l) / 11); V.push(q * (x - l / 2)); } x0 += l; }
    const mm = envelope(M, (x) => x, 0.2, 0.6), vv = envelope(V, (x) => x, 0.2, 0.8);
    list.push({ Name, Layer, StartX: a[0], StartY: a[1], EndX: b[0], EndY: b[1], WidthMm, Combo: 'ULS1', Stations: S, MomentMax: mm.hi, MomentMin: mm.lo, ShearMax: vv.hi, ShearMin: vv.lo });
  };
  const family = (Layer, lines, from, to, along) => {
    const spans = along.slice(1).map((v, i) => (v - along[i]) / 1000), place = (y) => (Layer === 'A' ? [[from, y], [to, y]] : [[y, from], [y, to]]); let mid = 0;
    lines.forEach((y, i) => {
      const before = i ? (y - lines[i - 1]) / 4 : 0, after = i < lines.length - 1 ? (lines[i + 1] - y) / 4 : 0, w = before + after;
      add(`CS${Layer}${i + 1}`, Layer, ...place(y + (after - before) / 2), w, spans, 13 + floor);
      if (after) { mid++; add(`MS${Layer}${mid}`, Layer, ...place(y + 2 * after), 2 * after, spans, 6.5 + floor); }
    });
  };
  family('A', gy, gx[0], gx[gx.length - 1], gx); family('B', gx, gy[0], gy[gy.length - 1], gy);
  add('OT1', 'Other', [gx[1], gy[1]], [gx[2], gy[2]], 1000, [Math.hypot(gx[2] - gx[1], gy[2] - gy[1]) / 1000], 9); add('OT2', 'Other', [gx[0] + 1000, gy[2] + 500], [gx[1] - 1000, gy[2] + 500], 1500, [4], 9.5);
  return list;
}
/** Made-up additional steel on the column and middle strips of demoStrips, in the shape of the groups of dcviet's slab steel (SlabSteelGroup) plus where they lie. slabAt(i, j): the panel. Not a design. */
export function demoSlabSteel(strips, gx, gy, slabAt, roof) {
  const beam = 300, groups = [], clear = (p, k) => p[k + 1] - p[k] - beam, reach = (l) => Math.round((l * (l <= 6000 ? 1 / 3 : 1 / 4)) / 100) * 100;
  for (const s of strips) {
    if (s.Layer === 'Other') continue;
    const x = s.Layer === 'A', p = x ? gx : gy, column = s.Name.startsWith('CS'), last = p.length - 1, row = Number(s.Name.slice(3)) - 1;
    const add = (Face, Place, [Diameter, Spacing], from, to, Z, more) => groups.push({ Strip: s.Name, Face, Axis: x ? 'X' : 'Y', Place, Diameter, Spacing, ZoneWidth: s.WidthMm, Count: Math.floor(s.WidthMm / Spacing) + 1, Length: to - from,
      StartX: x ? from : s.StartX, StartY: x ? s.StartY : from, EndX: x ? to : s.StartX, EndY: x ? s.StartY : to, Z, ...more });
    p.forEach((c, k) => {
      const left = k ? reach(clear(p, k - 1)) : 0, right = k < last ? reach(clear(p, k)) : 0, edge = !left || !right, top = slabAt(0, 0).ElevationMm;
      add('Top', String(k + 1), column ? (edge ? [12, 200] : roof ? [14, 200] : [16, 150]) : edge ? [10, 200] : [12, 150], c - beam / 2 - left, c + beam / 2 + right, top - (x ? 28 : 42), { LeftExtent: left, RightExtent: right, BeamWidth: beam });
      if (column || k === last) return;
      const panel = x ? slabAt(k, row) : slabAt(row, k), size = k === 1 ? [10, 200] : [12, 200];
      add('Bottom', `${k + 1}-${k + 2}`, size, c + beam / 2 - 10 * size[0], p[k + 1] - beam / 2 + 10 * size[0], panel.ElevationMm - panel.ThicknessMm + (x ? 28 : 42), { LeftExtent: 0, RightExtent: 0, BeamWidth: 0 });
    });
  }
  return { groups, base: { Top: { Diameter: 10, Spacing: 300 }, Bottom: { Diameter: 10, Spacing: 250 } } };
}
/** Made-up steel of the columns and walls of story k of n, entered as dcviet's inputs (ColumnRebarInput, WallRebarInput) and placed as its detailing does (spec column-wall-detailing.md): laps above the floor in two
 *  staggered halves, a crank under the floor, ties closer in the lap and at both ends. Section frame: x along Depth (or the length of the wall), y along Width (or the thickness), 0 at the centre; z is the level, mm. Not a design. */
export function demoVertSteel(verts, k, n) {
  const cover = 30, beam = 600, low = k < n / 2, roof = k === n - 1, lapOf = (d) => Math.ceil((40 * d) / 50) * 50, ladder = (from, to, step) => { const r = []; for (let z = from; z <= to + 0.5; z += step) r.push(z); return r; };
  const round = (x0, y0, x1, y1, r) => { const p = [], arc = (cx, cy, from, to) => { for (let i = 0; i <= 3; i++) { const t = ((from + ((to - from) * i) / 3) * Math.PI) / 180; p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } }, corner = (cx, cy, from) => arc(cx, cy, from, from + 90), tail = (s) => [x0 + r + s * 0.707 * r + 3 * r, y1 - r + s * 0.707 * r - 3 * r];
    p.push(tail(1)); arc(x0 + r, y1 - r, 45, 180); corner(x0 + r, y0 + r, 180); corner(x1 - r, y0 + r, 270); corner(x1 - r, y1 - r, 0); arc(x0 + r, y1 - r, 90, 225); p.push(tail(-1)); return p; };
  const hook = (s, half, w, swap) => { const r = w / 2, p = [[s + w, half - r - 60], [s + w, half - r], [s + r, half], [s, half - r], [s, r - half], [s + r, -half], [s + w, r - half], [s + w, r - half + 60]]; return swap ? p.map(([x, y]) => [y, x]) : p; };
  return verts.map((v) => {
    const wall = v.Kind === 'Wall', z0 = v.BottomZ, z1 = v.TopZ, soffit = z1 - beam, Bars = [], Ties = [];
    const bar = (X, Y, Diameter, Group, Role, dx, dy) => {
      const lap = lapOf(Diameter), up = Group === 'B' ? 1.3 * lap : 0, e = Diameter, top = z1 - cover - 20, Path = [X, Y, z0 + up];
      if (roof) Path.push(X, Y, top, X + Math.sign(dx) * 12 * Diameter, Y + Math.sign(dy) * 12 * Diameter, top); else Path.push(X, Y, z1 - 6 * e, X + dx * e, Y + dy * e, z1, X + dx * e, Y + dy * e, z1 + up + lap);
      Bars.push({ X, Y, Diameter, Group, Role, Path });
    };
    const zoned = (lap, dense, s1, s2) => { // the lap, then the middle, then the zone under the beam and the joint; a middle shorter than one step is none
      const a = Math.max(z0 + 2.3 * lap, z0 + dense), b = soffit - dense, foot = ladder(z0 + 50, a, s1), all = b - a > s2 ? [...foot, ...ladder(foot[foot.length - 1] + s2, b - s1, s2), ...ladder(b, z1 - 100, s1)] : ladder(z0 + 50, z1 - 100, s1);
      return { Levels: all, Zones: b - a > s2 ? [{ Name: 'Chân, nối thép', From: 0, To: a - z0, Spacing: s1 }, { Name: 'Giữa', From: a - z0, To: b - z0, Spacing: s2 }, { Name: 'Đỉnh, nút', From: b - z0, To: z1 - z0, Spacing: s1 }] : [{ Name: 'Suốt tầng', From: 0, To: z1 - z0, Spacing: s1 }] };
    };
    if (!wall) {
      const big = v.Depth >= 600, m = big ? 4 : 3, d = big ? (low ? 25 : 22) : low ? 22 : 18, w = big ? 10 : 8, hx = v.Depth / 2, hy = v.Width / 2, bx = hx - cover - w - d / 2, by = hy - cover - w - d / 2, at = (i, b) => -b + (2 * b * i) / (m - 1);
      const ring = [...Array.from({ length: m }, (_, i) => [at(i, bx), -by]), ...Array.from({ length: m - 2 }, (_, i) => [bx, at(i + 1, by)]), ...Array.from({ length: m }, (_, i) => [at(m - 1 - i, bx), by]), ...Array.from({ length: m - 2 }, (_, i) => [-bx, at(m - 2 - i, by)])];
      ring.forEach(([x, y], i) => bar(x, y, d, i % 2 ? 'B' : 'A', 'Main', Math.abs(x) > bx - 1 ? -Math.sign(x) : 0, Math.abs(y) > by - 1 ? -Math.sign(y) : 0));
      const { Levels, Zones } = zoned(lapOf(d), Math.max(v.Depth, 450), 100, 200), ix = hx - cover - w / 2, iy = hy - cover - w / 2;
      Ties.push({ Role: 'ClosedTie', Diameter: w, Outline: round(-ix, -iy, ix, iy, 2.5 * w), Levels });
      for (let i = 1; i < m - 1; i++) { Ties.push({ Role: 'CrossTie', Diameter: w, Outline: hook(at(i, bx) - (d + w) / 2, iy, d + w), Levels: Levels.map((z) => z + w) }); Ties.push({ Role: 'CrossTie', Diameter: w, Outline: hook(at(i, by) - (d + w) / 2, ix, d + w, true), Levels: Levels.map((z) => z - w) }); }
      return { Kind: 'Column', Label: v.Label, Lx: v.Depth, Ly: v.Width, Column: { BarsAlongWidth: m, BarsAlongDepth: m, TotalBars: Bars.length, Diameter: d, TieDiameter: w, DenseSpacing: 100, MiddleSpacing: Zones.length > 1 ? 200 : 100 }, Staggered: true, Ends: [], Roof: roof, Laps: roof ? [] : [{ Diameter: d, Length: lapOf(d) }], Zones, Bars, Ties };
    }
    const lw = Math.hypot(v.EndX - v.StartX, v.EndY - v.StartY), t = v.Thickness, free = v.PierLabel === 'P3', sv = 200, d = free || !low ? 12 : 14, dh = 10, y = t / 2 - cover - dh - d / 2, lb = free ? 400 : 0, inner = free ? lw / 2 - lb - 100 : lw / 2 - 300 - 100;
    const count = Math.floor((2 * inner) / sv) + 1, xs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * sv);
    xs.forEach((x, i) => [-1, 1].forEach((s) => bar(x, s * y, d, i % 2 ? 'B' : 'A', 'Web', 0, -s)));
    const rows = ladder(z0 + 50, z1 - 100, 200), ends = lw / 2 - cover;
    for (const s of [-1, 1]) Ties.push({ Role: 'Horizontal', Diameter: dh, Outline: [[-ends, s * (t / 2 - cover - dh / 2)], [ends, s * (t / 2 - cover - dh / 2)]], Levels: rows });
    xs.forEach((x, i) => { if (i % 2 === 0) Ties.push({ Role: 'CrossTie', Diameter: 8, Outline: hook(x - (d + 8) / 2, t / 2 - cover - 4, d + 8), Levels: rows.filter((_, j) => j % 2 === 0).map((z) => z + 10) }); });
    let Zones = [];
    if (free) {
      const D = 20, w = 8, bx = [0, 1, 2, 3].map((i) => lw / 2 - cover - w - D / 2 - (i * (lb - 2 * cover - 2 * w - D)) / 3), z = zoned(lapOf(D), 450, 100, 200);
      for (const e of [-1, 1]) { bx.forEach((x, i) => [-1, 1].forEach((s) => bar(e * x, s * (t / 2 - cover - dh - D / 2), D, i % 2 ? 'B' : 'A', 'Boundary', 0, -s))); const a = e * (lw / 2 - cover - w / 2), b = e * (lw / 2 - lb + cover + w / 2); Ties.push({ Role: 'ClosedTie', Diameter: w, Outline: round(Math.min(a, b), -(t / 2 - cover - w / 2), Math.max(a, b), t / 2 - cover - w / 2, 2.5 * w), Levels: z.Levels.map((q) => q + 20) }); }
      Zones = z.Zones;
    }
    return { Kind: 'Wall', Label: v.Label, Lx: lw, Ly: t, Wall: { VerticalDiameter: d, VerticalSpacing: sv, HorizontalDiameter: dh, HorizontalSpacing: 200, TieDiameter: 8, TieSpacingX: 400, TieSpacingY: 400, BoundaryBars: free ? 8 : 0, BoundaryDiameter: free ? 20 : 0, BoundaryTieDiameter: free ? 8 : 0, BoundaryTieSpacing: free ? 100 : 0, BoundaryLength: lb }, Staggered: true, Ends: [], Roof: roof, Laps: roof ? [] : [...new Set(Bars.map((b) => b.Diameter))].map((D) => ({ Diameter: D, Length: lapOf(D) })), Zones, Bars, Ties };
  });
}
