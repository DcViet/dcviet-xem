// Real plan of one story (SVG): slabs, beams, columns and walls at their true coordinates. Drawing only: every number comes from dcviet.
// ETABS (x, y) -> SVG (x, -y) so that +Y points up the screen. Zoom with the wheel, pan by dragging, click a beam to select it.
import { vi } from './lang.js';
import { TINT, CURVE, fmt } from './forces.js';
import { isPaper, tone, tinted } from './theme.js';
import { bender } from './curves.js';
import { piecesOf, sizeOfBeam, stepsOf } from './steps.js';
const NS = 'http://www.w3.org/2000/svg';
const COLORS = tinted({ passed: '#32f0a4', failed: '#ff5468', stale: '#ffb340', incomplete: '#ffb340', notcalculated: '#6b7789', plain: '#5b9bd5' }); // plain: this reader is not given the check results
const el = (name, attrs = {}, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e; };
const stateOf = (v) => String(typeof v === 'number' ? ['notcalculated', 'incomplete', 'passed', 'failed', 'stale'][v] : v || 'notcalculated').toLowerCase();
/** Where the name of a slab stands: its centre of area, or the middle of its widest strip when that falls outside (an L or a U). */
function heart(p) {
  let a = 0, cx = 0, cy = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length], k = x * v - u * y; a += k; cx += (x + u) * k; cy += (y + v) * k; });
  const across = (y) => { const xs = []; p.forEach(([x, w], i) => { const [u, v] = p[(i + 1) % p.length]; if (w > y !== v > y) xs.push(x + ((y - w) / (v - w)) * (u - x)); }); return xs.sort((m, n) => m - n).reduce((best, x, i, all) => (i % 2 && x - all[i - 1] > best[1] - best[0] ? [all[i - 1], x] : best), [0, 0]); };
  const c = a ? [cx / (3 * a), cy / (3 * a)] : p[0], ys = p.map((q) => q[1]).sort((m, n) => m - n), rows = [c[1], ...ys.slice(1).map((y, i) => (y + ys[i]) / 2)];
  const here = across(c[1]); if (here[0] < c[0] && c[0] < here[1]) return { x: (here[0] + here[1]) / 2, y: c[1], room: here[1] - here[0] };
  return rows.map((y) => ({ y, s: across(y) })).map(({ y, s }) => ({ x: (s[0] + s[1]) / 2, y, room: s[1] - s[0] })).sort((m, n) => n.room - m.room)[0];
}
const pts = (s) => String(s || '').split('|').map((p) => p.split(';').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));

export function createPlan(host, { onPick, onHover }) {
  const svg = el('svg', { width: '100%', height: '100%' }); svg.style.touchAction = 'none'; svg.style.cursor = 'grab';
  host.appendChild(svg);
  let vb = null, beamEls = [], strips = [], notes = [], values = [], noteScale = 0, dragging = null, moved = false, glide = 0;
  const setVb = () => { svg.setAttribute('viewBox', vb.map((n) => +n.toFixed(1)).join(' ')); fitNotes(); };
  // A note keeps a readable size on the screen at every zoom (never below its px), and hides where it would run over the end of its beam.
  function fitNotes() {
    const mmPerPx = vb[2] / Math.max(1, host.clientWidth); if (mmPerPx === noteScale) return; noteScale = mmPerPx;
    for (const n of notes) {
      const want = Math.max(1, (n.px * mmPerPx) / n.size), most = n.room == null ? want : n.room / ((n.chars + 0.8) * n.size * 0.6);
      const k = Math.min(want, most), fits = k >= want || (k * n.size) / mmPerPx >= 7; // shrinks to 7 px to stay on its beam, then hides
      n.g.setAttribute('display', fits ? 'inline' : 'none'); if (fits) n.g.setAttribute('transform', `${n.at} scale(${k.toFixed(3)})`);
    }
    placeValues(mmPerPx);
  }

  // The values of the diagrams, the largest first: one that would stand on another, or that is wider than its beam, waits for a closer view.
  function placeValues(mmPerPx) {
    const taken = [];
    for (const v of values) {
      const k = (10 * mmPerPx) / 200, w = v.chars * 0.62 * 200 * k, h = 12 * mmPerPx, along = v.inward * (Math.abs(v.ux) * w + Math.abs(v.uy) * h) * 0.55, x = v.x + v.ux * along, y = v.y + v.uy * along, b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
      const free = w < v.room * 0.95 && taken.every((o) => b[0] > o[2] || b[2] < o[0] || b[1] > o[3] || b[3] < o[1]);
      v.g.setAttribute('display', free ? 'inline' : 'none'); if (free) { taken.push(b); v.g.setAttribute('transform', `translate(${x} ${y}) scale(${k.toFixed(3)})`); }
    }
  }
  /** The diagram of one beam on its own axis, in the frame of dcviet's plan: x from I to J, ordinate = value × k to the right of I→J, so that M < 0 stands above a beam that runs in +X. */
  function drawForce(b, d, k, len, at, gFill, gLine, gVal, faint) {
    const g = el('g', { transform: at }, gFill), X = (s) => (s / d.L) * len, path = (p) => p.map(([s, v]) => `${X(s).toFixed(1)} ${(v * k).toFixed(1)}`).join('L');
    if (faint) g.setAttribute('opacity', 0.12);
    for (const state of Object.keys(TINT)) {
      const own = d.pieces.filter((p) => p.state === state); if (!own.length) continue;
      const area = el('path', { d: own.map((p) => `M${X(p.pts[0][0]).toFixed(1)} 0L${path(p.pts)}L${X(p.pts[p.pts.length - 1][0]).toFixed(1)} 0Z`).join(''), fill: TINT[state], 'fill-opacity': isPaper() ? 0.27 : 0.36 }, g);
      if (b.strip != null) area.dataset.strip = b.strip; else area.dataset.code = b.Code;
    }
    const line = el('g', { transform: at, opacity: faint ? 0.12 : 0.95 }, gLine);
    for (const v of [d.hi, d.lo]) el('path', { d: 'M' + path(d.s.map((s, i) => [s, v[i]])), fill: 'none', stroke: tone(CURVE), 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }, line);
    if (faint) return;
    const x1 = b.StartX, y1 = -b.StartY, ux = (b.EndX - x1) / len, uy = (-b.EndY - y1) / len;
    for (const [s, v] of d.tops) {
      const off = v * k + Math.sign(v) * 60, g2 = el('g', { 'font-size': 200, 'text-anchor': 'middle' }, gVal), str = fmt(v);
      const t = el('text', { x: 0, y: 70, fill: tone('#ffffff'), 'font-weight': 700, stroke: tone('#070b12'), 'stroke-width': 60, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, g2); t.textContent = str;
      values.push({ g: g2, chars: str.length, room: len, size: Math.abs(v), ux, uy, inward: s < d.L * 0.12 ? 1 : s > d.L * 0.88 ? -1 : 0, /* at a support the two spans each keep their value on their own side */ x: x1 + ux * X(s) - uy * off, y: y1 + uy * X(s) + ux * off });
    }
  }

  /** A group of slab bars as on dcviet's sheet: one bar for all, its label above, the arrow across the spread zone, the lengths from the beam faces below. The picked group shows every bar. */
  function drawRebar(r, gBand, gFill, mark) {
    const x1 = r.StartX, y1 = -r.StartY, len = Math.hypot(r.EndX - x1, -r.EndY - y1), half = r.ZoneWidth / 2, up = r.Axis === 'Y'; if (len < 1) return;
    const frame = { transform: `translate(${x1} ${y1})${up ? ' rotate(-90)' : ''}`, opacity: r.off ? 0.14 : 1 }, zone = el('g', frame, gBand), g = el('g', { ...frame, 'pointer-events': 'none' }, gFill), thin = { 'vector-effect': 'non-scaling-stroke' };
    el('rect', { x: 0, y: -half, width: len, height: 2 * half, fill: r.color, 'fill-opacity': r.on ? 0.16 : 0.07, stroke: r.color, 'stroke-opacity': r.on ? 0.9 : 0.25, 'stroke-width': 1, ...thin }, zone).dataset.strip = r.strip;
    const line = (a, b, c, d, w, stroke, more) => el('line', { x1: a, y1: b, x2: c, y2: d, stroke, 'stroke-width': w, ...thin, ...more }, g), quiet = tone('#a9b8cd');
    if (r.on) for (let i = 0; i < r.Count; i++) { const y = (i - (r.Count - 1) / 2) * r.Spacing; line(0, y, len, y, 1, r.color, { opacity: 0.75 }); }
    line(0, 0, len, 0, 3.4, r.color);
    const at = r.Face === 'Top' ? -170 : 650; line(at, -half + 60, at, half - 60, 1, quiet);
    for (const s of [-1, 1]) { el('path', { d: `M${at} ${s * half}l-55 ${-s * 210}h110Z`, fill: quiet }, g); line(at - 110, s * half, at + 110, s * half, 1, quiet); }
    const room = [[r.LeftExtent, 0], [r.RightExtent, len - r.RightExtent]].filter(([l]) => l > 0), spans = r.Face === 'Top' ? room : [[len, 0]];
    for (const [l, from] of spans) { line(from, 330, from + l, 330, 1, quiet); for (const x of [from, from + l]) { line(x, 60, x, 400, 1, quiet, { opacity: 0.6 }); line(x - 60, 390, x + 60, 270, 1.4, quiet); } }
    if (r.off) return;
    const on = (x, y) => (up ? [x1 + y, y1 - x] : [x1 + x, y1 + y]), deg = up ? -90 : 0;
    mark(r.label, ...on(len / 2, 0), len * 1.25, r.color, deg, -75);
    for (const [l, from] of spans) mark(String(Math.round(l)), ...on(from + l / 2, 330), l, quiet, deg, 235);
    if (r.on) mark(String(Math.round(r.ZoneWidth)), ...on(at, half / 2), half, quiet, deg - 90, -60);
  }

  /** The section of a column or a wall (its words small, so that a close look is not covered by them) at its true place and size (vert-steel.js): concrete, ties, bars; its steel is written beside it. The shape under it is the one that is picked. */
  function drawCage(c, gFill, mark) {
    const deg = (-c.turn * 180) / Math.PI, g = el('g', { transform: `translate(${c.x} ${-c.y}) rotate(${deg}) scale(1 -1)`, opacity: c.off ? 0.16 : 1, 'pointer-events': 'none' }, gFill), sharp = { 'vector-effect': 'non-scaling-stroke' };
    el('rect', { x: -c.Lx / 2, y: -c.Ly / 2, width: c.Lx, height: c.Ly, fill: c.color, 'fill-opacity': c.on ? 0.34 : 0.2, stroke: c.color, 'stroke-width': c.on ? 2.6 : 1.4, ...sharp }, g);
    for (const t of c.Ties) el('path', { d: 'M' + t.Outline.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L'), fill: 'none', stroke: c.tieColor(t.Role), 'stroke-width': t.Diameter, 'stroke-linejoin': 'round' }, g);
    if (c.Round) g.firstChild.setAttribute('rx', c.Lx / 2);
    for (const b of c.Bars) if (b.Role !== 'Dowel') el('circle', { cx: b.X, cy: b.Y, r: b.Diameter / 2, fill: c.color, stroke: c.color, 'stroke-width': 0.8, ...sharp }, g);
    if (c.off) return;
    const quiet = tone('#a9b8cd');
    if (c.Column) { const out = (Math.abs(Math.sin(c.turn)) * c.Lx + Math.abs(Math.cos(c.turn)) * c.Ly) / 2; mark(`${c.name} · ${c.main}`, c.x, -c.y - out, 3000, c.color, 0, -70, 36); mark(c.tie, c.x, -c.y + out, 3000, quiet, 0, 230, 30); return; }
    const flat = deg > 89.9 ? deg - 180 : deg < -90.1 ? deg + 180 : deg, r = (flat * Math.PI) / 180, side = (s) => [c.x - Math.sin(r) * s * (c.Ly / 2), -c.y + Math.cos(r) * s * (c.Ly / 2)];
    mark(`${c.name} · ${c.main}`, ...side(-1), c.Lx * 1.05, c.color, flat, -70, 36); mark(c.tie, ...side(1), c.Lx, quiet, flat, 230, 30);
  }

  /** data: { flagged(mode, element): carries a report that waits, beams, verts: columns and walls, slabs, partMode: '' | 'vert' | 'slab', paint(part) → { color, off }, partNote(mode, part), part: the picked { mode, i }, partsOpen: whether they can be picked, marks: part → the size of its force, strips: the design strips with their diagrams (part-forces.js), rebars: the additional slab steel (slab-steel.js), cages: the sections of the columns and walls (vert-steel.js) }, beamNotes: code → what stands below that beam }, selCode: code of the selected beam */
  function setData(data, selCode) {
    svg.replaceChildren(); beamEls = []; notes = []; values = []; noteScale = 0; if (data.reframe) cancelAnimationFrame(glide); // a redraw of the same story must not stop a glide halfway
    const all = [];
    const gSlab = el('g', {}, svg), gGlow = el('use', { href: '#gBeam', style: 'filter:blur(7px);opacity:var(--glow,.75);pointer-events:none' }, svg), gBeam = el('g', { id: 'gBeam' }, svg), gVert = el('g', {}, svg), gBand = el('g', { style: 'cursor:pointer' }, svg), gFill = el('g', { style: 'cursor:pointer' }, svg), gLine = el('g', { 'pointer-events': 'none' }, svg), gText = el('g', { 'font-family': 'Dcv Mono, JetBrains Mono, Cascadia Mono, Consolas, monospace', 'font-size': 220, 'pointer-events': 'none', fill: tone('#a9b8cd') }, svg), gVal = el('g', { 'font-family': 'Dcv Mono, JetBrains Mono, Cascadia Mono, Consolas, monospace', 'pointer-events': 'none' }, svg);
    const picked = (mode, i) => data.part?.mode === mode && data.part.i === i, open = (e, mode, i) => { if (data.partsOpen) { e.dataset.part = mode + ':' + i; e.style.cursor = 'pointer'; } };
    // A name of a part: upright, at x, y of the drawing, turned by deg; it hides where the part looks narrower than the text.
    const mark = (text, x, y, room, color, deg = 0, base = 75, size = 220) => { if (!text) return; const g = el('g', { 'font-size': size, 'text-anchor': 'middle' }, gText), t = el('text', { x: 0, y: (base * size) / 220, fill: color, 'font-weight': 700, stroke: tone('#070b12'), 'stroke-width': size * 0.23, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, g); t.textContent = text; notes.push({ g, size, px: 10, room, chars: text.length, at: `translate(${x} ${y}) rotate(${deg})` }); };
    // The largest first: a small slab inside the outline of another stays on top, to be seen and picked.
    for (const [i, s] of (data.slabs || []).map((s, i) => [i, s]).sort((a, b) => (b[1].AreaM2 || 0) - (a[1].AreaM2 || 0))) {
      const p = pts(s.Corners); if (p.length < 3) continue;
      let d = 'M' + p.map(([x, y]) => `${x} ${-y}`).join('L') + 'Z';
      for (const h of s.Openings || []) { const hp = pts(h); if (hp.length >= 3) d += 'M' + hp.map(([x, y]) => `${x} ${-y}`).join('L') + 'Z'; }
      const own = data.partMode === 'slab' ? data.paint(s) : null, on = picked('slab', i);
      const shape = el('path', { d, 'fill-rule': 'evenodd', fill: own ? own.color : on && isPaper() ? '#a9bfe3' : tone('#2a4a7a'), 'fill-opacity': own ? (own.off ? 0.05 : on ? 0.75 : isPaper() ? 0.42 : 0.6) : on ? 0.5 : 0.16, stroke: on ? tone('#7df3ff') : own ? own.color : isPaper() ? '#9db3da' : tone('#4f78b8'), 'stroke-opacity': on || isPaper() ? 1 : own ? (own.off ? 0.15 : 0.9) : 0.45, 'stroke-width': on ? 3 : 1, 'vector-effect': 'non-scaling-stroke' }, gSlab);
      if (s.Simulated) shape.setAttribute('stroke-dasharray', '3 4'); // drawn in dcviet, not in ETABS yet
      open(shape, 'slab', i);
      if (own && !own.off) { const h = heart(p); mark(data.partNote('slab', s), h.x, -h.y, h.room * 0.9, tone('#ffffff')); }
      p.forEach(([x, y]) => all.push([x, -y]));
    }
    for (const b of data.beams || []) {
      const x1 = b.StartX, y1 = -b.StartY, x2 = b.EndX, y2 = -b.EndY, len = Math.hypot(x2 - x1, y2 - y1); if (len < 1) continue;
      const pieces = piecesOf(b), w = Math.max(pieces ? Math.max(...pieces.map((p) => p.Width)) : b.Width || 300, 120);
      const g = el('g', { transform: `translate(${x1} ${y1}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`, style: 'cursor:pointer' }, gBeam);
      const c = data.colors?.[b.Code] || COLORS[stateOf(b.Overall)] || COLORS.notcalculated;
      if (data.dim?.has(b.Code)) g.setAttribute('opacity', 0.15); else if (data.partMode) g.setAttribute('opacity', data.partMode === 'slab' ? 0.35 : 0.5);
      // Along its arc when asked: the same frame, x from I to J, y to the right.
      const curve = data.curves?.get(b.Code), bend = curve && bender(curve), n = curve && Math.max(2, Math.ceil(curve.angle / 0.052)), edge = (y) => Array.from({ length: n + 1 }, (_, i) => { const p = bend((curve.len * i) / n, y); return p.x.toFixed(1) + ' ' + p.y.toFixed(1); });
      const wide = !curve && pieces && new Set(pieces.map((p) => p.Width)).size > 1, side = (k) => pieces.flatMap((p) => [`${p.From} ${(k * p.Width) / 2}`, `${p.To} ${(k * p.Width) / 2}`]);
      const r = el(curve || wide ? 'path' : 'rect', { ...(wide ? { d: 'M' + [...side(-1), ...side(1).reverse()].join('L') + 'Z' } : curve ? { d: 'M' + [...edge(-w / 2), ...edge(w / 2).reverse()].join('L') + 'Z' } : { x: 0, y: -w / 2, width: len, height: w }), fill: c, 'fill-opacity': isPaper() ? 0.3 : 0.42, stroke: c, 'stroke-width': 1.6, 'vector-effect': 'non-scaling-stroke' }, g);
      // A step of the top face is a line across the beam, a step of the underside alone is dashed: it is not seen from above.
      if (!curve) for (const s of stepsOf(b)) el('path', { d: `M${s.x} ${-w / 2}V${w / 2}`, stroke: c, 'stroke-width': 2.4, 'vector-effect': 'non-scaling-stroke', 'pointer-events': 'none', ...(Math.abs(s.top) > 1 ? {} : { 'stroke-dasharray': '3 3' }) }, g);
      g.dataset.code = b.Code; r.dataset.code = b.Code; beamEls.push({ r, code: b.Code, c, b });
      all.push([x1, y1], [x2, y2]);
      if (data.partMode) continue; // the columns, walls or slabs are in front: the names of the beams are under the mouse
      const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, flipped = ang > 89.9 || ang < -90.1, up = flipped ? 1 : -1;
      // A note stands at x along the beam, on its screen-upper (side -1), screen-lower (1) edge or on its axis (0), upright: each line is [dy, text, colour, bold] in that frame.
      const note = (x, side, size, px, lines, room) => {
        const shown = lines.filter((l) => l[1]); if (!shown.length) return;
        const g = el('g', { 'font-size': size, 'text-anchor': 'middle' }, gText), chars = Math.max(...shown.map((l) => l[1].length)), dys = shown.map((l) => l[0]), low = Math.max(...dys), high = Math.min(...dys);
        el('rect', { x: -(chars * 0.3 + 0.4) * size, y: high - size, width: (chars * 0.6 + 0.8) * size, height: low - high + 1.4 * size, fill: 'none', 'pointer-events': 'all', style: 'cursor:pointer' }, g).dataset.code = b.Code; // the words are the beam's: a press on them picks it, not the slab under them
        for (const [dy, str, color, bold] of shown) { const t = el('text', { x: 0, y: dy }, g); t.textContent = str; if (color) t.setAttribute('fill', color); if (color || bold) t.setAttribute('font-weight', 700); }
        notes.push({ g, size, px, room, chars, at: `translate(${x1} ${y1}) rotate(${ang}) translate(${x} ${side * -up * (w / 2)})${flipped ? ' rotate(180)' : ''}` });
      };
      if (data.force) {
        const d = data.force.of(b.Code), faint = data.dim?.has(b.Code);
        if (d) drawForce(b, d, data.force.scale(d), len, g.getAttribute('transform'), gFill, gLine, gVal, faint);
        if (!data.dim) continue; // the whole story: the diagrams alone, the name is under the mouse
        if (!faint) note(len / 2, 0, 150, 8, [[55, data.nameOf ? data.nameOf(b.Code) : b.Code || '', tone('#ffffff')]], len);
        continue;
      }
      const st = data.steel?.[b.Code], title = data.nameOf ? data.nameOf(b.Code) : b.Code || '';
      if (data.axisLabels?.[b.Code]) note(len / 2, -1, 190, 9, [[-60, data.axisLabels[b.Code]]]);
      else if (!st) note(len / 2, -1, 220, 8.5, [[-60, title]], len);
      if (data.beamNotes?.[b.Code]) note(len / 2, 1, 200, 8.5, [[200, data.beamNotes[b.Code], c, true]], len);
      if (st && data.steelCodes?.has(b.Code)) {
        // Three positions Trái · Giữa · Phải at 1/6, 1/2, 5/6 of the length from end I (spec PDO-R31 a): top lines on the screen-upper side, bottom lines and the stirrup on the lower side.
        const size = 150, step = 190, room = len / 3;
        note(len / 2, 0, size, 8, [[55, title, tone('#ffffff')]], len);
        if (!st.HasRebar) note(len / 2, -1, size, 9, [[-60, vi('Chưa nhập thép')]], len);
        else (st.Positions || []).forEach((q, i) => {
          const x = len * [1 / 6, 1 / 2, 5 / 6][i], top = q.Top || [], bottom = q.Bottom || [];
          note(x, -1, size, 9, top.map((t, k) => [-60 - k * step, t, q.TopDiffers ? tone('#ffa03a') : '']), room); // layer 1 on the beam, the next ones outwards, as in dcviet (PDO-R31): one layer reads straight along the axis
          note(x, 1, size, 9, [...bottom.map((t, k) => [200 + k * step, t, q.BottomDiffers ? tone('#5cb0ff') : '']), [200 + bottom.length * step, q.Stirrup || vi('đai: –'), q.StirrupChanges ? tone('#e0b48a') : '', q.StirrupChanges]], room);
        });
      }
    }
    const solid = (v, i, mode = data.partMode === 'vert' ? data.paint(v) : null) => (data.cages ? { fill: data.bare?.(i) ? tone('#dbe6f6') : 'transparent', 'fill-opacity': picked('vert', i) ? 0.5 : 0.22, stroke: data.bare?.(i) && picked('vert', i) ? tone('#7df3ff') : 'transparent', 'stroke-width': 9, 'vector-effect': 'non-scaling-stroke' } : { fill: picked('vert', i) ? tone('#7df3ff') : mode ? mode.color : tone('#dbe6f6'), 'fill-opacity': mode?.off ? 0.18 : 0.9, stroke: picked('vert', i) ? tone('#7df3ff') : 'transparent', 'stroke-width': picked('vert', i) ? 5 : 9, 'vector-effect': 'non-scaling-stroke' }); // the unseen edge makes a thin wall easier to pick
    const named = (v) => data.partMode === 'vert' && !data.paint(v).off;
    for (const [i, w] of (data.verts || []).entries()) {
      if (w.Kind !== 'Wall') continue;
      const x1 = w.StartX, y1 = -w.StartY, x2 = w.EndX, y2 = -w.EndY, len = Math.hypot(x2 - x1, y2 - y1); if (len < 1) continue;
      const g = el('g', { transform: `translate(${x1} ${y1}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})` }, gVert);
      const t = Math.max(w.Thickness || 200, 100);
      open(el('rect', { x: 0, y: -t / 2, width: len, height: t, ...solid(w, i) }, g), 'vert', i);
      if (named(w)) { let deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI; if (deg > 89.9) deg -= 180; else if (deg < -90.1) deg += 180; const off = t / 2, r = (deg * Math.PI) / 180; mark(data.partNote('vert', w), (x1 + x2) / 2 + Math.sin(r) * off, (y1 + y2) / 2 - Math.cos(r) * off, len * 1.2, tone('#ffffff'), deg, -60); }
      all.push([x1, y1], [x2, y2]);
    }
    for (const [i, c] of (data.verts || []).entries()) {
      if (c.Kind === 'Wall') continue;
      const g = el('g', { transform: `translate(${c.CenterX} ${-c.CenterY}) rotate(${-(c.Rotation || 0)})` }, gVert);
      open(c.Shape === 'Circular' ? el('circle', { r: (c.Depth || 400) / 2, ...solid(c, i) }, g) : el('rect', { x: -(c.Depth || 400) / 2, y: -(c.Width || 400) / 2, width: c.Depth || 400, height: c.Width || 400, ...solid(c, i) }, g), 'vert', i);
      if (named(c)) mark(data.partNote('vert', c), c.CenterX, -c.CenterY - Math.hypot(c.Depth || 400, c.Width || 400) / 2, 2400, tone('#ffffff'), 0, -40);
      all.push([c.CenterX, -c.CenterY]);
    }
    // A column or a wall carries its force as a disc, or as a bar in the direction the force acts; the value stands where its name would.
    if (data.marks) for (const m of data.marks.values()) {
      if (!(m.size > 0)) continue; const r = 220 + 1000 * m.size, look = { fill: TINT.none, 'fill-opacity': 0.3, stroke: TINT.none, 'stroke-width': 1.4, 'vector-effect': 'non-scaling-stroke' };
      open(m.dir ? el('rect', { x: -r, y: -110, width: 2 * r, height: 220, transform: `translate(${m.x} ${-m.y}) rotate(${(-Math.atan2(m.dir[1], m.dir[0]) * 180) / Math.PI})`, ...look }, gFill) : el('circle', { cx: m.x, cy: -m.y, r: r * 0.75, ...look }, gFill), 'vert', m.i);
    }
    for (const c of data.cages || []) drawCage(c, gFill, mark);
    strips = data.rebars || data.strips || [];
    for (const r of data.rebars || []) drawRebar(r, gBand, gFill, mark);
    for (const s of data.strips || []) {
      const x1 = s.StartX, y1 = -s.StartY, len = Math.hypot(s.EndX - x1, -s.EndY - y1), deg = (Math.atan2(-s.EndY - y1, s.EndX - x1) * 180) / Math.PI, at = `translate(${x1} ${y1}) rotate(${deg})`; if (len < 1) continue;
      const g = el('g', { transform: at, opacity: s.faint ? 0.25 : 1 }, gBand), band = el('rect', { x: 0, y: -s.WidthMm / 2, width: len, height: s.WidthMm, fill: TINT.none, 'fill-opacity': 0.07, stroke: TINT.none, 'stroke-opacity': 0.75, 'stroke-width': 1, 'stroke-dasharray': '6 4', 'vector-effect': 'non-scaling-stroke' }, g); band.dataset.strip = s.strip;
      if (s.d) drawForce(s, s.d, s.k, len, at, gFill, gLine, gVal, s.faint);
      if (!s.faint) { const turn = deg > 89.9 || deg < -90.1 ? 180 : 0, r = ((deg + turn) * Math.PI) / 180, off = s.WidthMm / 2 - 260; mark(s.Name, x1 + (s.EndX - x1) * 0.83 + Math.sin(r) * off, y1 + (-s.EndY - y1) * 0.83 - Math.cos(r) * off, len * 0.4, tone('#a9b8cd'), deg + turn); }
    }
    if (all.length) {
      const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const pad = Math.max(maxX - minX, maxY - minY) * 0.04 + 400;
      if (!vb || data.reframe) vb = [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad];
      fit();
    }
    // A report that waits stands on its element as "!", as large at every zoom, a little aside of the name.
    if (data.flagged) {
      const flag = (x, y, dx, dy) => { const g = el('g', {}, gVal), size = 1; el('circle', { cx: dx, cy: dy, r: 1, fill: '#d8420c', stroke: '#fff', 'stroke-width': 0.18 }, g); const t = el('text', { x: dx, y: dy + 0.52, 'font-size': 1.5, 'font-weight': 700, 'text-anchor': 'middle', fill: '#fff' }, g); t.textContent = '!'; notes.push({ g, size, px: 8, room: null, chars: 1, at: `translate(${x} ${y})` }); };
      for (const b of data.beams || []) if (data.flagged('beam', b)) flag(b.StartX + (b.EndX - b.StartX) * 0.22, -b.StartY - (b.EndY - b.StartY) * 0.22, 0, 0);
      for (const v of data.verts || []) if (data.flagged('vert', v)) { const wall = v.Kind === 'Wall'; flag(wall ? (v.StartX + v.EndX) / 2 : v.CenterX, -(wall ? (v.StartY + v.EndY) / 2 : v.CenterY), 1, 1); }
      for (const s of data.slabs || []) if (data.flagged('slab', s)) { const p = pts(s.Corners); if (p.length > 2) { const h = heart(p); flag(h.x, -h.y, 0, 2.2); } }
    }
    values.sort((p, q) => q.size - p.size);
    select(selCode);
    if (vb) setVb();
  }
  let fitted = null; // the box last asked for and what it became: a frame that changes size and changes back must not zoom out a little each time
  function fit() { // keep the viewBox aspect equal to the host so the plan is not stretched
    if (fitted && vb.every((v, i) => Math.abs(v - fitted.got[i]) < 1)) vb = fitted.box.slice();
    const box = vb.slice();
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight), cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2;
    const k = Math.max(vb[2] / w, vb[3] / h); vb = [cx - (w * k) / 2, cy - (h * k) / 2, w * k, h * k]; fitted = { box, got: vb.slice() };
  }
  /** Glides to the given beams (null = the whole plan), so that their notes can be read. */
  function focus(codes, more = 0) {
    const some = codes ? beamEls.filter((e) => codes.has(e.code)) : beamEls; if (!vb || !some.length) return;
    const xs = some.flatMap(({ b }) => [b.StartX, b.EndX]), ys = some.flatMap(({ b }) => [-b.StartY, -b.EndY]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = Math.max(x1 - x0, y1 - y0) * (codes ? 0.12 : 0.04) + (codes ? 900 : 400) + more;
    const from = vb.slice(); vb = [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad]; fit(); const to = vb.slice();
    cancelAnimationFrame(glide);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setVb();
    const t0 = performance.now(), run = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / 650)), e = 1 - Math.pow(1 - p, 4); vb = from.map((v, i) => v + (to[i] - v) * e); if (p >= 1) fit(); setVb(); if (p < 1) glide = requestAnimationFrame(run); };
    vb = from; glide = requestAnimationFrame(run);
  }
  function select(code) { for (const e of beamEls) { const on = code && e.code === code; e.r.setAttribute('fill-opacity', on ? 0.75 : isPaper() ? 0.3 : 0.42); e.r.setAttribute('stroke-width', on ? 3.2 : 1.6); for (const k of isPaper() ? ['fill', 'stroke'] : ['stroke']) e.r.setAttribute(k, on ? tone('#7df3ff') : e.c); } }

  svg.addEventListener('wheel', (ev) => {
    ev.preventDefault(); if (!vb) return; cancelAnimationFrame(glide);
    const r = svg.getBoundingClientRect(), f = Math.exp(ev.deltaY * 0.0015);
    const mx = vb[0] + ((ev.clientX - r.left) / r.width) * vb[2], my = vb[1] + ((ev.clientY - r.top) / r.height) * vb[3];
    vb = [mx - (mx - vb[0]) * f, my - (my - vb[1]) * f, vb[2] * f, vb[3] * f]; setVb();
  }, { passive: false });
  const partAt = (e) => { const [mode, i] = (e?.dataset?.part || '').split(':'); return mode ? { mode, i: Number(i) } : null; };
  const stripAt = (e) => (e?.dataset?.strip == null ? null : Number(e.dataset.strip));
  // Two fingers: pinch to zoom about the point between them, and move with it.
  const fingers = new Map(); let pinch = null;
  const span = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  const lift = (ev) => { fingers.delete(ev.pointerId); if (fingers.size < 2) pinch = null; };
  svg.addEventListener('pointerdown', (ev) => { cancelAnimationFrame(glide); fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); if (fingers.size === 2 && vb) { pinch = { ...span(), vb: vb.slice() }; dragging = null; return svg.setPointerCapture(ev.pointerId); } if (fingers.size > 2) return; dragging = { x: ev.clientX, y: ev.clientY, vb: vb?.slice(), code: ev.target?.dataset?.code || null, part: partAt(ev.target), strip: stripAt(ev.target) }; moved = false; svg.setPointerCapture(ev.pointerId); svg.style.cursor = 'grabbing'; });
  svg.addEventListener('pointermove', (ev) => {
    if (fingers.has(ev.pointerId)) fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pinch) {
      const now = span(), r = svg.getBoundingClientRect(), f = pinch.d / now.d, w = pinch.vb[2] * f, h = pinch.vb[3] * f;
      const px = pinch.vb[0] + ((pinch.x - r.left) / r.width) * pinch.vb[2], py = pinch.vb[1] + ((pinch.y - r.top) / r.height) * pinch.vb[3];
      vb = [px - ((now.x - r.left) / r.width) * w, py - ((now.y - r.top) / r.height) * h, w, h]; return setVb();
    }
    if (dragging && vb) {
      const dx = ev.clientX - dragging.x, dy = ev.clientY - dragging.y; if (Math.hypot(dx, dy) > 4) moved = true;
      const r = svg.getBoundingClientRect(); vb = [dragging.vb[0] - (dx / r.width) * vb[2], dragging.vb[1] - (dy / r.height) * vb[3], vb[2], vb[3]]; setVb(); return;
    }
    const code = ev.target?.dataset?.code, strip = stripAt(ev.target); const e = strip != null ? { b: strips.find((s) => s.strip === strip) } : beamEls.find((x) => x.code === code);
    const at = () => { const r = svg.getBoundingClientRect(), x = vb[0] + ((ev.clientX - r.left) / r.width) * vb[2], y = -(vb[1] + ((ev.clientY - r.top) / r.height) * vb[3]), dx = e.b.EndX - e.b.StartX, dy = e.b.EndY - e.b.StartY; return Math.min(1, Math.max(0, ((x - e.b.StartX) * dx + (y - e.b.StartY) * dy) / (dx * dx + dy * dy))); };
    onHover?.(strip != null ? { strip, along: at(), x: ev.clientX, y: ev.clientY } : e ? { along: at(), code: e.code, section: sizeOfBeam(e.b), state: stateOf(e.b.Overall), x: ev.clientX, y: ev.clientY } : partAt(ev.target) ? { part: partAt(ev.target), x: ev.clientX, y: ev.clientY } : null);
  });
  svg.addEventListener('pointercancel', (ev) => { lift(ev); dragging = null; });
  svg.addEventListener('pointerup', (ev) => { lift(ev); svg.style.cursor = 'grab'; const was = dragging; dragging = null; if (was && !moved) onPick?.(was.code, was.part, was.strip); });
  svg.addEventListener('pointerleave', () => onHover?.(null));
  new ResizeObserver(() => { if (vb) { noteScale = 0; fit(); setVb(); } }).observe(host);
  return { setData, select, focus, reframe() { vb = null; } };
}
