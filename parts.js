// Columns, walls and slabs of a story, and its beams beside Revit: how they are named, grouped, coloured and written in the card. Display only: sizes, levels, areas and the comparison with Revit are what dcviet
// returned (vertical__geometry, slabs__geometry, beam__geometry); this page counts and adds them up, and measures the length of a wall or a beam between the two ends given.
import { LOCALE, said, vi } from './lang.js';
import { piecesOf, sizeOfBeam } from './steps.js';
import { tone, isLight } from './theme.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, digits = 0) => Number(v || 0).toLocaleString(LOCALE, { maximumFractionDigits: digits });
const level = (mm) => (mm == null ? null : (mm > 0 ? '+' : mm < 0 ? '−' : '±') + (Math.abs(mm) / 1000).toFixed(3) + ' m');
const kv = (k, v) => (v == null || v === '' ? '' : `<div class="kv"><span>${esc(k)}</span><span>${esc(v)}</span></div>`);

const isWall = (v) => v.Kind === 'Wall';
export const lengthOf = (w) => Math.hypot(w.EndX - w.StartX, w.EndY - w.StartY);
/** The size a part is grouped by: [key, text, rank]. A package made before the sizes were written still has the numbers they come from. */
function sizeOf(mode, x) {
  if (mode === 'slab') return x.ThicknessMm ? [String(x.ThicknessMm), num(x.ThicknessMm, 1) + ' mm', x.ThicknessMm] : ['?', vi('chưa rõ bề dày'), 1e9];
  if (isWall(x)) return ['w' + x.Thickness, vi('Vách ') + num(x.Thickness, 1), x.Thickness || 0];
  const text = x.Shape === 'Circular' ? 'D' + num(x.Depth, 1) : x.Depth ? `${num(x.Depth, 1)}×${num(x.Width, 1)}` : x.Section || vi('khác');
  return ['c' + text, vi('Cột ') + text, 1e6 + (x.Depth || 0) * (x.Width || x.Depth || 0), text];
}
// The words of dcviet (SUP-R34, SLC-R05) in the order a reader looks for them; the colours are those of the comparison of the steel: orange = differs, never the red of a failed check.
const COMPARE = {
  slab: { ThicknessDiffers: [vi('Lệch bề dày'), '#ffa03a'], Mixed: [vi('Chồng nhiều sàn khác bề dày'), '#ffcf5a'], RevitMissing: [vi('Revit không có sàn'), '#c58bff'], NotComparable: [vi('Chưa so được'), '#8a94a8'], Match: [vi('Khớp bề dày'), '#3ddc84'] },
  // dcviet looks for the same kind only: a wall of ETABS drawn as a column in Revit is "without counterpart" too, so the words must not say Revit lacks it.
  // A beam: b × h of the linked Revit beam against the b × h dcviet designs with (consistency.status, CNS-R03).
  beam: { Differs: [vi('Lệch b × h'), '#ffa03a'], NotLinked: [vi('Chưa ghép dầm Revit'), '#c58bff'], NotRead: [vi('Chưa rõ tiết diện Revit'), '#ffcf5a'], NotCompared: [vi('Dầm ghép, không so'), '#8a94a8'], Agrees: [vi('Khớp b × h'), '#3ddc84'] },
  vert: { 'Lệch tiết diện': [vi('Lệch tiết diện'), '#ffa03a'], 'Lệch': [vi('Lệch vị trí'), '#ffcf5a'], 'Không có bên kia': [vi('Không thấy cùng loại trong Revit'), '#c58bff'], 'Khớp': [vi('Khớp'), '#3ddc84'] },
};
function compareOf(mode, x) { const known = COMPARE[mode][x.Compare]; return known ? [x.Compare, known[0], known[1]] : [x.Compare || '?', x.Compare || vi('Chưa so'), '#8a94a8']; }
export const isCompared = (list) => list.some((x) => x.Compare);

/** Thin to thick on one hue, so that the order of the sizes is seen; the exact size is written on the part and in the table. */
const ramp = (i, n) => { const t = n > 1 ? i / (n - 1) : 0.5; return isLight() ? `hsl(${208 + t * 14}, 68%, ${Math.round(57 - t * 31)}%)` : `hsl(${212 - t * 26}, 78%, ${Math.round(46 + t * 38)}%)`; };

/** The groups of the parts of a story and the colour of each part. mode: 'slab' | 'vert' | 'beam' (by 'compare' only); by: 'size' | 'compare'; only: the group shown alone, or null. */
export function pictureOf(mode, list, by, only) {
  const groups = new Map(), of = (x) => (by === 'compare' ? compareOf(mode, x) : sizeOf(mode, x));
  for (const x of list) {
    const [key, label, extra] = of(x), g = groups.get(key) || groups.set(key, { key, label, extra, n: 0, area: 0, length: 0 }).get(key);
    g.n++; g.area += x.AreaM2 || 0; if (mode === 'beam' || (mode === 'vert' && isWall(x))) g.length += lengthOf(x);
  }
  const order = Object.keys(COMPARE[mode]), all = [...groups.values()].sort((a, b) => (by === 'compare' ? (order.indexOf(a.key) + 99) % 99 - (order.indexOf(b.key) + 99) % 99 : a.extra - b.extra));
  all.forEach((g, i) => { g.color = by === 'compare' ? tone(g.extra) : ramp(i, all.length); });
  const color = Object.fromEntries(all.map((g) => [g.key, g.color])), alone = only != null && groups.has(only) ? only : null;
  return { groups: all, only: alone, paint: (x) => { const key = of(x)[0]; return { color: color[key], off: alone != null && key !== alone }; } };
}
export const groupChips = (p) => p.groups.map((g) => `<span class="chip2 ${p.only != null && p.only !== g.key ? 'off' : ''}" style="--c:${g.color}" data-pg="${esc(g.key)}"><b>${g.n}</b>${esc(g.label)}</span>`).join('');

export const nameOfPart = (mode, x) => (mode === 'slab' ? x.Name || vi('Sàn') : x.PierLabel || x.Label || (isWall(x) ? vi('Vách') : vi('Cột')));
/** What stands on the part in the plan: the thickness on a slab (ETABS ≠ Revit where the two differ and are being compared), the name on a wall or a column. */
export const noteOfPart = (mode, x, by) => (mode === 'slab' ? (x.ThicknessMm ? num(x.ThicknessMm, 1) : '') + (by === 'compare' && x.Compare === 'ThicknessDiffers' ? '≠' + num(x.RevitThicknessMm, 1) : '') : nameOfPart(mode, x));
export const tipOfPart = (mode, x) => (mode === 'slab' ? [vi('Sàn ') + (x.Name || ''), sizeOf(mode, x)[1], x.PropertyName] : [(isWall(x) ? vi('Vách ') : vi('Cột ')) + nameOfPart(mode, x), isWall(x) ? 't = ' + num(x.Thickness, 1) : sizeOf(mode, x)[3], x.Material]).filter(Boolean).join(' · ');

const side = (v) => num(v, 1).replaceAll('.', ''), sizeText = (b, h) => (b && h ? side(b) + '×' + side(h) : null);
/** What stands under the name of a beam that differs: dcviet ≠ Revit. */
export const noteOfBeam = (b) => (b.Compare === 'Differs' ? `${sizeText(b.Width, b.Height)} ≠ ${sizeText(b.RevitWidth, b.RevitHeight)}` : '');
export const tipOfBeam = (b) => [sizeOfBeam(b), compareOf('beam', b)[1], b.Compare === 'Differs' && 'Revit ' + sizeText(b.RevitWidth, b.RevitHeight)].filter(Boolean).join(' · ');
/** The rows of the picked beam (its beam__geometry line) about Revit; name: its Mark. */
export const beamAgainstRevit = (b, name) => (b?.Compare ? vi('<div class="sect">So với Revit</div>') + kv(vi('Kết quả'), compareOf('beam', b)[1]) + kv('b × h DCFrame', piecesOf(b) ? sizeOfBeam(b) : sizeText(b.Width, b.Height)) + kv('b × h Revit', sizeText(b.RevitWidth, b.RevitHeight)) + kv(vi('Loại dầm Revit'), b.RevitSection) + (b.Compare === 'NotLinked' ? '' : kv(vi('Tên Revit'), name)) : '');

/** The card of the picked part. compare: whether this reader is given the comparison with Revit. */
export function partCard(mode, x, compare) {
  const revit = compare && x.Compare ? vi('<div class="sect">So với Revit</div>') + kv(vi('Kết quả'), compareOf(mode, x)[1]) + kv('Revit', [x.RevitName, mode === 'slab' ? x.RevitThicknessMm && num(x.RevitThicknessMm, 1) + ' mm' : x.RevitSection].filter(Boolean).join(' · ')) + kv(vi('Chi tiết'), said(x.CompareDetail)) + (x.Compare === 'Không có bên kia' ? vi('<p class="dim">DCFrame chỉ so vách với tường và cột với cột: vách ETABS vẽ thành cột trong Revit cũng rơi vào nhóm này.</p>') : '') : '';
  const head = (kind, name, sub) => vi`<h3>${kind} đang chọn</h3><div class="bhead"><div class="bcode">${esc(name)}</div></div><div class="bsub">${esc(sub)}</div>`;
  if (mode === 'slab') return head(vi('Sàn'), nameOfPart(mode, x), [sizeOf(mode, x)[1], x.AreaM2 && num(x.AreaM2, 1) + ' m²'].filter(Boolean).join(' · '))
    + kv(vi('Loại sàn'), x.PropertyName) + kv(vi('Bề dày'), sizeOf(mode, x)[1]) + kv(vi('Diện tích'), x.AreaM2 ? num(x.AreaM2, 2) + ' m²' : null) + kv(vi('Cao độ'), level(x.ElevationMm)) + kv(vi('Lỗ mở'), x.Openings?.length || null) + (x.Simulated ? kv(vi('Nguồn'), vi('sàn dựng trong DCFrame')) : '') + revit;
  const wall = isWall(x), size = wall ? `t = ${num(x.Thickness, 1)} mm` : sizeOf(mode, x)[3];
  return head(wall ? vi('Vách') : vi('Cột'), nameOfPart(mode, x), [size, wall ? vi('dài ') + num(lengthOf(x)) + ' mm' : '', x.Material].filter(Boolean).join(' · '))
    + kv(vi('Vị trí trục'), x.Grid?.replaceAll('~', ' – ').replace('/', ' / ')) + (x.PierLabel ? kv(vi('Nhãn pier'), x.PierLabel) : '') + kv(vi('Tên trong ETABS'), x.Label) + kv(vi('Tiết diện'), x.SectionName) + kv(vi('Vật liệu'), x.Material)
    + kv(vi('Chiều cao'), x.TopZ > x.BottomZ ? num(x.TopZ - x.BottomZ) + ' mm' : null) + kv(vi('Cao độ chân'), level(x.BottomZ)) + kv(vi('Cao độ đỉnh'), level(x.TopZ)) + (!wall && x.Rotation ? kv(vi('Góc xoay'), num(x.Rotation, 1) + '°') : '') + revit;
}

const tally = (list, of) => { const m = new Map(); for (const x of list) { const k = of(x); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
/** The card while nothing is picked: the groups of the story as a table (a row shows its group alone, as its chip does). note: what dcviet says of the story as a whole. */
export function summaryCard(mode, story, list, p, by, note) {
  const slab = mode === 'slab', beam = mode === 'beam', walls = slab || beam ? 0 : list.filter(isWall).length, columns = slab || beam ? 0 : list.length - walls;
  const sum = (g) => (slab ? num(g.area, 1) : g.length ? num(g.length / 1000, 1) : '');
  const rows = p.groups.map((g) => `<tr data-pg="${esc(g.key)}" class="${p.only != null && p.only !== g.key ? 'off' : ''}"><td><i style="background:${g.color}"></i>${esc(g.label)}</td><td>${g.n}</td><td>${sum(g)}</td></tr>`).join('');
  const total = beam ? vi`${list.length} dầm` : slab ? vi`${list.length} tấm · ${num(p.groups.reduce((a, g) => a + g.area, 0), 1)} m²` : [walls && walls + vi(' tấm vách'), columns && columns + vi(' cột')].filter(Boolean).join(' · ');
  const more = beam ? [] : slab ? tally(list, (x) => x.PropertyName) : tally(list, (x) => x.Material);
  return `<h3>${beam ? vi('Dầm') : slab ? vi('Sàn') : vi('Cột, vách')} · ${esc(story)}</h3><div class="bsub">${total}</div>`
    + vi`<table class="ptab"><thead><tr><th>${by === 'compare' ? vi('So với Revit') : slab ? vi('Bề dày') : vi('Tiết diện')}</th><th>Số</th><th>${slab ? 'm²' : vi('dài, m')}</th></tr></thead><tbody>${rows}</tbody></table>`
    + (more.length ? `<div class="sect">${slab ? vi('Loại sàn') : vi('Vật liệu')}</div>` + more.map(([k, n]) => kv(k, n)).join('') : '')
    + (note || []).filter(Boolean).map((t) => `<p class="dim">${esc(t)}</p>`).join('');
}
