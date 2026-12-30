// Columns, walls and slabs of a story, and its beams beside Revit: how they are named, grouped, coloured and written in the card. Display only: sizes, levels, areas and the comparison with Revit are what dcviet
// returned (vertical__geometry, slabs__geometry, beam__geometry); this page counts and adds them up, and measures the length of a wall or a beam between the two ends given.
import { piecesOf, sizeOfBeam } from './steps.js';
import { tone, isLight } from './theme.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, digits = 0) => Number(v || 0).toLocaleString('vi-VN', { maximumFractionDigits: digits });
const level = (mm) => (mm == null ? null : (mm > 0 ? '+' : mm < 0 ? '−' : '±') + (Math.abs(mm) / 1000).toFixed(3) + ' m');
const kv = (k, v) => (v == null || v === '' ? '' : `<div class="kv"><span>${esc(k)}</span><span>${esc(v)}</span></div>`);

const isWall = (v) => v.Kind === 'Wall';
export const lengthOf = (w) => Math.hypot(w.EndX - w.StartX, w.EndY - w.StartY);
/** The size a part is grouped by: [key, text, rank]. A package made before the sizes were written still has the numbers they come from. */
function sizeOf(mode, x) {
  if (mode === 'slab') return x.ThicknessMm ? [String(x.ThicknessMm), num(x.ThicknessMm, 1) + ' mm', x.ThicknessMm] : ['?', 'chưa rõ bề dày', 1e9];
  if (isWall(x)) return ['w' + x.Thickness, 'Vách ' + num(x.Thickness, 1), x.Thickness || 0];
  const text = x.Shape === 'Circular' ? 'D' + num(x.Depth, 1) : x.Depth ? `${num(x.Depth, 1)}×${num(x.Width, 1)}` : x.Section || 'khác';
  return ['c' + text, 'Cột ' + text, 1e6 + (x.Depth || 0) * (x.Width || x.Depth || 0)];
}
// The words of dcviet (SUP-R34, SLC-R05) in the order a reader looks for them; the colours are those of the comparison of the steel: orange = differs, never the red of a failed check.
const COMPARE = {
  slab: { ThicknessDiffers: ['Lệch bề dày', '#ffa03a'], Mixed: ['Chồng nhiều sàn khác bề dày', '#ffcf5a'], RevitMissing: ['Revit không có sàn', '#c58bff'], NotComparable: ['Chưa so được', '#8a94a8'], Match: ['Khớp bề dày', '#3ddc84'] },
  // dcviet looks for the same kind only: a wall of ETABS drawn as a column in Revit is "without counterpart" too, so the words must not say Revit lacks it.
  // A beam: b × h of the linked Revit beam against the b × h dcviet designs with (consistency.status, CNS-R03).
  beam: { Differs: ['Lệch b × h', '#ffa03a'], NotLinked: ['Chưa ghép dầm Revit', '#c58bff'], NotRead: ['Chưa rõ tiết diện Revit', '#ffcf5a'], NotCompared: ['Dầm ghép, không so', '#8a94a8'], Agrees: ['Khớp b × h', '#3ddc84'] },
  vert: { 'Lệch tiết diện': ['Lệch tiết diện', '#ffa03a'], 'Lệch': ['Lệch vị trí', '#ffcf5a'], 'Không có bên kia': ['Không thấy cùng loại trong Revit', '#c58bff'], 'Khớp': ['Khớp', '#3ddc84'] },
};
function compareOf(mode, x) { const known = COMPARE[mode][x.Compare]; return known ? [x.Compare, known[0], known[1]] : [x.Compare || '?', x.Compare || 'Chưa so', '#8a94a8']; }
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

export const nameOfPart = (mode, x) => (mode === 'slab' ? x.Name || 'Sàn' : x.PierLabel || x.Label || (isWall(x) ? 'Vách' : 'Cột'));
/** What stands on the part in the plan: the thickness on a slab (ETABS ≠ Revit where the two differ and are being compared), the name on a wall or a column. */
export const noteOfPart = (mode, x, by) => (mode === 'slab' ? (x.ThicknessMm ? num(x.ThicknessMm, 1) : '') + (by === 'compare' && x.Compare === 'ThicknessDiffers' ? '≠' + num(x.RevitThicknessMm, 1) : '') : nameOfPart(mode, x));
export const tipOfPart = (mode, x) => (mode === 'slab' ? ['Sàn ' + (x.Name || ''), sizeOf(mode, x)[1], x.PropertyName] : [(isWall(x) ? 'Vách ' : 'Cột ') + nameOfPart(mode, x), isWall(x) ? 't = ' + num(x.Thickness, 1) : sizeOf(mode, x)[1].slice(4), x.Material]).filter(Boolean).join(' · ');

const side = (v) => num(v, 1).replaceAll('.', ''), sizeText = (b, h) => (b && h ? side(b) + '×' + side(h) : null);
/** What stands under the name of a beam that differs: dcviet ≠ Revit. */
export const noteOfBeam = (b) => (b.Compare === 'Differs' ? `${sizeText(b.Width, b.Height)} ≠ ${sizeText(b.RevitWidth, b.RevitHeight)}` : '');
export const tipOfBeam = (b) => [sizeOfBeam(b), compareOf('beam', b)[1], b.Compare === 'Differs' && 'Revit ' + sizeText(b.RevitWidth, b.RevitHeight)].filter(Boolean).join(' · ');
/** The rows of the picked beam (its beam__geometry line) about Revit; name: its Mark. */
export const beamAgainstRevit = (b, name) => (b?.Compare ? '<div class="sect">So với Revit</div>' + kv('Kết quả', compareOf('beam', b)[1]) + kv('b × h DCFrame', piecesOf(b) ? sizeOfBeam(b) : sizeText(b.Width, b.Height)) + kv('b × h Revit', sizeText(b.RevitWidth, b.RevitHeight)) + kv('Loại dầm Revit', b.RevitSection) + (b.Compare === 'NotLinked' ? '' : kv('Tên Revit', name)) : '');

/** The card of the picked part. compare: whether this reader is given the comparison with Revit. */
export function partCard(mode, x, compare) {
  const revit = compare && x.Compare ? '<div class="sect">So với Revit</div>' + kv('Kết quả', compareOf(mode, x)[1]) + kv('Revit', [x.RevitName, mode === 'slab' ? x.RevitThicknessMm && num(x.RevitThicknessMm, 1) + ' mm' : x.RevitSection].filter(Boolean).join(' · ')) + kv('Chi tiết', x.CompareDetail) + (x.Compare === 'Không có bên kia' ? '<p class="dim">DCFrame chỉ so vách với tường và cột với cột: vách ETABS vẽ thành cột trong Revit cũng rơi vào nhóm này.</p>' : '') : '';
  const head = (kind, name, sub) => `<h3>${kind} đang chọn</h3><div class="bhead"><div class="bcode">${esc(name)}</div></div><div class="bsub">${esc(sub)}</div>`;
  if (mode === 'slab') return head('Sàn', nameOfPart(mode, x), [sizeOf(mode, x)[1], x.AreaM2 && num(x.AreaM2, 1) + ' m²'].filter(Boolean).join(' · '))
    + kv('Loại sàn', x.PropertyName) + kv('Bề dày', sizeOf(mode, x)[1]) + kv('Diện tích', x.AreaM2 ? num(x.AreaM2, 2) + ' m²' : null) + kv('Cao độ', level(x.ElevationMm)) + kv('Lỗ mở', x.Openings?.length || null) + (x.Simulated ? kv('Nguồn', 'sàn dựng trong DCFrame') : '') + revit;
  const wall = isWall(x), size = wall ? `t = ${num(x.Thickness, 1)} mm` : sizeOf(mode, x)[1].slice(4);
  return head(wall ? 'Vách' : 'Cột', nameOfPart(mode, x), [size, wall ? 'dài ' + num(lengthOf(x)) + ' mm' : '', x.Material].filter(Boolean).join(' · '))
    + kv('Vị trí trục', x.Grid?.replaceAll('~', ' – ').replace('/', ' / ')) + (x.PierLabel ? kv('Nhãn pier', x.PierLabel) : '') + kv('Tên trong ETABS', x.Label) + kv('Tiết diện', x.SectionName) + kv('Vật liệu', x.Material)
    + kv('Chiều cao', x.TopZ > x.BottomZ ? num(x.TopZ - x.BottomZ) + ' mm' : null) + kv('Cao độ chân', level(x.BottomZ)) + kv('Cao độ đỉnh', level(x.TopZ)) + (!wall && x.Rotation ? kv('Góc xoay', num(x.Rotation, 1) + '°') : '') + revit;
}

const tally = (list, of) => { const m = new Map(); for (const x of list) { const k = of(x); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
/** The card while nothing is picked: the groups of the story as a table (a row shows its group alone, as its chip does). note: what dcviet says of the story as a whole. */
export function summaryCard(mode, story, list, p, by, note) {
  const slab = mode === 'slab', beam = mode === 'beam', walls = slab || beam ? 0 : list.filter(isWall).length, columns = slab || beam ? 0 : list.length - walls;
  const sum = (g) => (slab ? num(g.area, 1) : g.length ? num(g.length / 1000, 1) : '');
  const rows = p.groups.map((g) => `<tr data-pg="${esc(g.key)}" class="${p.only != null && p.only !== g.key ? 'off' : ''}"><td><i style="background:${g.color}"></i>${esc(g.label)}</td><td>${g.n}</td><td>${sum(g)}</td></tr>`).join('');
  const total = beam ? `${list.length} dầm` : slab ? `${list.length} tấm · ${num(p.groups.reduce((a, g) => a + g.area, 0), 1)} m²` : [walls && walls + ' tấm vách', columns && columns + ' cột'].filter(Boolean).join(' · ');
  const more = beam ? [] : slab ? tally(list, (x) => x.PropertyName) : tally(list, (x) => x.Material);
  return `<h3>${beam ? 'Dầm' : slab ? 'Sàn' : 'Cột, vách'} · ${esc(story)}</h3><div class="bsub">${total}</div>`
    + `<table class="ptab"><thead><tr><th>${by === 'compare' ? 'So với Revit' : slab ? 'Bề dày' : 'Tiết diện'}</th><th>Số</th><th>${slab ? 'm²' : 'dài, m'}</th></tr></thead><tbody>${rows}</tbody></table>`
    + (more.length ? `<div class="sect">${slab ? 'Loại sàn' : 'Vật liệu'}</div>` + more.map(([k, n]) => kv(k, n)).join('') : '')
    + (note || []).filter(Boolean).map((t) => `<p class="dim">${esc(t)}</p>`).join('');
}
