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
