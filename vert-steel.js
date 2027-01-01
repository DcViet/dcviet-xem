// Steel of the columns and the walls (spec docs/specs/web-layers.md, section 2): on the plan every section with its bars and ties at their places, in 3D the cages, in the card the section with dcviet's numbered notes
// and the steel of the same part on every story. The steel is that of dcviet's column / wall detailing (vertical__steel); the sample building has a made-up one. Drawing and words only: places, numbers, diameters,
// spacings and laps are those given.
import { LOCALE, said, vi } from './lang.js';
import { tone } from './theme.js';
import { nameOfPart } from './parts.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => Number(v || 0).toLocaleString(LOCALE, { maximumFractionDigits: 0 });
const kv = (k, v) => `<div class="kv"><span>${esc(k)}</span><span>${esc(v)}</span></div>`;
const pairs = (l) => { const r = []; for (let i = 0; i < (l || []).length; i += 2) r.push([l[i], l[i + 1]]); return r; };
/** One part of vertical__steel as this module draws it: places in the model's coordinates, each tie at its own place in the section. */
export function fromDcviet(p) {
  const at = { Kind: p.Kind, Labels: p.Labels || [], x: p.CenterX || 0, y: p.CenterY || 0, turn: ((p.Rotation || 0) * Math.PI) / 180, bottom: p.BaseZ || 0, top: (p.BaseZ || 0) + (p.Height || 0) }; if (p.Problem) return { ...at, Problem: p.Problem };
  const lift = (l) => (l || []).map((v, i) => (i % 3 === 2 ? v + at.bottom : v));
  return { ...at, Lx: p.LengthX, Ly: p.LengthY, Round: p.Shape === 'Circular', Column: p.Column, Wall: p.Wall, Laps: p.Laps || [], Staggered: p.Staggered, Ends: p.Ends || [], Zones: (p.Zones || []).map((z) => ({ From: 0, ...z })),
    Bars: (p.Bars || []).map((b) => ({ ...b, X: b.X || 0, Y: b.Y || 0, Path: lift(b.Path) })),
    Ties: (p.Ties || []).flatMap((t) => pairs(t.Shifts).map(([dx, dy]) => ({ Role: t.Role, Diameter: t.Diameter, Outline: pairs(t.Outline).map(([x, y]) => [x + dx, y + dy]), Levels: t.Levels.map((z) => z + at.bottom) }))) };
}
const COLORS = ['#4da3ff', '#b6dd4e', '#3fd0d0', '#ff9a4a', '#ffcf5a', '#3ddc84', '#ff8ad0'], TIE = { ClosedTie: '#c9d3e4', RoundTie: '#c9d3e4', CrossTie: '#c08bff', Horizontal: '#c9d3e4', WallEndU: '#c9d3e4' };
const known = (s) => !!s && !s.Problem, inSection = (b) => b.Role !== 'Dowel';
const mainOf = (s) => (s.Column ? `${s.Column.TotalBars}Ø${s.Column.Diameter}` : `Ø${s.Wall.VerticalDiameter}-${s.Wall.VerticalSpacing}${s.Wall.BoundaryBars ? ` + ${s.Wall.BoundaryBars}Ø${s.Wall.BoundaryDiameter}` : ''}`);
/** The upright part of a hook bar: the longest piece of its line. */
const stemOf = (t) => { let at = null, best = -1; t.Outline.forEach((p, i, l) => { if (!i) return; const q = l[i - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > best) { best = d; at = { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, across: Math.abs(p[1] - q[1]) > Math.abs(p[0] - q[0]) }; } }); return at; };
const tieOf = (s) => (s.Column ? `Ø${s.Column.TieDiameter}-a${s.Column.DenseSpacing}${s.Column.MiddleSpacing !== s.Column.DenseSpacing ? '/' + s.Column.MiddleSpacing : ''}` : `Ø${s.Wall.HorizontalDiameter}-a${s.Wall.HorizontalSpacing}`);

/** stories: [{ name, verts, steel }] from the lowest: steel[i] belongs to verts[i], null where none was entered; the panels of one wall may share one. */
export function verticalSteel(stories) {
  const at = new Map(stories.map((s) => [s.name, s])), all = stories.flatMap((s) => s.steel).filter(known), kinds = [...new Set(all.map(mainOf))].sort((a, b) => a.startsWith('Ø') - b.startsWith('Ø') || b.localeCompare(a, 'vi', { numeric: true }));
  const color = (s) => tone(COLORS[kinds.indexOf(mainOf(s)) % COLORS.length]); // the same steel has the same colour on every story
  const count = (story, k) => new Set(at.get(story).steel.filter((s) => known(s) && mainOf(s) === k)).size;
  const place = (v) => (v.Kind === 'Wall' ? { x: (v.StartX + v.EndX) / 2, y: (v.StartY + v.EndY) / 2, turn: Math.atan2(v.EndY - v.StartY, v.EndX - v.StartX) } : { x: v.CenterX, y: v.CenterY, turn: ((v.Rotation || 0) * Math.PI) / 180 });
  const off = (s, i, only, picked) => (only != null && mainOf(s) !== only) || (picked != null && picked !== i);
  return {
    hasKind: (story, only) => count(story, only) > 0,
    kinds: (story) => kinds.map((k) => ({ key: k, label: k, n: count(story, k), color: tone(COLORS[kinds.indexOf(k) % COLORS.length]) })).filter((x) => x.n),
    /** The parts of one story for the plan and for 3D. picked: the index of the picked part. */
    list: (story, only, picked) => { const { verts, steel } = at.get(story); return steel.flatMap((s, i) => (!known(s) || steel.indexOf(s) !== i ? [] : [{ bottom: verts[i].BottomZ, top: verts[i].TopZ, ...place(verts[i]), ...s, i, name: nameOfPart('vert', verts[i]), main: mainOf(s), tie: tieOf(s), color: color(s), tieColor: (role) => tone(TIE[role]), off: off(s, i, only, picked == null ? null : steel.indexOf(steel[picked])), on: picked != null && steel[picked] === s }])); },
    /** The same part on another story, by its name; -1 where there is none. */
    /** Whether the part has steel to show. */
    has: (story, i) => known(at.get(story).steel[i]),
    same(story, i, other) { const v = at.get(story).verts[i]; return at.get(other).verts.findIndex((o) => o.Kind === v.Kind && (o.PierLabel || o.Label) === (v.PierLabel || v.Label)); },
    note: vi('Cột, vách · thép dọc tô màu theo loại · vách: hai lớp thép đứng + số thanh mỗi đầu vách'),
    tip(story, i) { const { verts, steel } = at.get(story), s = steel[i], who = `${verts[i].Kind === 'Wall' ? vi('Vách') : vi('Cột')} ${nameOfPart('vert', verts[i])}`; return !known(s) ? `${who} · ${s ? vi('chưa khai triển được thép') : vi('chưa nhập thép')}` : `${who} · ${mainOf(s)} · ${s.Column ? vi('đai') : vi('thép ngang')} ${tieOf(s)}`; },
    table(story, only) {
      const { verts, steel } = at.get(story), rows = steel.map((s, i) => [s, i]).filter(([s, i]) => !s || steel.indexOf(s) === i).sort((a, b) => !known(a[0]) - !known(b[0]));
      return vi`<h3>Thép cột, vách · ${esc(story)}</h3><div class="bsub">Bấm một dòng để xem mặt cắt</div><table class="ptab"><thead><tr><th>Cấu kiện</th><th>Thép dọc</th><th>Đai, ngang</th></tr></thead><tbody>`
        + rows.map(([s, i]) => (!known(s) ? `<tr data-member="${i}" class="off"><td><i></i>${esc(nameOfPart('vert', verts[i]))}</td><td colspan="2">${s ? vi('chưa khai triển được') : vi('chưa nhập thép')}</td></tr>` : `<tr data-member="${i}" class="${only != null && mainOf(s) !== only ? 'off' : ''}"><td><i style="background:${color(s)}"></i>${esc(nameOfPart('vert', verts[i]))}</td><td>${esc(mainOf(s))}</td><td>${esc(tieOf(s))}</td></tr>`)).join('') + '</tbody></table>';
    },
    card(story, i) {
      const { verts, steel } = at.get(story), s = steel[i], v = verts[i], w = s?.Wall, c = v.Kind !== 'Wall';
      const rows = stories.map((o) => ({ o, j: this.same(story, i, o.name) })).filter((x) => x.j >= 0).reverse().map(({ o, j }) => { const q = o.steel[j], got = known(q); return `<tr data-tier="${esc(o.name)}" class="${o.name === story ? 'sel' : ''}"><td><i${got ? ` style="background:${color(q)}"` : ''}></i>${esc(o.name)}</td>${got ? `<td>${esc(mainOf(q))}</td><td>${esc(tieOf(q))}</td>` : `<td colspan="2" class="off">${q ? vi('chưa khai triển được') : vi('chưa nhập thép')}</td>`}</tr>`; }).join(''), tiers = vi`<div class="sect">Theo tầng</div><table class="ptab"><tbody>${rows}</tbody></table>`;
      const head = (size) => vi`<h3>${c ? vi('Cột') : vi('Vách')} đang chọn</h3><div class="bhead"><div class="bcode">${esc(nameOfPart('vert', v))}</div></div><div class="bsub">${size}${esc(story)}</div>`;
      if (!known(s)) return head('') + `<div class="bsub">${s ? vi('Chưa khai triển được thép: ') + esc(said(s.Problem)) : vi('Chưa nhập thép cho đoạn tầng này trong DCFrame.')}</div>` + tiers;
      return head((s.Round ? `D${num(s.Lx)}` : c ? `${num(s.Lx)}×${num(s.Ly)}` : vi`t = ${num(s.Ly)} · dài ${num(s.Lx)}`) + ' mm · ') + (c ? columnSection(s, color(s)) : wallSection(s, color(s)))
        + (w?.BoundaryBars ? kv(vi('Dài vùng đầu vách'), num(w.BoundaryLength) + ' mm') : '')
        + (s.Laps.length ? kv(s.Staggered ? vi('Nối chồng, so le') : vi('Nối chồng'), s.Laps.map((l) => (s.Laps.length > 1 ? `Ø${l.Diameter}: ` : '') + num(l.Length)).join(' · ') + (s.Laps.length > 1 ? '' : ' mm')) : s.Ends.length ? '' : kv(vi('Đỉnh thanh'), s.Roof ? vi('bẻ neo vào sàn mái') : vi('chạy suốt lên tầng trên')))
        + s.Ends.map((e) => kv(s.Ends.length > 1 ? vi`Neo đỉnh Ø${e.Diameter}` : vi('Neo đỉnh'), e.Hook ? vi`móc 90° ${num(e.Hook)}` + (e.Anchorage ? `, Lan ${num(e.Anchorage)}` : '') : vi`thẳng ${num(e.Anchorage)}`)).join('')
        + (s.Zones.length ? vi`<div class="sect">Bước đai${c ? '' : vi(' đầu vách')}, từ mặt sàn</div>` : '') + s.Zones.map((z) => kv(said(z.Name), `${num(z.From)} – ${num(z.To)}: a${z.Spacing}`)).join('')
        + tiers;
    },
  };
}

// ---- the section in the card, with the numbered notes of dcviet's sheets ----
const R = 9, bubble = (x, y, n, color) => `<circle cx="${x}" cy="${y}" r="${R}" class="bub" style="stroke:${color}"/><text x="${x}" y="${y + 3.6}" text-anchor="middle">${n}</text>`;
const slash = (x, y) => `M${x - 4} ${y + 4}l8 -8`;
const steelOf = (s, X, Y, k, color, seen = () => true) => s.Ties.filter((t) => seen(t.Outline)).map((t) => `<path d="M${t.Outline.map((p) => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')}" class="tie" stroke="${tone(TIE[t.Role])}" stroke-width="${Math.max(1.3, t.Diameter * k).toFixed(1)}"/>`).join('')
  + s.Bars.filter((b) => inSection(b) && seen([[b.X, b.Y]])).map((b) => `<circle cx="${X(b.X).toFixed(1)}" cy="${Y(b.Y).toFixed(1)}" r="${Math.max(2.3, (b.Diameter / 2) * k).toFixed(1)}" fill="${color}"/>`).join('');
const dimension = (x0, x1, y, text) => `<path d="M${x0} ${y - 4}v8M${x0} ${y}H${x1}M${x1} ${y - 4}v8" class="dimn"/><path d="M${x0 - 3} ${y + 3}l6 -6M${x1 - 3} ${y + 3}l6 -6" class="dimn"/><text x="${(x0 + x1) / 2}" y="${y + 13}" text-anchor="middle">${text}</text>`;
const upright = (y0, y1, x, text) => `<path d="M${x - 4} ${y0}h8M${x} ${y0}V${y1}M${x - 4} ${y1}h8M${x - 3} ${y0 + 3}l6 -6M${x - 3} ${y1 + 3}l6 -6" class="dimn"/><text transform="translate(${x - 5} ${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">${text}</text>`;

function columnSection(s, color) {
  const k = Math.min(108 / s.Lx, 130 / s.Ly), ox = 26, oy = 20, X = (x) => ox + (x + s.Lx / 2) * k, Y = (y) => oy + (s.Ly / 2 - y) * k, right = X(s.Lx / 2), low = Y(-s.Ly / 2), turn = right + 8, bx = right + 24, tx = bx + R + 4;
  const bars = s.Bars.filter(inSection), top = Math.max(...bars.map((b) => b.Y)), face = bars.filter((b) => top - b.Y < 1), closed = s.Ties.find((t) => t.Role === 'ClosedTie' || t.Role === 'RoundTie'), stems = s.Ties.filter((t) => t.Role === 'CrossTie').map(stemOf), c = s.Column, a = `-a${c.DenseSpacing}${c.MiddleSpacing !== c.DenseSpacing ? '/' + c.MiddleSpacing : ''}`;
  const line = oy - 9, y2 = Y(0) - 14, y3 = Y(0) + 16, leg = X(Math.max(...closed.Outline.map((p) => p[0]))), upright1 = stems.filter((t) => t.across), stem = X(upright1.length ? Math.max(...upright1.map((t) => t.x)) : 0), held = upright1.length ? y3 : stems.length ? Y(stems[0].y) : y3;
  const note = (n, y, t, d, tint) => `<path d="M${bx - R} ${y}L${turn} ${y}${d}" class="lead"/>${bubble(bx, y, n, tint)}<text x="${tx}" y="${y + 3.6}" style="fill:${tint}">${t}</text>`;
  return `<svg class="vsec" viewBox="0 0 256 ${Math.ceil(low + 30)}"><rect x="${ox}" y="${oy}" width="${s.Lx * k}" height="${s.Ly * k}"${s.Round ? ` rx="${(s.Lx * k) / 2}"` : ''} class="con"/>${steelOf(s, X, Y, k, color)}`
    + note(1, line + 2, `${c.TotalBars}Ø${c.Diameter}`, `L${turn - 2} ${line}H${X(Math.min(...face.map((b) => b.X)))}` + face.map((b) => `M${X(b.X)} ${line}V${Y(b.Y) - 3}`).join(''), color)
    + note(2, y2, `Ø${c.TieDiameter}${a}`, `H${leg}${slash(leg, y2)}`, tone(TIE.ClosedTie)) + (stems.length ? note(3, y3, `Ø${c.TieDiameter}${a}`, `${held === y3 ? '' : `L${turn - 6} ${held}`}H${stem}${slash(stem, held)}`, tone(TIE.CrossTie)) : '')
    + dimension(ox, right, low + 11, (s.Round ? 'D' : '') + num(s.Lx)) + (s.Round ? '' : upright(oy, low, ox - 10, num(s.Ly))) + '</svg>';
}
/** One end of the wall only: the whole of it would be a thread in the card. The break line says that it goes on. */
function wallSection(s, color) {
  const w = s.Wall, seen = Math.min(s.Lx, 1200), k = 218 / seen, ox = 28, oy = 40, x0 = -s.Lx / 2, X = (x) => ox + (x - x0) * k, Y = (y) => oy + (s.Ly / 2 - y) * k, right = ox + seen * k, low = Y(-s.Ly / 2), under = low + 24;
  const top = (role) => { const b = s.Bars.filter((q) => q.Role === role && q.Y > 0 && q.X < x0 + seen - 30 && (role !== 'Boundary' || q.X < 0)); return b.sort((p, q) => p.X - q.X); };
  const rows = [], row = (n, bars, tint) => { if (!bars.length) return; const y = oy - 10, m = (X(bars[0].X) + X(bars[bars.length - 1].X)) / 2; rows.push(`<path d="M${m} ${y - 8}V${y}M${X(bars[0].X)} ${y}H${X(bars[bars.length - 1].X)}` + bars.map((b) => `M${X(b.X)} ${y}V${Y(b.Y) - 3}`).join('') + `" class="lead"/>${bubble(m, y - 8 - R, n, tint)}`); };
  const pull = (n, x, y, tint) => rows.push(`<path d="M${x} ${under - R}V${y}${slash(x, y)}" class="lead"/>${bubble(x, under, n, tint)}`), list = [];
  let n = 1; const say = (text, tint) => { list.push([n, text, tint]); return n++; };
  if (w.BoundaryBars) row(say(vi`${w.BoundaryBars}Ø${w.BoundaryDiameter} đầu vách`, color), top('Boundary'), color);
  row(say(vi`2 lớp Ø${w.VerticalDiameter}-${w.VerticalSpacing} thép đứng`, color), top('Web'), color);
  const flat = s.Ties.find((t) => t.Role === 'Horizontal' && t.Outline[0][1] < 0), cross = s.Ties.filter((t) => t.Role === 'CrossTie').map((t) => stemOf(t).x).filter((x) => x > x0 + (w.BoundaryLength || 0) - 1).sort((a, b) => a - b)[0], end = s.Ties.find((t) => t.Role === 'ClosedTie');
  if (end) pull(say(vi`Ø${w.BoundaryTieDiameter}-a${w.BoundaryTieSpacing} đai đầu vách`, tone(TIE.ClosedTie)), X(x0 + 200), Y(Math.min(...end.Outline.map((p) => p[1]))), tone(TIE.ClosedTie));
  if (cross != null && w.TieDiameter) pull(say(vi`Ø${w.TieDiameter}-${w.TieSpacingX}×${w.TieSpacingY} móc nối hai lớp`, tone(TIE.CrossTie)), X(cross), Y(0), tone(TIE.CrossTie));
  if (flat) pull(say(vi`2 lớp Ø${w.HorizontalDiameter}-${w.HorizontalSpacing} thép ngang`, tone(TIE.Horizontal)), X(x0 + seen - 130), Y(flat.Outline[0][1]), tone(TIE.Horizontal));
  const lines = under + R + 16, id = 'vcut', mid = (oy + low) / 2;
  return `<svg class="vsec" viewBox="0 0 256 ${lines + list.length * 21 - 6}"><clipPath id="${id}"><rect x="0" y="0" width="${right}" height="400"/></clipPath><path d="M${right} ${oy}H${ox}V${low}H${right}" class="con"/><path d="M${right} ${oy - 6}V${mid - 6}l-5 4l10 5l-5 4V${low + 6}" class="dimn"/><g clip-path="url(#${id})">${steelOf(s, X, Y, k, color, (p) => p.some((q) => q[0] < x0 + seen))}</g>${rows.join('')}${upright(oy, low, ox - 10, num(s.Ly))}`
    + list.map(([i, t, tint], j) => `${bubble(ox - 14, lines + j * 21, i, tint)}<text x="${ox + 2}" y="${lines + j * 21 + 3.6}" style="fill:${tint}">${t}</text>`).join('') + '</svg>';
}
