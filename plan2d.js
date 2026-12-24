// Real plan of one story (SVG): slabs, beams, columns and walls at their true coordinates. Drawing only: every number comes from dcviet.
// ETABS (x, y) -> SVG (x, -y) so that +Y points up the screen. Zoom with the wheel, pan by dragging, click a beam to select it.
import { TINT, CURVE, fmt } from './forces.js';
import { tone, tinted } from './theme.js';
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
  let vb = null, beamEls = [], notes = [], values = [], noteScale = 0, dragging = null, moved = false, glide = 0;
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
      const area = el('path', { d: own.map((p) => `M${X(p.pts[0][0]).toFixed(1)} 0L${path(p.pts)}L${X(p.pts[p.pts.length - 1][0]).toFixed(1)} 0Z`).join(''), fill: TINT[state], 'fill-opacity': 0.27 }, g);
      area.dataset.code = b.Code;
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

  /** data: { beams, verts: columns and walls, slabs, partMode: '' | 'vert' | 'slab', paint(part) → { color, off }, partNote(mode, part), part: the picked { mode, i }, partsOpen: whether they can be picked }, selCode: code of the selected beam */
  function setData(data, selCode) {
    svg.replaceChildren(); beamEls = []; notes = []; values = []; noteScale = 0; if (data.reframe) cancelAnimationFrame(glide); // a redraw of the same story must not stop a glide halfway
    const all = [];
    const gSlab = el('g', {}, svg), gGlow = el('use', { href: '#gBeam', style: 'filter:blur(7px);opacity:var(--glow,.75);pointer-events:none' }, svg), gBeam = el('g', { id: 'gBeam' }, svg), gVert = el('g', {}, svg), gFill = el('g', { style: 'cursor:pointer' }, svg), gLine = el('g', { 'pointer-events': 'none' }, svg), gText = el('g', { 'font-family': 'JetBrains Mono, Cascadia Mono, Consolas, monospace', 'font-size': 220, 'pointer-events': 'none', fill: tone('#a9b8cd') }, svg), gVal = el('g', { 'font-family': 'JetBrains Mono, Cascadia Mono, Consolas, monospace', 'pointer-events': 'none' }, svg);
    const picked = (mode, i) => data.part?.mode === mode && data.part.i === i, open = (e, mode, i) => { if (data.partsOpen) { e.dataset.part = mode + ':' + i; e.style.cursor = 'pointer'; } };
    // A name of a part: upright, at x, y of the drawing, turned by deg; it hides where the part looks narrower than the text.
    const mark = (text, x, y, room, color, deg = 0, base = 75) => { if (!text) return; const g = el('g', { 'font-size': 220, 'text-anchor': 'middle' }, gText), t = el('text', { x: 0, y: base, fill: color, 'font-weight': 700, stroke: tone('#070b12'), 'stroke-width': 50, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, g); t.textContent = text; notes.push({ g, size: 220, px: 10, room, chars: text.length, at: `translate(${x} ${y}) rotate(${deg})` }); };
    // The largest first: a small slab inside the outline of another stays on top, to be seen and picked.
    for (const [i, s] of (data.slabs || []).map((s, i) => [i, s]).sort((a, b) => (b[1].AreaM2 || 0) - (a[1].AreaM2 || 0))) {
      const p = pts(s.Corners); if (p.length < 3) continue;
      let d = 'M' + p.map(([x, y]) => `${x} ${-y}`).join('L') + 'Z';
      for (const h of s.Openings || []) { const hp = pts(h); if (hp.length >= 3) d += 'M' + hp.map(([x, y]) => `${x} ${-y}`).join('L') + 'Z'; }
      const own = data.partMode === 'slab' ? data.paint(s) : null, on = picked('slab', i);
      const shape = el('path', { d, 'fill-rule': 'evenodd', fill: own ? own.color : tone('#2a4a7a'), 'fill-opacity': own ? (own.off ? 0.05 : on ? 0.75 : 0.42) : on ? 0.5 : 0.16, stroke: on ? tone('#7df3ff') : own ? own.color : tone('#4f78b8'), 'stroke-opacity': on ? 1 : own ? (own.off ? 0.15 : 0.9) : 0.45, 'stroke-width': on ? 3 : 1, 'vector-effect': 'non-scaling-stroke' }, gSlab);
      if (s.Simulated) shape.setAttribute('stroke-dasharray', '3 4'); // drawn in dcviet, not in ETABS yet
      open(shape, 'slab', i);
      if (own && !own.off) { const h = heart(p); mark(data.partNote('slab', s), h.x, -h.y, h.room * 0.9, tone('#ffffff')); }
      p.forEach(([x, y]) => all.push([x, -y]));
    }
    for (const b of data.beams || []) {
      const x1 = b.StartX, y1 = -b.StartY, x2 = b.EndX, y2 = -b.EndY, len = Math.hypot(x2 - x1, y2 - y1); if (len < 1) continue;
      const w = Math.max(b.Width || 300, 120);
      const g = el('g', { transform: `translate(${x1} ${y1}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`, style: 'cursor:pointer' }, gBeam);
      const c = data.colors?.[b.Code] || COLORS[stateOf(b.Overall)] || COLORS.notcalculated;
      if (data.dim?.has(b.Code)) g.setAttribute('opacity', 0.15); else if (data.partMode) g.setAttribute('opacity', data.partMode === 'slab' ? 0.35 : 0.5);
      const r = el('rect', { x: 0, y: -w / 2, width: len, height: w, fill: c, 'fill-opacity': 0.3, stroke: c, 'stroke-width': 1.6, 'vector-effect': 'non-scaling-stroke' }, g);
      g.dataset.code = b.Code; r.dataset.code = b.Code; beamEls.push({ r, code: b.Code, c, b });
      all.push([x1, y1], [x2, y2]);
      if (data.partMode) continue; // the columns, walls or slabs are in front: the names of the beams are under the mouse
      const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, flipped = ang > 89.9 || ang < -90.1, up = flipped ? 1 : -1;
      // A note stands at x along the beam, on its screen-upper (side -1), screen-lower (1) edge or on its axis (0), upright: each line is [dy, text, colour, bold] in that frame.
      const note = (x, side, size, px, lines, room) => {
        const shown = lines.filter((l) => l[1]); if (!shown.length) return;
        const g = el('g', { 'font-size': size, 'text-anchor': 'middle' }, gText);
        for (const [dy, str, color, bold] of shown) { const t = el('text', { x: 0, y: dy }, g); t.textContent = str; if (color) t.setAttribute('fill', color); if (color || bold) t.setAttribute('font-weight', 700); }
        notes.push({ g, size, px, room, chars: Math.max(...shown.map((l) => l[1].length)), at: `translate(${x1} ${y1}) rotate(${ang}) translate(${x} ${side * -up * (w / 2)})${flipped ? ' rotate(180)' : ''}` });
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
      if (st && data.steelCodes?.has(b.Code)) {
        // Three positions Trái · Giữa · Phải at 1/6, 1/2, 5/6 of the length from end I (spec PDO-R31 a): top lines on the screen-upper side, bottom lines and the stirrup on the lower side.
        const size = 150, step = 190, room = len / 3;
        note(len / 2, 0, size, 8, [[55, title, tone('#ffffff')]], len);
        if (!st.HasRebar) note(len / 2, -1, size, 9, [[-60, 'Chưa nhập thép']], len);
        else (st.Positions || []).forEach((q, i) => {
          const x = len * [1 / 6, 1 / 2, 5 / 6][i], top = q.Top || [], bottom = q.Bottom || [];
          note(x, -1, size, 9, top.map((t, k) => [-60 - (top.length - 1 - k) * step, t, q.TopDiffers ? tone('#ffa03a') : '']), room);
          note(x, 1, size, 9, [...bottom.map((t, k) => [200 + k * step, t, q.BottomDiffers ? tone('#5cb0ff') : '']), [200 + bottom.length * step, q.Stirrup || 'đai: –', q.StirrupChanges ? tone('#e0b48a') : '', q.StirrupChanges]], room);
        });
      }
    }
    const solid = (v, i, mode = data.partMode === 'vert' ? data.paint(v) : null) => ({ fill: picked('vert', i) ? tone('#7df3ff') : mode ? mode.color : tone('#dbe6f6'), 'fill-opacity': mode?.off ? 0.18 : 0.9, stroke: picked('vert', i) ? tone('#7df3ff') : 'transparent', 'stroke-width': picked('vert', i) ? 5 : 9, 'vector-effect': 'non-scaling-stroke' }); // the unseen edge makes a thin wall easier to pick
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
    if (all.length) {
      const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const pad = Math.max(maxX - minX, maxY - minY) * 0.04 + 400;
      if (!vb || data.reframe) vb = [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad];
      fit();
    }
    values.sort((p, q) => q.size - p.size);
    select(selCode);
    if (vb) setVb();
  }
  function fit() { // keep the viewBox aspect equal to the host so the plan is not stretched
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight), cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2;
    const k = Math.max(vb[2] / w, vb[3] / h); vb = [cx - (w * k) / 2, cy - (h * k) / 2, w * k, h * k];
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
  function select(code) { for (const e of beamEls) { const on = code && e.code === code; e.r.setAttribute('fill-opacity', on ? 0.75 : 0.3); e.r.setAttribute('stroke-width', on ? 3.2 : 1.6); } }

  svg.addEventListener('wheel', (ev) => {
    ev.preventDefault(); if (!vb) return; cancelAnimationFrame(glide);
    const r = svg.getBoundingClientRect(), f = Math.exp(ev.deltaY * 0.0015);
    const mx = vb[0] + ((ev.clientX - r.left) / r.width) * vb[2], my = vb[1] + ((ev.clientY - r.top) / r.height) * vb[3];
    vb = [mx - (mx - vb[0]) * f, my - (my - vb[1]) * f, vb[2] * f, vb[3] * f]; setVb();
  }, { passive: false });
  const partAt = (e) => { const [mode, i] = (e?.dataset?.part || '').split(':'); return mode ? { mode, i: Number(i) } : null; };
  // Two fingers: pinch to zoom about the point between them, and move with it.
  const fingers = new Map(); let pinch = null;
  const span = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  const lift = (ev) => { fingers.delete(ev.pointerId); if (fingers.size < 2) pinch = null; };
  svg.addEventListener('pointerdown', (ev) => { cancelAnimationFrame(glide); fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); if (fingers.size === 2 && vb) { pinch = { ...span(), vb: vb.slice() }; dragging = null; return svg.setPointerCapture(ev.pointerId); } if (fingers.size > 2) return; dragging = { x: ev.clientX, y: ev.clientY, vb: vb?.slice(), code: ev.target?.dataset?.code || null, part: partAt(ev.target) }; moved = false; svg.setPointerCapture(ev.pointerId); svg.style.cursor = 'grabbing'; });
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
    const code = ev.target?.dataset?.code; const e = beamEls.find((x) => x.code === code);
    const at = () => { const r = svg.getBoundingClientRect(), x = vb[0] + ((ev.clientX - r.left) / r.width) * vb[2], y = -(vb[1] + ((ev.clientY - r.top) / r.height) * vb[3]), dx = e.b.EndX - e.b.StartX, dy = e.b.EndY - e.b.StartY; return Math.min(1, Math.max(0, ((x - e.b.StartX) * dx + (y - e.b.StartY) * dy) / (dx * dx + dy * dy))); };
    onHover?.(e ? { along: at(), code: e.code, section: `${e.b.Width}×${e.b.Height}`, state: stateOf(e.b.Overall), x: ev.clientX, y: ev.clientY } : partAt(ev.target) ? { part: partAt(ev.target), x: ev.clientX, y: ev.clientY } : null);
  });
  svg.addEventListener('pointercancel', (ev) => { lift(ev); dragging = null; });
  svg.addEventListener('pointerup', (ev) => { lift(ev); svg.style.cursor = 'grab'; const was = dragging; dragging = null; if (was && !moved) onPick?.(was.code, was.part); });
  svg.addEventListener('pointerleave', () => onHover?.(null));
  new ResizeObserver(() => { if (vb) { noteScale = 0; fit(); setVb(); } }).observe(host);
  return { setData, select, focus, reframe() { vb = null; } };
}
