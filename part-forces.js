// Forces of the columns, the walls and the design strips of the slabs (spec docs/specs/web-layers.md, section 2). dcviet does not read them yet: only the sample building has them, made up.
// Drawing and words only: every value shown is one of the values given; the page integrates nothing and averages nothing.
import { LOCALE, vi } from './lang.js';
import { PART_FORCES, diagramOf, fmt } from './forces.js';
import { nameOfPart, lengthOf } from './parts.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GROUP = { Column: vi('cột'), Wall: vi('vách'), strip: vi('dải') };

/** One story. verts: its columns and walls; slabs: for the level of the strips; members, strips: the answers. */
export function partForces({ verts, slabs, members, strips }) {
  const byKey = new Map(members.map((m) => [m.Kind + '|' + m.Label, m])), made = new Map(), level = Math.max(0, ...slabs.map((s) => s.ElevationMm || 0));
  const line = (mode, i) => (mode === 'slab' ? strips[i] : byKey.get(verts[i].Kind + '|' + verts[i].Label)), nameAt = (mode, i) => (mode === 'slab' ? strips[i].Name : nameOfPart('vert', verts[i]));
  const of = (mode, i, kind) => { const key = mode + i + kind; if (!made.has(key)) made.set(key, diagramOf(line(mode, i), kind, PART_FORCES[mode][kind])); return made.get(key); };
  const group = (mode, i) => (mode === 'slab' ? 'strip' : verts[i].Kind === 'Wall' ? 'Wall' : 'Column');
  const shown = (mode, layer) => (mode === 'slab' ? strips : verts).map((x, i) => i).filter((i) => mode !== 'slab' || strips[i].Layer === layer);
  /** The largest ordinate of each kind of part: a wall is not drawn on the scale of a column, or the columns would vanish. */
  const peaks = (mode, layer, kind) => { const out = {}; for (const i of shown(mode, layer)) { const g = group(mode, i); out[g] = Math.max(out[g] || 0, of(mode, i, kind)?.peak || 0); } return out; };
  /** The value furthest from zero, with its sign. */
  const worst = (d) => (d ? [...d.hi, ...d.lo].reduce((a, v) => (Math.abs(v) > Math.abs(a) ? v : a), 0) : null);
  /** The two directions of a column or a wall in plan: 2 along its depth or its length, 3 across. */
  const axisOf = (v, dir) => { const a = (v.Kind === 'Wall' ? Math.atan2(v.EndY - v.StartY, v.EndX - v.StartX) : ((v.Rotation || 0) * Math.PI) / 180) + (dir === 3 ? Math.PI / 2 : 0); return [Math.cos(a), Math.sin(a)]; };
  const centre = (v) => (v.Kind === 'Wall' ? [(v.StartX + v.EndX) / 2, (v.StartY + v.EndY) / 2] : [v.CenterX, v.CenterY]);
  const layers = [...new Set(strips.map((s) => s.Layer))];
  return {
    of, worst, layers, nameAt,
    /** On the plan a column is a point: a disc (P, T) or a bar in the direction of the force, as large as its value. */
    marks(kind, own) {
      const peak = peaks('vert', '', kind), dir = PART_FORCES.vert[kind].dir;
      return new Map(verts.map((v, i) => { const d = of('vert', i, kind), [x, y] = centre(v), size = d ? (own ? 1 : d.peak / (peak[group('vert', i)] || 1)) : 0; return [v, { i, x, y, dir: dir && axisOf(v, dir), size, text: d ? fmt(worst(d)) : '' }]; }));
    },
    strips(kind, layer, own, high, picked) {
      const peak = peaks('slab', layer, kind).strip || 1;
      return shown('slab', layer).map((i) => { const s = strips[i], d = of('slab', i, kind); return { ...s, strip: i, d, k: high / (own ? d?.peak || 1 : peak), faint: picked != null && picked !== i }; });
    },
    /** For the 3D view: a, b, out in mm and in directions of the model. A column carries its diagram in the plane of the force, a strip in the vertical plane, positive downwards as on the beams. */
    sheets(mode, kind, layer, own, picked) {
      const peak = peaks(mode, layer, kind);
      return shown(mode, layer).filter((i) => of(mode, i, kind) && (picked == null || picked === i)).map((i) => {
        const d = of(mode, i, kind), k = (mode === 'slab' ? 1.5 : 1.2) / (own ? d.peak || 1 : peak[group(mode, i)] || 1);
        if (mode === 'slab') { const s = strips[i]; return { d, k, axis: { a: [s.StartX, s.StartY, level], b: [s.EndX, s.EndY, level], out: [0, 0, -1], width: s.WidthMm, strip: i } }; }
        const v = verts[i], [x, y] = centre(v), [ux, uy] = axisOf(v, PART_FORCES.vert[kind].dir || 2);
        return { d, k, axis: { a: [x, y, v.BottomZ], b: [x, y, v.TopZ], out: [ux, uy, 0], part: { mode: 'vert', i } } };
      });
    },
    note(mode, kind, layer) {
      const f = PART_FORCES[mode][kind], peak = peaks(mode, layer, kind), combos = [...new Set((mode === 'slab' ? strips : members).map((l) => l.Combo))];
      return vi`${mode === 'slab' ? vi`Sàn · dải ${layer}` : vi('Cột, vách')} · ${f.name}, ${f.unit} · bao TTGH I${combos.length === 1 ? ` (${combos[0]})` : ''} · lớn nhất: ${Object.entries(peak).map(([g, v]) => `${GROUP[g]} ${fmt(v)}`).join(' · ')}${Object.keys(peak).length > 1 ? vi(' (tỉ lệ riêng)') : ''}${f.over && ' · ' + f.over}`;
    },
    /** All the forces of one part, for its card. */
    rows: (mode, i) => Object.entries(PART_FORCES[mode]).map(([k, f]) => { const d = of(mode, i, k); return [f.name, d ? `${fmt(Math.max(...d.hi))} / ${fmt(Math.min(...d.lo))} ${f.unit}` : vi('chưa có')]; }),
    /** The parts of the story by the size of one force; a row picks its part. */
    table(mode, kind, layer, story, picked) {
      const f = PART_FORCES[mode][kind], all = shown(mode, layer).map((i) => ({ i, d: of(mode, i, kind) })).filter((x) => x.d).sort((a, b) => b.d.peak - a.d.peak);
      return `<h3>${mode === 'slab' ? vi`Dải ${esc(layer)}` : vi('Cột, vách')} · ${esc(story)}</h3><div class="bsub">${esc(f.name)}, ${f.unit}</div><table class="ptab"><thead><tr><th>${mode === 'slab' ? vi('Dải') : vi('Cấu kiện')}</th><th>Max</th><th>Min</th></tr></thead><tbody>`
        + all.map(({ i, d }) => `<tr ${mode === 'slab' ? 'data-strip' : 'data-member'}="${i}" class="${picked === i ? 'sel' : ''}"><td>${esc(nameAt(mode, i))}</td><td>${fmt(Math.max(...d.hi))}</td><td>${fmt(Math.min(...d.lo))}</td></tr>`).join('') + '</tbody></table>';
    },
    stripHead(i) { const s = strips[i]; return vi`<h3>Dải đang chọn</h3><div class="bhead"><div class="bcode">${esc(s.Name)}</div></div><div class="bsub">Lớp ${esc(s.Layer)} · rộng ${s.WidthMm.toLocaleString(LOCALE)} mm · dài ${Math.round(lengthOf(s)).toLocaleString(LOCALE)} mm</div>`; },
  };
}
