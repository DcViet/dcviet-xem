// Additional steel of the slabs (spec docs/specs/web-layers.md, section 2): groups of bars, top and bottom, along X and along Y, in the notation of dcviet's slab steel sheet (label Ø14-150-T,
// arrow across the spread zone, lengths from the beam faces). The uniform layers are words only: they are not drawn. dcviet does not answer this yet: only the sample building has it, made up.
// Drawing and words: diameters, spacings, numbers and lengths are those given.
import { LOCALE, vi } from './lang.js';
import { tone } from './theme.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => Number(v || 0).toLocaleString(LOCALE, { maximumFractionDigits: 0 });
const kv = (k, v) => `<div class="kv"><span>${esc(k)}</span><span>${esc(v)}</span></div>`;
const FACE = { Top: vi('trên'), Bottom: vi('dưới') }, COLORS = ['#4da3ff', '#b6dd4e', '#3fd0d0', '#ff9a4a', '#c08bff', '#ffcf5a', '#3ddc84'];
const sizeOf = (g) => `Ø${g.Diameter}-${g.Spacing}`, labelOf = (g) => `${sizeOf(g)}-${g.Face === 'Top' ? 'T' : 'B'}`;
const nameOf = (g) => `${g.Strip} · ${g.Face === 'Top' ? vi('gối') : vi('nhịp')} ${g.Place}`;

/** groups: the bar groups of one story; base: { Top, Bottom } → the uniform layer { Diameter, Spacing }. */
export function slabSteel({ groups, base }) {
  const sizes = [...new Map(groups.map((g) => [sizeOf(g), g])).values()].sort((a, b) => a.Diameter - b.Diameter || b.Spacing - a.Spacing).map(sizeOf);
  const color = (g) => tone(COLORS[sizes.indexOf(sizeOf(g)) % COLORS.length]); // one colour for one Ø and spacing on all four pictures of the story
  const shown = (face, dir) => groups.map((g, i) => ({ g, i })).filter(({ g }) => (face === 'both' || g.Face === face) && (dir === 'both' || g.Axis === dir));
  const uniform = (face) => (face === 'both' ? ['Top', 'Bottom'] : [face]).map((f) => vi`lớp ${FACE[f]} ${sizeOf(base[f])} hai phương`).join(', ');
  const off = (g, i, only, picked) => (only != null && sizeOf(g) !== only) || (picked != null && picked !== i);
  return {
    /** Whether the group, or a bar of that kind, is in the picture: a choice made on another layer does not empty this one. */
    has: (face, dir, i) => shown(face, dir).some((x) => x.i === i),
    hasKind: (face, dir, only) => shown(face, dir).some(({ g }) => sizeOf(g) === only),
    /** The chips: how many groups of each kind of bar are in the picture. */
    kinds(face, dir) { const list = shown(face, dir); return sizes.map((k) => ({ key: k, label: k, n: list.filter(({ g }) => sizeOf(g) === k).length, color: tone(COLORS[sizes.indexOf(k) % COLORS.length]) })).filter((x) => x.n); },
    /** For the plan and the 3D view alike; a group off is another kind than the one asked for, or not the picked one. */
    list: (face, dir, only, picked) => shown(face, dir).map(({ g, i }) => ({ ...g, strip: i, label: labelOf(g), color: color(g), off: off(g, i, only, picked), on: picked === i })),
    note: (face, dir) => vi`Sàn · thép gia cường ${face === 'both' ? vi('trên và dưới') : vi('lớp ') + FACE[face]}, ${dir === 'both' ? vi('hai phương') : vi('phương ') + dir} · rải đều (không vẽ): ${uniform(face)}`,
    tip: (i) => { const g = groups[i]; return vi`${nameOf(g)} · ${g.Count} thanh ${labelOf(g)} · dài ${num(g.Length)} · vùng rải ${num(g.ZoneWidth)}`; },
    table(face, dir, only, story) {
      return vi`<h3>Thép gia cường sàn · ${esc(story)}</h3><div class="bsub">${face === 'both' ? vi('Trên và dưới') : vi('Lớp ') + FACE[face]} · ${dir === 'both' ? vi('hai phương') : vi('phương ') + dir}</div><p class="dim">Rải đều, không vẽ: ${esc(uniform(face))}.</p><table class="ptab"><thead><tr><th>Vị trí</th><th>Thép</th><th>Dài</th></tr></thead><tbody>`
        + shown(face, dir).map(({ g, i }) => `<tr data-strip="${i}" class="${only != null && sizeOf(g) !== only ? 'off' : ''}"><td><i style="background:${color(g)}"></i>${esc(nameOf(g))}</td><td>${g.Count}${esc(sizeOf(g))}</td><td>${num(g.Length)}</td></tr>`).join('')
        + vi('</tbody></table><p class="dim">T: lớp trên, B: lớp dưới. Kích thước mm.</p>');
    },
    card(i) {
      const g = groups[i];
      return vi`<h3>Thép sàn đang chọn</h3><div class="bhead"><div class="bcode">${g.Count}${esc(labelOf(g))}</div></div><div class="bsub">${esc(nameOf(g))}</div>`
        + kv(vi('Lớp'), FACE[g.Face]) + kv(vi('Phương thanh'), g.Axis) + kv(vi('Đường kính'), g.Diameter + ' mm') + kv(vi('Bước'), g.Spacing + ' mm') + kv(vi('Số thanh'), g.Count) + kv(vi('Chiều dài thanh'), num(g.Length) + ' mm') + kv(vi('Vùng rải'), num(g.ZoneWidth) + ' mm')
        + (g.Face === 'Top' ? kv(vi('Từ mép dầm, hai bên'), [g.LeftExtent, g.RightExtent].map((v) => (v ? num(v) : '–')).join(' | ') + ' mm') : '') + vi`<div class="sect">Cộng với thép rải đều</div><p class="dim">${esc(uniform(g.Face))}.</p>`;
    },
  };
}
