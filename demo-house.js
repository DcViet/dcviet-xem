// The made-up house of the opening page (intro.js). It is nobody's project: the grid, the sections and the bars below are invented here, and the page says so.
// Units and names as dcviet writes them: mm, Z up, a beam by the middle of its top face.
import { demoBars } from './demo-bars.js';

const X = [1500, 10200, 18900, 27900, 36600, 45300], Y = [1500, 9000, 12000, 19500], W = 46800, D = 21000, R = 3600, STOREY = 3600;
const STORIES = [['Tầng 7', 25200], ['Tầng 23', 82800], ['Tầng 24', 86400], ['Tầng 25', 90000], ['Tầng mái', 93600]];

/** The quarter circle at a corner of the outline, r from its centre, from angle a (degrees) on. */
const arc = (cx, cy, r, a, n) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + (90 * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const corners = (r, n) => [arc(W - R, D - R, r, 0, n), arc(R, D - R, r, 90, n), arc(R, R, r, 180, n), arc(W - R, R, r, 270, n)];

function beams(prefix, roof) {
  const list = [], add = (x1, y1, x2, y2, b, h) => list.push({ Code: `${prefix}-D${String(list.length + 1).padStart(3, '0')}`, StartX: x1, StartY: y1, EndX: x2, EndY: y2, Width: b, Height: h });
  const run = (at, fixed, along, b, h) => { for (let i = 1; i < at.length; i++) if (along) add(at[i - 1], fixed, at[i], fixed, b, h); else add(fixed, at[i - 1], fixed, at[i], b, h); };
  if (roof) { run(X.slice(1, 5), Y[1], true, 300, 500); run(X.slice(1, 5), Y[3], true, 300, 500); run(X.slice(1, 5), Y[2], true, 300, 500); for (const x of X.slice(1, 5)) run(Y.slice(1), x, false, 300, 500); return list; }
  run(X.slice(1, 3), Y[1], true, 300, 600); // the beam the page goes into
  run(X.slice(2), Y[1], true, 300, 600); add(150, Y[1], X[1], Y[1], 300, 600); run(X.slice(1, 5), Y[2], true, 300, 600); add(150, Y[2], X[1], Y[2], 300, 600); add(X[4], Y[2], W - 150, Y[2], 300, 600);
  for (const x of X.slice(1, 5)) run([150, ...Y.slice(1, 3), D - 150], x, false, 300, 650);
  for (const y of [150, D - 150]) run([R, X[1], X[2], X[3], X[4], W - R], y, true, 300, 550);
  for (const x of [150, W - 150]) run([R, Y[1], Y[2], D - R], x, false, 300, 550);
  for (const q of corners(R - 150, 7)) for (let i = 1; i < q.length; i++) add(...q[i - 1], ...q[i], 300, 550);
  [[0, 1], [1, 1], [3, 1], [4, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]].forEach(([i, north]) => { const x = X[i] + 3300; add(x, north ? Y[2] : Y[1], x, north ? Y[2] + 2700 : Y[1] - 2700, 200, 400); add(x, north ? Y[2] + 2700 : Y[1] - 2700, X[i + 1], north ? Y[2] + 2700 : Y[1] - 2700, 200, 400); });
  return list;
}

function walls(z, roof) {
  const list = [], add = (x1, y1, x2, y2, t) => list.push({ Label: 'W' + (list.length + 1), StartX: x1, StartY: y1, EndX: x2, EndY: y2, Thickness: t, Material: 'B40', BottomZ: z - STOREY, TopZ: z });
  if (!roof) X.forEach((x, i) => { const t = i % 5 ? 350 : 300; add(x, 900, x, 3300, t); add(x, 6700, x, 9000, t); add(x, 12000, x, 14300, t); add(x, 17700, x, 20100, t); });
  for (const x of [20400, 22400, 24400, 26400]) add(x, 12000, x, 15600, 300);
  add(20400, 15600, 26400, 15600, 300);
  return list;
}

function slabs(z, roof) {
  const list = [], add = (thick, ...pt) => list.push({ Name: 'S' + (list.length + 1), Corners: pt, ThicknessMm: thick, ElevationMm: z, Material: 'B35' }), box = (x1, y1, x2, y2, t) => add(t, [x1, y1], [x2, y1], [x2, y2], [x1, y2]);
  const xs = [0, ...X.slice(1, 5), W], [ne, nw, sw, se] = corners(R, 14);
  if (roof) { box(X[1] - 600, Y[1] - 600, X[2], Y[3] + 600, 200); box(X[2], 15600, X[3], Y[3] + 600, 200); box(X[2], Y[1] - 600, X[3], Y[2], 200); box(X[3], Y[1] - 600, X[4] + 600, Y[3] + 600, 200); return list; }
  for (let i = 0; i < 5; i++) {
    const a = xs[i], b = xs[i + 1], m = X[i] + 3300, s = Y[1] - 2700, n = Y[2] + 2700;
    // south of the corridor: a flat with its bathroom beside the corridor, 50 mm thinner
    add(200, ...(i === 0 ? sw : [[a, 0]]), ...(i === 4 ? se : [[b, 0]]), [b, s], [m, s], [m, Y[1]], [a, Y[1]]); box(m, s, b, Y[1], 150);
    if (i !== 2) { add(200, [a, Y[2]], [m, Y[2]], [m, n], [b, n], ...(i === 4 ? ne : [[b, D]]), ...(i === 0 ? nw : [[a, D]])); box(m, Y[2], b, n, 150); }
    else { box(a, 15600, b, D, 200); box(a, Y[2], 20400, 15600, 200); box(26400, Y[2], b, 15600, 200); } // round the lifts
  }
  box(0, Y[1], X[2], Y[2], 180); box(X[2], Y[1], X[3], Y[2], 180); box(X[3], Y[1], W, Y[2], 180);
  return list;
}

/** { stories: [{ name, z, beams, walls, slabs }] from the lowest up, pick: { code, name, line } }: the first story stands far below the others; pick is the beam shown with its bars. */
export function demoHouse() {
  const stories = STORIES.map(([name, z], i) => { const roof = i === STORIES.length - 1; return { name, z, beams: beams('T' + (name.match(/\d+/)?.[0] || 'M'), roof), walls: walls(z, roof), slabs: slabs(z, roof) }; });
  const b = stories[0].beams[0], line = demoBars(b.Code, b.EndX - b.StartX, b.Width, b.Height), sets = line.Sets.filter((s) => s.Role !== 'Side');
  sets.forEach((s) => { if (s.Role === 'ClosedTie') s.Mark = 6; });
  return { stories, pick: { code: b.Code, name: b.Code, line: { ...line, Sets: sets } } };
}
