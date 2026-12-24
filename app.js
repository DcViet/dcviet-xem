// dcviet web console: READ-ONLY view of a running dcviet (via server.mjs -> MCP HTTP). No engineering formula lives here:
// every number shown is a value dcviet returned (or demo data, clearly labelled).
import { createView3d } from './view3d.js';
import { createPlan } from './plan2d.js';
import { ROLES } from './cage3d.js';
import { demoBars, demoForces } from './demo-bars.js';
import { FORCES, TINT, diagramOf, readAt, fmt } from './forces.js';
import { createBeamWindow } from './beamwin.js';
import { pictureOf, groupChips, isCompared, noteOfPart, tipOfPart, partCard, summaryCard } from './parts.js';
import { isLight, switchTheme, tinted, tone } from './theme.js';
import { account, askAccount, projectPackage, watchProject } from './account.js';
import { createGate } from './gate.js';
import { openPackage, EXTENSION } from './package.js';
import { isKept, isInstalled, isApple, keepPage, pageIsKept, install, shelf } from './offline.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const OVERALL = ['notcalculated', 'incomplete', 'passed', 'failed', 'stale'];
const overallOf = (v) => (typeof v === 'number' ? OVERALL[v] : String(v || '').toLowerCase()) || 'notcalculated';
const STATE = ['missing', 'passed', 'failed', 'skipped'];
const stateOf = (v) => (typeof v === 'number' ? STATE[v] : String(v || '').toLowerCase());
const OVERALL_VN = { passed: 'Đạt', failed: 'Không đạt', stale: 'Cần tính lại', incomplete: 'Thiếu dữ liệu', notcalculated: 'Chưa tính' };
const GROUPS = [['TopMomentTorsion', 'Trên M–T'], ['TopCrack', 'Trên nứt'], ['BottomMomentTorsion', 'Dưới M–T'], ['BottomCrack', 'Dưới nứt'], ['ShearTorsion', 'Cắt–xoắn']];

const TOUCH = matchMedia('(pointer: coarse)').matches; // a phone or a tablet: other words for the gestures
const app = { ws: null, tables: {}, geo: {}, slabs: {}, rebar: {}, steelGroup: null, planSteel: false, partMode: '', partBy: 'size', partGroup: null, part: null, forces: {}, force: '', forceOwn: false, vert: {}, bars: {}, show: { concrete: 'soft', Top: true, Bottom: true, Side: true, ClosedTie: true, CrossTie: true }, barsWhole: false, plan: null, story: null, sel: null, demo: false, note: '', view: 'map', v3: null,
  alone: null }; // alone: no dcviet behind this page (a plain web host, the app on a phone); null until known

/** Whether this reader is given a part of the project (matBang, thep, ketQua, noiLuc, noiBo: dcviet.Web/quyen.json). The server has already left the rest out; the page only must not show an empty place as a result. */
const can = (part) => !app.pack?.access || app.pack.access.parts.includes(part);
/** One answer of dcviet: from the open view package, else from the running program through the relay. */
async function tool(name, args) {
  if (app.pack) return app.pack.answer(name, args);
  if (isKept()) throw Object.assign(new Error('Trang này không nối với dcviet.'), { status: 404 });
  const r = await fetch('/api/tool', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, arguments: args || {} }) });
  const j = await r.json().catch(() => ({ error: 'Trang này không nối với dcviet.' })); // a plain web host has no relay
  if (!r.ok) throw Object.assign(new Error(j.error || r.status), { status: r.status });
  return j;
}

function demoData() {
  const stories = ['Tầng 1', 'Tầng 2', 'Tầng 3', 'Mái'];
  const gx = [0, 6000, 12000, 18000], gy = [0, 5000, 10000, 15000];
  const lines = []; // [x1, y1, x2, y2]
  for (const y of gy) for (let i = 0; i < 3; i++) lines.push([gx[i], y, gx[i + 1], y]);
  for (const x of gx) for (let j = 0; j < 3; j++) lines.push([x, gy[j], x, gy[j + 1]]);
  const mk = (s, i) => {
    const ov = ['passed', 'passed', 'passed', 'passed', 'failed', 'stale', 'incomplete'][(i * 5 + i % 3 + s.length) % 11 % 7];
    const g = Object.fromEntries(GROUPS.map(([k], j) => [k, ov === 'passed' ? 1 : ov === 'failed' ? (j === 3 ? 2 : 1) : 0]));
    return { Code: 'B' + (s.length * 10 + i), EtabsName: String(100 + i), Story: s, Width: 300 + (i % 3) * 50, Height: 600 + (i % 4) * 50, Length: Math.hypot(lines[i][2] - lines[i][0], lines[i][3] - lines[i][1]), IsLocked: i % 9 === 0, Overall: ov, Groups: g, WarningCount: ov === 'failed' ? 2 : 0 };
  };
  app.ws = { ProjectName: 'Nhà mẫu (dữ liệu minh họa)', ProjectNumber: 'DEMO', EtabsConnected: true, Model: 'demo.EDB', RevitBeamsRead: 0, UlsCombo: 'ULS1', F1Combo: 'SLS1', F2Combo: 'SLS2', ImportedBeams: 112, Concrete: 'B30', LongitudinalSteel: 'CB500-V', StirrupSteel1: 'CB240-T', StirrupSteel2: 'CB300-V', Cover: 30, LayerSpacing: 25, Stories: stories.map((n) => ({ Name: n, TableBeams: 24 })), SelectedStory: stories[0] };
  const BAR = [['2Ø18', '3Ø20', '3Ø20+2Ø18'], ['2Ø16', '2Ø18', '3Ø18'], ['3Ø22', '4Ø22', '4Ø22+2Ø20']];
  const demoClasses = ['Same', 'TopDiffers', 'Same', 'BottomDiffers', 'BothDiffer', 'Same', 'NoNeighbour', 'Same'];
  const steelDemo = (i, b) => {
    const cls = i % 11 === 10 ? 'NotEntered' : demoClasses[i % 8], t = BAR[i % 3];
    const pos = ['Trái', 'Giữa', 'Phải'].map((n, k) => ({ Name: n, Top: cls === 'NotEntered' ? [] : ['T1 ' + t[0]], Bottom: cls === 'NotEntered' ? [] : ['B1 ' + (k === 1 ? t[2] : t[1])], Stirrup: cls === 'NotEntered' ? null : k === 1 ? 'Ø8-a200' : 'Ø8-a150', StirrupChanges: k !== 1 && cls !== 'NotEntered',
      TopDiffers: k !== 1 && (cls === 'TopDiffers' || cls === 'BothDiffer'), BottomDiffers: k !== 1 && (cls === 'BottomDiffers' || cls === 'BothDiffer'), TopDiameterDiffers: false, BottomDiameterDiffers: false }));
    return { Code: b.Code, EtabsLabel: b.EtabsName, Story: b.Story, Width: b.Width, Height: b.Height, Overall: b.Overall, HasRebar: cls !== 'NotEntered', JointClass: cls, Axis: Math.floor(i / 3) + 1, Positions: pos };
  };
  const axes = ['1', '2', '3', '4'], rows = ['A', 'B', 'C', 'D'], at = (i, j) => rows[j] + '/' + axes[i];
  app.vert = Object.fromEntries(stories.map((s) => [s, []]));
  stories.forEach((s, k) => {
    const z = (k + 1) * 3300, bs = lines.map((_, i) => mk(s, i));
    app.geo[s] = { Story: s, ElevationMm: z, Beams: bs.map((b, i) => ({ Code: b.Code, EtabsLabel: b.EtabsName, Story: s, StartX: lines[i][0], StartY: lines[i][1], StartZ: z, EndX: lines[i][2], EndY: lines[i][3], EndZ: z, Width: b.Width, Height: b.Height, Overall: b.Overall })), WithoutGeometry: 0 };
    const rb = bs.map((b, i) => steelDemo(i, b));
    app.rebar[s] = { Story: s, Beams: rb, Axes: [...new Set(rb.map((x) => x.Axis))].map((n) => { const m = rb.filter((x) => x.Axis === n); const order = ['BothDiffer', 'TopDiffers', 'BottomDiffers', 'Same', 'NoNeighbour', 'NotEntered']; return { Number: n, Name: m[0].Code + (m.length > 1 ? ' … ' + m[m.length - 1].Code + ' (' + m.length + ' nhịp)' : ''), Class: order.find((c) => m.some((x) => x.JointClass === c)), DiameterDiffers: false, Beams: m.map((x) => x.Code) }; }) };
    app.slabs[s] = [];
    gx.forEach((x, i) => gy.forEach((y, j) => {
      const size = i % 3 && j % 3 ? 600 : 400, both = { Story: s, Material: 'B35', Grid: at(i, j), BottomZ: z - 3300, TopZ: z, Compare: (i + j) % 5 ? 'Khớp' : 'Lệch tiết diện' };
      app.vert[s].push({ ...both, Label: 'C' + (i * 4 + j + 1), Kind: 'Column', Shape: 'Rectangular', Section: size + '×' + size, SectionName: `B35-C${size}x${size}`, CenterX: x, CenterY: y, Rotation: 0, Depth: size, Width: size, RevitName: 'C' + (i * 4 + j + 1), RevitSection: both.Compare === 'Khớp' ? size + '×' + size : '500×500' });
    }));
    [[6000, 5000, 6000, 10000, 300, 'P1'], [12000, 5000, 12000, 10000, 300, 'P2'], [7000, 5000, 11000, 5000, 250, 'P3']].forEach(([x1, y1, x2, y2, t, pier], i) => app.vert[s].push({ Label: 'W' + (i + 1), PierLabel: pier, Kind: 'Wall', Shape: 'Wall', Story: s, Section: 't=' + t, SectionName: 'B35-W' + t, Material: 'B35', Grid: 'B~C/' + (i + 2), StartX: x1, StartY: y1, EndX: x2, EndY: y2, Thickness: t, BottomZ: z - 3300, TopZ: z, Compare: 'Khớp', RevitName: pier, RevitSection: 't=' + t }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) app.slabs[s].push({ Name: 'S' + i + j, Story: s, Corners: [[gx[i], gy[j]], [gx[i + 1], gy[j]], [gx[i + 1], gy[j + 1]], [gx[i], gy[j + 1]]].map((p) => p.join(';')).join('|'), Openings: [], ...[[150, 'S150'], [200, 'S200'], [120, 'S120-WC']].map(([t, n], k) => ({ ThicknessMm: t, PropertyName: n, k }))[(i + j) % 3], ElevationMm: z, AreaM2: ((gx[i + 1] - gx[i]) * (gy[j + 1] - gy[j])) / 1e6, RevitName: 'Sàn ' + (i + j === 3 ? 220 : [150, 200, 120][(i + j) % 3]), RevitThicknessMm: i + j === 3 ? 220 : [150, 200, 120][(i + j) % 3], Compare: i + j === 3 ? 'ThicknessDiffers' : 'Match' });
  });
  stories.forEach((s) => { app.tables[s] = { Story: s, Beams: lines.map((_, i) => mk(s, i)), Warnings: [] }; });
}

/** Forgets everything read: the next picture asks again. */
function forget() { app.tables = {}; app.geo = {}; app.rebar = {}; app.vert = {}; app.bars = {}; app.forces = {}; app.slabs = {}; app.simulated = null; app.part = null; app.partGroup = null; app.v3made = null; app.win?.close(); }
const when = (d) => d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
/** Shows a view package in place of the running dcviet. A file that cannot be read leaves the screen as it is and says why. */
async function showPackage(blob, name, url = '') {
  try { app.pack = await openPackage(blob, name); app.pack.url = url; }
  catch (e) { say(e.message); return false; }
  $('say').hidden = true; if (!can('noiLuc')) app.force = ''; if (!can('thep')) { app.planSteel = false; if (app.view === 'steel') app.view = 'map'; }
  forget(); app.story = null; app.sel = null; await load(); return true;
}
/** A package the reader chose: shown, and kept on this device for the next visit where the page has no dcviet to read. */
async function openChosen(blob, name) {
  $('shelf').close(); if (!await showPackage(blob, name)) return;
  app.project = null; watchProject(null); if (gate.isOpen) gate.close();
  if (app.alone === false) return;
  try { await shelf.put(blob, app.pack, $('projName').textContent); say('Đã giữ gói trên máy này: lần sau mở trang là thấy, kể cả khi mất mạng.'); }
  catch { say('Trình duyệt không cho giữ gói trên máy này: lần sau phải mở lại tệp.'); }
}
let saying = 0;
function say(text) { const el = $('say'); el.textContent = text; el.hidden = false; clearTimeout(saying); saying = setTimeout(() => { el.hidden = true; }, 6000); }

async function load() {
  const from = app.pack;
  try {
    const ws = await tool('workspace__state');
    if (app.pack !== from) return; // a package was opened while dcviet was still answering
    app.ws = ws; if (!app.pack) app.alone = false;
    app.demo = false; app.note = app.pack ? (app.pack.access?.version ? `${app.pack.access.name} · bản ${app.pack.access.version}` : (app.pack.access?.name || 'gói xem') + ' · ' + when(app.pack.builtAt)) : 'đang đọc dcviet';
  } catch (e) {
    if (app.pack !== from) return;
    // No dcviet behind this page (a relay without a token, a plain web host): the package last opened on this device, else the one put beside the page, when there is one.
    app.alone = [503, 404, 405, 501].includes(e.status);
    if (app.alone) {
      if (e.status !== 503) keepPage(); // the relay of dcviet is always there with its files: nothing to keep
      const last = (await shelf.all().catch(() => []))[0]; if (app.pack !== from) return;
      if (last && await showPackage(new Blob([last.bytes]), last.name)) return;
      const r = await fetch('goi.dcvview').catch(() => null);
      if (r?.ok && await showPackage(await r.blob(), 'goi' + EXTENSION, 'goi.dcvview')) return;
      e.status = 503;
    }
    // Made-up beams must never stand in for a project that is only busy or closed: demo data is for a relay started without a token (503); otherwise wait and ask again.
    if (e.status === 503) { demoData(); app.demo = true; app.note = 'minh họa · ' + String(e.message).slice(0, 60); }
    else { app.ws = { ProjectName: 'Đang chờ dcviet…', Stories: [] }; app.demo = false; app.note = 'chưa đọc được dcviet, đang thử lại'; app.story = null; render(); setTimeout(() => { if (!app.pack && !app.demo) load(); }, 4000); return; }
  }
  const filled = (app.ws.Stories || []).filter((s) => s.TableBeams > 0).map((s) => s.Name);
  if (!app.story || !filled.includes(app.story)) app.story = filled.includes(app.ws.SelectedStory) ? app.ws.SelectedStory : filled[0] || app.ws.SelectedStory;
  await loadStory(app.story);
  render();
}

/** Without the right to the results a beam has no check state at all: not "chưa tính", which would be a statement about the design. */
function unjudged(answer) { if (!can('ketQua')) (answer.Beams || []).forEach((b) => { b.Overall = 'plain'; }); return answer; }
async function loadStory(s) {
  app.story = s; app.sel = null; app.part = null;
  if (!app.demo && s && !app.tables[s]) { try { app.tables[s] = unjudged(await tool('beam__table', { Story: s })); } catch (e) { app.tables[s] = { Story: s, Beams: [], Warnings: [String(e.message)] }; } }
}

const kv = (k, v) => `<div class="kv"><span>${esc(k)}</span><span>${esc(v ?? '—')}</span></div>`;
const status = (cls, title, body) => `<h3><i class="dot ${cls}"></i>${esc(title)}</h3>${body}`;
const beamsOf = () => (app.tables[app.story]?.Beams || []);
// The name an engineer knows the beam by: its Revit name, else its ETABS label, else the dcviet code without the story in front.
const nameOf = (code, story = app.story) => { const b = (app.tables[story]?.Beams || []).find((x) => x.Code === code); return b?.RevitName || b?.EtabsLabel || String(code || '').replace(story + '-', ''); };
// Several ETABS pieces can carry one Revit name: the ETABS label tells them apart in the table.
const twin = (code) => { const t = beamsOf(), b = t.find((x) => x.Code === code); return b?.RevitName && t.some((x) => x !== b && x.RevitName === b.RevitName) ? b.EtabsLabel : ''; };
const axisName = (ax) => nameOf(ax.Beams[0]) + (ax.Beams.length > 1 ? ` … ${nameOf(ax.Beams[ax.Beams.length - 1])} (${ax.Beams.length} nhịp)` : '');
// Only stirrups entered: the two beams have no bars to compare, so "same as the neighbour" would mislead. The class of dcviet is kept for every beam that has bars.
const noBars = (b) => b.HasRebar && (b.Positions || []).every((p) => !(p.Top || []).length && !(p.Bottom || []).length);
const jointKey = (b) => (noBars(b) ? 'NoBars' : b.JointClass);
const axisKey = (ax, beams) => (ax.Beams.every((c) => { const b = beams.find((x) => x.Code === c); return b && noBars(b); }) ? 'NoBars' : ax.Class);

function counts(beams) { const c = { passed: 0, failed: 0, stale: 0, incomplete: 0, notcalculated: 0 }; beams.forEach((b) => { c[overallOf(b.Overall)] = (c[overallOf(b.Overall)] || 0) + 1; }); return c; }

function render() {
  const w = app.ws || {}, all = Object.values(app.tables).flatMap((t) => t.Beams || []);
  $('projName').textContent = w.ProjectName || (w.File || '').replace(/\.[^.]+$/, '') || (app.pack?.access && app.pack.name) || 'Dự án chưa đặt tên';
  $('projMeta').textContent = [w.ProjectNumber, (w.Stories || []).length + ' tầng'].filter(Boolean).join(' · ');
  $('modeNote').textContent = app.note; $('modeNote').className = 'live' + (app.demo ? ' demo' : app.pack ? ' pack' : ''); $('modeNote').title = app.pack ? `${app.pack.name} · dcviet ${app.pack.app}: dữ liệu tại lúc xuất, không đổi theo dcviet` : '';
  drawWho();
  $('openPack').hidden = account.state === 'in' || !(app.pack || app.demo || !(w.Stories || []).length);
  document.title = 'dcviet · ' + (w.ProjectName || 'Tổng quan');

  $('cardEtabs').hidden = $('cardRevit').hidden = !can('noiBo'); $('cardChecks').hidden = $('cardLegend').hidden = !can('ketQua');
  const access = app.pack?.access; $('cardAccess').hidden = !access; if (access) $('cardAccess').innerHTML = `<h3>Quyền xem</h3><p><b>${esc(access.name)}</b></p>` + (access.version ? `<p class="dim">Bản ${access.version} · xuất ${esc(when(app.pack.builtAt))} · ${access.issued ? 'phát hành ' + esc(when(access.issued)) : 'chưa phát hành cho thi công'}</p>` : '') + caution();
  $('cardEtabs').innerHTML = status(w.EtabsConnected ? 'ok' : 'idle', 'ETABS', (app.pack ? '' : kv('Kết nối', w.EtabsConnected ? 'đang nối' : 'không')) + kv('Dầm đã nhập', w.ImportedBeams) + (w.Model ? `<p class="dim path" title="${esc(w.Model)}">${esc(w.Model)}</p>` : ''));
  $('cardRevit').innerHTML = status(w.RevitSession ? 'ok' : 'idle', 'Revit', (app.pack ? '' : kv('Kết nối', w.RevitSession || 'không')) + kv('Dầm đã đọc', w.RevitBeamsRead));
  $('cardMat').innerHTML = status('info', 'Thiết kế', kv('Bê tông', w.Concrete) + kv('Thép dọc', w.LongitudinalSteel) + kv('Đai', [w.StirrupSteel1, w.StirrupSteel2].filter(Boolean).join(' / ')) + kv('Lớp bảo vệ', w.Cover != null ? w.Cover + ' mm' : null) + (can('noiLuc') ? kv('Tổ hợp ULS', w.UlsCombo) + kv('F1 / F2', [w.F1Combo, w.F2Combo].filter(Boolean).join(' / ')) : ''));

  $('stories').innerHTML = (w.Stories || []).map((s) => `<button data-s="${esc(s.Name)}" class="${s.Name === app.story ? 'on' : ''}${s.TableBeams ? '' : ' none'}">${esc(s.Name)}<i>${s.TableBeams}</i></button>`).join('') + `<span class="grow"></span><button class="v ${app.view === 'map' ? 'on' : ''}" data-v="map">Bản đồ</button><button class="v ${app.view === '3d' ? 'on' : ''}" data-v="3d">3D</button>${can('thep') ? `<button class="v ${app.view === 'steel' ? 'on' : ''}" data-v="steel">Thép</button>` : ''}`;

  const beams = beamsOf();
  $('steel').hidden = app.view !== 'steel';
  const realPlan = app.view === 'map' && hasPlan(app.story);
  $('plan').hidden = !(app.view === 'map' && !realPlan); $('planreal').hidden = !realPlan; $('view3d').hidden = app.view !== '3d';
  $('empty').hidden = beams.length > 0 || realPlan || app.view !== 'map';
  if (partMode()) $('cardChecks').hidden = $('cardLegend').hidden = true; // both are of the beams
  const lens = beams.map((b) => b.Length || 0), maxL = Math.max(1, ...lens);
  $('plan').innerHTML = beams.map((b, i) => {
    const o = overallOf(b.Overall), width = 70 + Math.round(((b.Length || 0) / maxL) * 110);
    const pips = GROUPS.map(([k]) => { const s = stateOf(b.Groups?.[k]); return `<u class="${s === 'passed' ? 'p' : s === 'failed' ? 'f' : ''}"></u>`; }).join('');
    return `<div class="beam ${o} ${app.sel === i ? 'sel' : ''}" data-i="${i}" style="width:${width}px" title="${esc(OVERALL_VN[o] || '')}"><span class="id">${esc(nameOf(b.Code))}${b.IsLocked ? ' 🔒' : ''}</span><span class="sub"><span>${esc(b.Width)}×${esc(b.Height)}</span><span class="pips">${can('ketQua') ? pips : ''}</span></span></div>`;
  }).join('');

  const c = counts(beams), n = beams.length || 1;
  const seg = (k, col) => `<i style="width:${(c[k] / n) * 100}%;background:var(${col});box-shadow:0 0 8px var(${col})"></i>`;
  // Ring: the share of the story's beams in each check state (a count of rows dcviet returned, not an engineering value).
  const CIRC = 2 * Math.PI * 50; let acc = 0;
  const arc = (k, col) => { const f = c[k] / n, len = Math.max(0, f * CIRC - (c[k] && f < 1 ? 3 : 0)), d = `<circle class="seg" cx="60" cy="60" r="50" style="color:var(${col})" stroke-dasharray="${len.toFixed(1)} ${CIRC.toFixed(1)}" stroke-dashoffset="${(-acc).toFixed(1)}"/>`; acc += f * CIRC; return c[k] ? d : ''; };
  const pct = Math.round((c.passed / n) * 100), judged = c.passed + c.failed + c.stale > 0;
  const mid = judged ? `<b data-n="${pct}" data-k="ring">${pct}</b><small>% đạt</small>` : `<b>–</b><small>${beams.length ? 'chưa có kết quả' : 'chưa có dầm'}</small>`;
  $('cardChecks').innerHTML = `<h3>${esc(app.story || 'Tầng')}</h3><div class="ringwrap"><svg class="ring" viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="50"/>${arc('passed', '--ok')}${arc('failed', '--bad')}${arc('stale', '--warn')}${arc('incomplete', '--warn')}</svg><div class="ringtxt">${mid}</div></div><div class="bar-chart">${seg('passed', '--ok')}${seg('failed', '--bad')}${seg('stale', '--warn')}${seg('incomplete', '--warn')}</div>` + kv('Đạt', c.passed) + kv('Không đạt', c.failed) + kv('Cần tính lại', c.stale) + kv('Thiếu dữ liệu', c.incomplete) + kv('Chưa tính', c.notcalculated);
  $('cardLegend').innerHTML = [['ok', 'Đạt'], ['bad', 'Không đạt'], ['warn', 'Cần tính lại / thiếu'], ['idle', 'Chưa tính']].map(([k, t]) => `<div><i class="dot ${k}"></i>${t}</div>`).join('');
  renderBeam();
  if (app.view === '3d') refresh3d(); else app.v3?.stop();
  if (app.view === 'map') refreshPlan();
  if (app.view === 'steel') refreshSteel();

  const tot = all.length, pass = all.filter((b) => overallOf(b.Overall) === 'passed').length, fail = all.filter((b) => overallOf(b.Overall) === 'failed').length;
  const st = (cls, k, v, t) => `<div class="stat ${cls}"><b data-n="${v}" data-k="${k}">${v}</b><span>${t}</span></div>`;
  $('stats').innerHTML = st('', 'tot', tot, 'dầm đã tải') + (can('ketQua') ? st('ok', 'pass', pass, 'đạt') + st('bad', 'fail', fail, 'không đạt') : '') + st('', 'stories', (w.Stories || []).length, 'tầng');
  countUp(document);
  if (document.body.classList.contains('boot') && !app.bootTimer) app.bootTimer = setTimeout(() => document.body.classList.remove('boot'), 2800);
}

const shown = {};
function countUp(root) { // numbers roll from what was shown before to the new value
  root.querySelectorAll('[data-n]').forEach((el) => {
    const to = Number(el.dataset.n), key = el.dataset.k, from = shown[key] ?? 0; shown[key] = to;
    if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = to; return; }
    el.textContent = from; const t0 = performance.now(), d = 1000;
    const f = (t) => { const p = Math.min(1, (t - t0) / d); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}

function steelText(code) {
  const b = (app.rebar[app.story]?.Beams || []).find((x) => x.Code === code);
  if (!b) { if (!app.rebar[app.story]) rebarOf(app.story).then(() => { if (beamsOf()[app.sel]?.Code === code) renderBeam(); }); return ''; } // read when a beam is first picked, not before
  if (!b.HasRebar) return '<div class="sect">Thép</div>' + kv('Thép', 'chưa nhập');
  const col = (p) => '<div class="pos"><h4>' + esc(p.Name) + '</h4>' + (p.Top || []).map((t) => `<div class="top ${p.TopDiffers ? 'd' : ''}">${esc(t)}</div>`).join('') + (p.Bottom || []).map((t) => `<div class="bot ${p.BottomDiffers ? 'd' : ''}">${esc(t)}</div>`).join('') + `<div class="st">${esc(p.Stirrup || 'đai: –')}</div></div>`;
  return '<div class="sect">Thép · so với dầm kề</div>' + kv('Kết quả so', JOINT[jointKey(b)]?.vn) + '<div class="posgrid">' + (b.Positions || []).map(col).join('') + '</div>';
}
/** The bars of the picked beam as dcviet details them: one row per mark; the row lights its bars in the 3D view. */
function barList(code) {
  const line = app.view === '3d' && app.bars[app.story]?.[code]; if (!line || !line.Sets?.length) return '';
  return '<div class="sect">Thanh thép</div><div class="barlist">' + barRows(line) + '</div>';
}
function barRows(line) {
  const rows = new Map();
  for (const s of line.Sets) { const k = s.Mark + s.Role, r = rows.get(k); if (r) { r.n += s.Shifts.length; if (s.Spacing) r.a.add(s.Spacing); } else rows.set(k, { s, n: s.Shifts.length, a: new Set(s.Spacing ? [s.Spacing] : []) }); }
  const tie = (r) => r === 'ClosedTie' || r === 'CrossTie';
  return [...rows.values()].map(({ s, n, a }) => `<div data-mark="${s.Mark}" style="--c:#${(ROLES[s.Role] || ROLES.ClosedTie).color.toString(16).padStart(6, '0')}"><i></i><b>SH${esc(s.Mark)}</b><span>${tie(s.Role) ? `${n} đai Ø${esc(s.Diameter)}${a.size ? '-a' + [...a].map(Math.round).join('/') : ''}` : `${n}Ø${esc(s.Diameter)}`}</span><em>${s.CutLength ? Math.round(s.CutLength) : ''}</em></div>`).join('');
}
/** What this role must know before reading bars off the screen: said where the bars are read, not only in a card a phone puts last. */
const caution = () => (app.pack?.access?.note ? `<p class="caution">${esc(app.pack.access.note)}</p>` : '');
function renderBeam() {
  const b = beamsOf()[app.sel];
  if (!b) { $('cardBeam').innerHTML = partText() || `<h3>Cấu kiện</h3><p class="dim">${hasPlan(app.story) ? 'Chọn một dầm, cột, vách hoặc sàn để xem chi tiết.' : 'Chọn một dầm trên bản đồ để xem chi tiết.'}</p>`; return; }
  const o = overallOf(b.Overall), tone = o === 'passed' ? 'ok' : o === 'failed' ? 'bad' : o === 'notcalculated' ? '' : 'warn';
  const groups = '<div class="leds">' + GROUPS.map(([k, t]) => { const s = stateOf(b.Groups?.[k]); return `<div class="led ${s === 'passed' ? 'p' : s === 'failed' ? 'f' : ''}"><i></i><span>${t}</span><em>${s === 'passed' ? 'Đạt' : s === 'failed' ? 'Không' : s === 'skipped' ? 'Bỏ qua' : '–'}</em></div>`; }).join('') + '</div>';
  $('cardBeam').innerHTML = `<h3>Dầm đang chọn</h3><div class="bhead"><div class="bcode">${esc(nameOf(b.Code))}</div>${can('ketQua') ? `<span class="badge ${tone}">${esc(OVERALL_VN[o])}</span>` : ''}</div>`
    + `<div class="bsub">${esc(b.Width)} × ${esc(b.Height)} mm${b.Length != null ? ' · ' + Math.round(b.Length) + ' mm' : ''}${b.IsLocked ? ' · khóa' : ''}</div>`
    + caution()
    + (can('thep') ? '<button class="look" data-look>Xem kỹ dầm này</button>' : '')
    + kv('Mã dcviet', b.Code) + (can('noiBo') ? kv('ETABS', b.EtabsLabel || b.EtabsName) + (b.RevitName ? '' : kv('Revit', 'chưa ghép')) : '') + forceText(b.Code) + barList(b.Code) + steelText(b.Code) + (can('ketQua') ? '<div class="sect">Kiểm tra</div>' + groups + (b.WarningCount ? kv('Cảnh báo', b.WarningCount) : '') : '');
}

document.addEventListener('click', async (e) => {
  const role = e.target.closest('[data-role]'); if (role) { app.show[role.dataset.role] = !app.show[role.dataset.role]; return showChanged(); }
  const conc = e.target.closest('[data-conc]'); if (conc) { app.show.concrete = conc.dataset.conc; return showChanged(); }
  if (e.target.closest('[data-look]')) return openBeam();
  if (e.target.closest('#beamwin')) return;
  const whole = e.target.closest('[data-whole]'); if (whole) { app.barsWhole = whole.dataset.whole === '1'; return refreshBars(); }
  const pm = e.target.closest('[data-pm]'); if (pm) { setMode(pm.dataset.pm); return render(); }
  const pg = e.target.closest('[data-pg]'); if (pg) { app.partGroup = app.partGroup === pg.dataset.pg ? null : pg.dataset.pg; app.part = null; app.sel = null; return render(); }
  const pb = e.target.closest('[data-pb]'); if (pb) { app.partBy = pb.dataset.pb; app.partGroup = null; return render(); }
  const own = e.target.closest('[data-own]'); if (own) { app.forceOwn = own.dataset.own === '1'; return render(); }
  const chip = e.target.closest('[data-g]'); if (chip) { app.steelGroup = app.steelGroup === chip.dataset.g ? null : chip.dataset.g; return render(); }
  const row = e.target.closest('tr[data-b]'); if (row) { app.sel = beamsOf().findIndex((b) => b.Code === row.dataset.b); if (app.sel < 0) app.sel = null; return render(); }
  const vb = e.target.closest('[data-v]'); if (vb) { app.view = vb.dataset.v; return render(); }
  const t = e.target.closest('[data-s]'); if (t) { await loadStory(t.dataset.s); return render(); }
  const b = e.target.closest('.beam'); if (b) { app.sel = Number(b.dataset.i); render(); }
});

// ---- Thép: as the plan "Tô theo Bố trí thép" of dcviet shows it (spec plan-display-options.md PDO-R31, R32). The comparison with the continuous neighbour is dcviet's own (beam__rebar-overview). ----
const JOINT = tinted({
  BothDiffer: { vn: 'Khác dầm kề: thép trên và dưới', color: '#c58bff' }, TopDiffers: { vn: 'Khác dầm kề: thép trên', color: '#ffa03a' },
  BottomDiffers: { vn: 'Khác dầm kề: thép dưới', color: '#4da3ff' }, Same: { vn: 'Giống dầm kề (trên, dưới)', color: '#3ddc84' },
  NoNeighbour: { vn: 'Không có dầm kề liên tục', color: '#3fd0d0' }, NoBars: { vn: 'Chưa nhập thép dọc', color: '#8a94a8' }, NotEntered: { vn: 'Chưa nhập thép', color: '#6b7789' },
});
const JOINT_ORDER = ['BothDiffer', 'TopDiffers', 'BottomDiffers', 'Same', 'NoNeighbour', 'NoBars', 'NotEntered'];
async function rebarOf(story) {
  if (app.rebar[story]) return app.rebar[story];
  try { app.rebar[story] = await tool('beam__rebar-overview', { Story: story }); } catch (e) { app.rebar[story] = { Story: story, Beams: [], Axes: [], Error: String(e.message) }; }
  return app.rebar[story];
}
const jointOf = (b) => JOINT[jointKey(b)] || JOINT.NotEntered;
const steelChips = (beams, keep) => JOINT_ORDER.map((k) => ({ k, n: beams.filter((b) => jointKey(b) === k).length })).filter((g) => g.n > 0)
  .map((g) => `<span class="chip2 ${keep != null && keep !== g.k ? 'off' : ''}" style="--c:${JOINT[g.k].color}" data-g="${g.k}"><b>${g.n}</b>${esc(JOINT[g.k].vn)}</span>`).join('');
const posCell = (p) => {
  const line = (pre, t, cls) => `<span class="l ${cls || ''}"><i>${pre}</i>${esc(t)}</span>`;
  const tops = (p.Top || []).map((t) => line('', t, p.TopDiffers ? 'dt' : '')).join('') || '<span class="l none">T: —</span>';
  const bots = (p.Bottom || []).map((t) => line('', t, p.BottomDiffers ? 'db' : '')).join('') || '<span class="l none">B: —</span>';
  return tops + bots + `<span class="l ${p.StirrupChanges ? 'ds' : ''}">${esc(p.Stirrup || 'đai: –')}</span>`;
};
async function refreshSteel() {
  const host = $('steel'), story = app.story, data = await rebarOf(story);
  if (app.view !== 'steel' || story !== app.story) return;
  const beams = data.Beams || [];
  if (!beams.length) { host.innerHTML = '<p class="dim">' + esc(data.Error || 'Chưa có bảng thiết kế cho tầng này.') + '</p>'; return; }
  const keep = app.steelGroup, sel = beamsOf()[app.sel]?.Code, byCode = new Map(beams.map((b) => [b.Code, b]));
  const row = (b) => `<tr class="row ${b.Code === sel ? 'sel' : ''}" data-b="${esc(b.Code)}"><td><i class="dot" style="background:${jointOf(b).color}"></i>${esc(nameOf(b.Code))}${twin(b.Code) ? ` <small class="dim">${esc(twin(b.Code))}</small>` : ''}</td><td>${esc(b.Width)}×${esc(b.Height)}</td>${b.HasRebar ? (b.Positions || []).map((p) => '<td>' + posCell(p) + '</td>').join('') : '<td colspan="3" class="none">Chưa nhập thép</td>'}</tr>`;
  let body = '';
  const placed = new Set();
  const singles = [];
  for (const ax of data.Axes || []) {
    if (ax.Beams.length === 1) { const b = byCode.get(ax.Beams[0]); placed.add(ax.Beams[0]); if (b && (keep == null || jointKey(b) === keep)) singles.push(b); continue; }
    const items = ax.Beams.map((c) => byCode.get(c)).filter((b) => b && (keep == null || jointKey(b) === keep));
    ax.Beams.forEach((c) => placed.add(c));
    if (!items.length) continue;
    body += `<tr class="axis"><td colspan="5"><i class="dot" style="background:${(JOINT[axisKey(ax, beams)] || JOINT.NotEntered).color}"></i>Trục ${ax.Number}: ${esc(axisName(ax))}${ax.DiameterDiffers ? ' · khác đường kính ở gối' : ''}</td></tr>` + items.map(row).join('');
  }
  if (singles.length) body += `<tr class="axis"><td colspan="5">Dầm một nhịp (${singles.length})</td></tr>` + singles.map(row).join('');
  const rest = beams.filter((b) => !placed.has(b.Code) && (keep == null || jointKey(b) === keep));
  if (rest.length) body += '<tr class="axis"><td colspan="5">Chưa có hình học (không xếp được vào trục)</td></tr>' + rest.map(row).join('');
  host.innerHTML = `${caution()}<div class="chips">${steelChips(beams, keep)}</div><table><thead><tr><th>Dầm</th><th>Tiết diện</th><th>Trái (đầu I)</th><th>Giữa</th><th>Phải (đầu J)</th></tr></thead><tbody>${body}</tbody></table>
    <p class="dim" style="margin:8px 0 0">Chữ cam: thép trên khác dầm kề ở đầu liên tục · chữ xanh: thép dưới khác dầm kề · đai đậm: đai khác nhau giữa ba vị trí.</p>`;
}

// ---- Nội lực: the ULS envelopes dcviet read from ETABS (beam__force-diagrams), on the plan and in 3D. ----
async function forcesOf(story) {
  if (app.forces[story]) return app.forces[story];
  let data;
  if (app.demo) data = { Beams: (app.geo[story]?.Beams || []).map((g, i) => demoForces(g.Code, Math.hypot(g.EndX - g.StartX, g.EndY - g.StartY), i)) };
  else try { data = await tool('beam__force-diagrams', { Story: story }); }
  catch (e) { data = { Beams: [], Error: /unknown tool|không có công cụ|not found/i.test(e.message) ? 'bản dcviet đang mở chưa có lệnh đọc biểu đồ nội lực' : String(e.message) }; }
  const byCode = new Map((data.Beams || []).map((l) => [l.Code, l])), made = {};
  app.forces[story] = { ...data, line: (code) => byCode.get(code), of: (code, kind) => { const kept = made[kind] = made[kind] || {}; return code in kept ? kept[code] : (kept[code] = diagramOf(byCode.get(code), kind)); } };
  if (story === app.story && app.sel != null) renderBeam(); // the card was drawn before its forces came
  return app.forces[story];
}
/** The largest ordinate of some beams (null = the story): what the common scale puts at full height. */
const forcePeak = (data, codes) => Math.max(0, ...(codes || (data.Beams || []).map((l) => l.Code)).map((c) => data.of(c, app.force)?.peak || 0));
const scopeOf = (codes) => (!codes ? 'tầng' : codes.length > 1 ? 'trục' : 'dầm');
/** The scale switch and the colours; what is drawn, its unit and its scale go under the picture (forceNote), where a narrow screen shows them too. */
function forceBar(data, codes) {
  const all = codes || (data.Beams || []).map((l) => l.Code), n = all.filter((c) => data.of(c, app.force)).length;
  if (data.Error || !n) return `<span class="dim">${esc(data.Error || (app.force === 'T' && data.Beams?.length ? all.map((c) => data.line(c)?.TorsionProblem).find(Boolean) : '') || 'Chưa có biểu đồ nội lực: cần trích nội lực trong dcviet.')}</span>`;
  const drawn = all.map((c) => data.of(c, app.force)).filter(Boolean), states = new Set(drawn.flatMap((d) => d.pieces.map((p) => p.state)));
  return (all.length > 1 ? seg('own', [['0', 'Chung tỉ lệ'], ['1', 'Từng dầm']], app.forceOwn ? '1' : '0') : '')
    + `<span class="flegend">${!can('ketQua') ? '' : [['passed', 'đạt'], ['failed', 'không đạt'], ['none', 'chưa có kết quả']].filter(([k]) => states.has(k)).map(([k, t]) => `<i style="background:${TINT[k]}"></i>${t}`).join(' ')}</span>`;
}
/** Under the picture: the force, its unit, the combination, the largest value and which side is which; null when nothing is drawn. */
function forceNote(data, codes) {
  if (!app.force || !data || data.Error) return null;
  const f = FORCES[app.force], all = codes || (data.Beams || []).map((l) => l.Code), n = all.filter((c) => data.of(c, app.force)).length, combos = [...new Set((data.Beams || []).map((l) => l.Combo))];
  if (!n) return null;
  const missing = (codes ? 0 : data.WithoutDiagram || 0) + all.length - n;
  return `${f.name}, ${f.unit} · bao TTGH I${combos.length === 1 && combos[0] ? ` (${combos[0]})` : ''} · lớn nhất ${scopeOf(codes)} ${fmt(forcePeak(data, codes))} · ${f.over}${missing ? ` · ${missing} dầm không có ${app.force}` : ''}`;
}
/** The extremes of the picked beam, and what an engineer must know before reading them as design forces. */
function forceText(code) {
  const data = app.force && app.view !== 'steel' && app.forces[app.story], line = data && data.line(code); if (!line) return '';
  const row = (k) => { const d = data.of(code, k); return kv(FORCES[k].name, d ? `${fmt(Math.max(...d.hi))} / ${fmt(Math.min(...d.lo))} ${FORCES[k].unit}` : 'không có theo trạm'); };
  const note = line.UsesMarkEnvelope ? 'Thiết kế đang dùng bao của nhóm cùng Mark, có thể lớn hơn biểu đồ riêng của dầm này.' : line.ForcesEdited ? 'Kỹ sư đã sửa ô nội lực thiết kế; biểu đồ vẫn là số đọc từ ETABS.' : '';
  return `<div class="sect">Nội lực · max / min</div>` + ['M', 'V', 'T'].map(row).join('') + (note ? `<p class="dim">${note}</p>` : '');
}
const forceTip = (h) => { const d = app.force && h.along != null && app.forces[h.story || app.story]?.of(h.code, app.force); return d ? readAt(d, app.force, h.along) : ''; };

// ---- 3D (Three.js) ----
async function verticalsOf(story) {
  if (app.vert[story]) return app.vert[story];
  try { app.vert[story] = (await tool('vertical__geometry', { Story: story })).Members || []; } catch { app.vert[story] = []; }
  return app.vert[story];
}
let planTicket = 0;
async function refreshPlan() {
  const story = app.story, ticket = ++planTicket;
  await Promise.all([geometryOf(story), verticalsOf(story), slabsOf(story), app.planSteel || (app.force && app.sel != null) ? rebarOf(story) : null, app.force ? forcesOf(story) : null]);
  if (ticket !== planTicket || app.view !== 'map' || story !== app.story) return;
  const real = hasPlan(story);
  if ($('planreal').hidden === real) return render(); // the first load decided to show the plan: draw the screen again once
  if (!real) return;
  const host = $('planreal');
  if (!app.plan) { host.innerHTML = '<div class="planbar" id="planbar"></div><div class="note"></div>'; const svgHost = app.planHost = document.createElement('div'); svgHost.style.cssText = 'position:absolute;inset:50px 0 0 0'; host.prepend(svgHost); app.plan = createPlan(svgHost, { onPick: (code, part) => { if (code) selectBeam(app.story, code); else if (part) selectPart(part); else if (app.part || ((app.planSteel || app.force) && app.sel != null)) { app.sel = null; app.part = null; render(); } }, onHover }); app.planStory = null; }
  const members = app.vert[story] || [];
  const b = beamsOf()[app.sel];
  let steel = null, colors = null, dim = null, bar = '', axisLabels = null, steelCodes = null, force = null, caption = null;
  if (app.planSteel) {
    const ov = app.rebar[story]?.Beams || [], axes = app.rebar[story]?.Axes || [];
    steel = Object.fromEntries(ov.map((x) => [x.Code, x])); colors = {};
    const selAxis = b ? axes.find((ax) => ax.Beams.includes(b.Code)) : null;
    if (selAxis) { // one axis in detail (PDO-R32 c): its beams by their own comparison with the neighbour, steel written on them; the rest dimmed
      steelCodes = new Set(selAxis.Beams);
      ov.forEach((x) => { colors[x.Code] = jointOf(x).color; });
      dim = new Set(ov.filter((x) => !steelCodes.has(x.Code)).map((x) => x.Code));
      bar = `<span class="chip2" style="--c:var(--accent)"><b>Trục ${selAxis.Number}</b>${esc(axisName(selAxis))}</span>` + steelChips(ov.filter((x) => steelCodes.has(x.Code)), null);
    } else { // overview (PDO-R32 b): one colour per axis, no steel text, the axis name on its longest span
      axisLabels = {};
      for (const ax of axes) {
        ax.Beams.forEach((c) => { colors[c] = (JOINT[axisKey(ax, ov)] || JOINT.NotEntered).color; });
        if (ax.Beams.length > 1) { const longest = ax.Beams.map((c) => app.geo[story].Beams.find((g) => g.Code === c)).filter(Boolean).sort((p, q) => Math.hypot(q.EndX - q.StartX, q.EndY - q.StartY) - Math.hypot(p.EndX - p.StartX, p.EndY - p.StartY))[0]; if (longest) axisLabels[longest.Code] = 'Trục ' + ax.Number; }
      }
      const byAxis = ov.map((x) => { const ax = axes.find((a) => a.Beams.includes(x.Code)); return { JointClass: ax ? axisKey(ax, ov) : jointKey(x) }; });
      if (app.steelGroup != null) dim = new Set(ov.filter((x, i) => byAxis[i].JointClass !== app.steelGroup).map((x) => x.Code));
      bar = steelChips(byAxis, app.steelGroup) + '<span class="dim">Bấm một dầm để xem thép cả trục</span>';
    }
  }
  let zoomTo = steelCodes;
  if (app.force) { // the story, or the axis of the picked beam: its beams continuous over their supports, the rest dimmed
    const data = app.forces[story], beams = app.geo[story].Beams, axis = b ? app.rebar[story]?.Axes?.find((ax) => ax.Beams.includes(b.Code))?.Beams || [b.Code] : null, some = axis ? beams.filter((g) => axis.includes(g.Code)) : beams;
    const long = Math.max(1, ...some.map((g) => Math.hypot(g.EndX - g.StartX, g.EndY - g.StartY))), high = axis ? Math.min(2200, Math.max(900, long * 0.28)) : 1900, peak = forcePeak(data, axis);
    force = { of: (c) => data.of(c, app.force), scale: (d) => (app.forceOwn ? high * (axis ? 1 : 0.7) / (d.peak || 1) : high / (peak || 1)) };
    colors = Object.fromEntries(beams.map((g) => [g.Code, tone('#5f7596')]));
    if (axis) { zoomTo = new Set(axis); dim = new Set(beams.filter((g) => !zoomTo.has(g.Code)).map((g) => g.Code)); }
    bar = forceBar(data, axis); caption = forceNote(data, axis);
  }
  const picture = partPicture(); if (picture) { bar = partBar(picture); colors = Object.fromEntries((app.geo[story].Beams || []).map((g) => [g.Code, tone('#5f7596')])); }
  $('planbar').innerHTML = seg('pm', [['code', 'Mã dầm'], ...(can('thep') ? [['steel', 'Thép']] : []), ...partModes(), ...forceModes()], app.force || partMode() || (app.planSteel ? 'steel' : 'code')) + bar;
  setNote(host, caption || (TOUCH ? 'Một ngón để dịch · hai ngón để phóng · chạm một cấu kiện để chọn' : 'Kéo để dịch · cuộn để phóng · bấm một dầm, cột, vách hoặc sàn để chọn'), !!caption);
  app.planHost.style.top = $('planbar').offsetTop + $('planbar').offsetHeight + 12 + 'px'; // the chips may take two lines: the drawing starts below them
  app.plan.setData({ force, nameOf, steel, colors, dim, axisLabels, steelCodes, beams: app.geo[story].Beams || [], verts: members, slabs: app.slabs[story] || [], partMode: partMode(), partsOpen: !app.planSteel && !app.force, paint: picture?.paint, partNote: (mode, x) => noteOfPart(mode, x, picture ? partBy(mode) : ''), part: app.part, reframe: app.planStory !== story }, b?.Code);
  // Steel on the plan: glide to the picked axis (its notes are unreadable at the scale of a whole floor), and back when it is let go.
  const axisKeyNow = zoomTo ? story + [...zoomTo].join() : '', more = force ? 1300 : 0;
  if (axisKeyNow !== (app.planAxis || '') && app.planStory === story) app.plan.focus(zoomTo, zoomTo ? more : 0);
  else if (axisKeyNow && app.planStory !== story) app.plan.focus(zoomTo, more);
  app.planAxis = axisKeyNow; app.planStory = story;
}
function setNote(host, text, read) { const n = host.querySelector('.note'); n.textContent = text; n.classList.toggle('read', read); }
function onHover(h) { const tip = $('tip'); if (!h) return (tip.hidden = true); tip.hidden = false; tip.textContent = h.part ? tipOf(h.part) : `${nameOf(h.code, h.story)} · ${forceTip(h) || `${[h.section, OVERALL_VN[h.state]].filter(Boolean).join(' · ')}`}`; tip.style.left = Math.max(8, Math.min(h.x + 14, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = h.y + 12 + 'px'; }
async function geometryOf(story) {
  if (app.geo[story]) return app.geo[story];
  try { app.geo[story] = unjudged(await tool('beam__geometry', { Story: story })); } catch (e) { app.geo[story] = { Story: story, Beams: [], WithoutGeometry: 0, Error: String(e.message) }; }
  return app.geo[story];
}
/** The slabs of a story: the ETABS areas dcviet has read, and the slabs drawn in dcviet that are not in ETABS yet. A dcviet or a package from before slabs__geometry has only the second. */
async function slabsOf(story) {
  if (app.slabs[story]) return app.slabs[story];
  const sim = app.simulated = app.simulated || tool('slabs__list').then((r) => r.Slabs || [], () => []);
  const [own, read] = await Promise.all([sim, tool('slabs__geometry', { Story: story }).catch(() => ({}))]), etabs = read.Slabs || [];
  if (app.slabs[story] || sim !== app.simulated) return app.slabs[story] || []; // read twice at once, or another project was opened meanwhile
  app.slabs[story] = [...etabs, ...own.filter((s) => s.Story === story && !(s.Built && etabs.length)).map((s) => ({ ...s, Simulated: true }))];
  app.slabs[story].note = [read.RevitOnly ? `Revit có thêm ${read.RevitOnly} sàn mà ETABS không có.` : '', read.CompareProblem ? 'Chưa so với Revit: ' + read.CompareProblem : ''];
  return app.slabs[story];
}

// ---- Cột vách, Sàn: two more ways to look at the plan and the 3D model. The picked one is app.part = { mode: 'vert' | 'slab', i: its place in the list of the story }. ----
const hasPlan = (story) => app.geo[story]?.Beams?.length > 0 || app.vert[story]?.length > 0 || app.slabs[story]?.length > 0;
const partsOf = (mode, story = app.story) => (mode === 'slab' ? app.slabs[story] : app.vert[story]) || [];
/** The mode in front, when the story has such parts; a story without them shows its beams, and the mode is back on the next one. */
const partMode = () => (app.partMode && app.view !== 'steel' && partsOf(app.partMode).length ? app.partMode : '');
const partModes = () => [['vert', 'Cột vách'], ['slab', 'Sàn']].filter(([k]) => partsOf(k).length);
function setMode(k) { app.planSteel = k === 'steel'; app.force = FORCES[k] ? k : ''; app.partMode = k === 'vert' || k === 'slab' ? k : ''; app.partGroup = null; if (app.partMode) { app.sel = null; if (app.part?.mode !== k) app.part = null; } }
const comparesParts = (mode) => can('noiBo') && isCompared(partsOf(mode));
const partBy = (mode) => (app.partBy === 'compare' && comparesParts(mode) ? 'compare' : 'size');
const partPicture = () => { const mode = partMode(); return mode ? pictureOf(mode, partsOf(mode), partBy(mode), app.partGroup) : null; };
const partBar = (p) => { const mode = partMode(); return (comparesParts(mode) ? seg('pb', [['size', mode === 'slab' ? 'Bề dày' : 'Tiết diện'], ['compare', 'So Revit']], partBy(mode)) : '') + groupChips(p); };
const tipOf = (part) => { const x = partsOf(part.mode)[part.i]; return x ? tipOfPart(part.mode, x) : ''; };
function selectPart(part) { app.sel = null; app.part = part; render(); }
/** The card without a beam: the picked part, else the groups of the mode in front. */
function partText() {
  const x = app.part && partsOf(app.part.mode)[app.part.i], mode = partMode(); if (x) return partCard(app.part.mode, x, can('noiBo'));
  return mode ? summaryCard(mode, app.story, partsOf(mode), partPicture(), partBy(mode), mode === 'slab' && can('noiBo') ? app.slabs[app.story].note : []) : '';
}
async function refresh3d() {
  const host = $('view3d');
  if (!app.v3) {
    host.innerHTML = '<div class="planbar bar3d" id="bar3d" hidden></div><div class="note"></div>';
    app.v3 = createView3d(host, {
      onPick: (p) => { if (p?.part) selectPart(p.part); else if (p) selectBeam(p.story, p.code); else if (app.sel != null || app.part) { app.sel = null; app.part = null; render(); } },
      onHover: (h) => { const tip = $('tip'); if (!h) return (tip.hidden = true); tip.hidden = false; tip.textContent = h.text || (h.part && tipOf(h.part)) || `${nameOf(h.code, h.story)} · ${forceTip(h) || `${[h.section, OVERALL_VN[h.state]].filter(Boolean).join(' · ')}`}`; tip.style.left = Math.max(8, Math.min(h.x + 14, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = h.y + 12 + 'px'; },
    });
  }
  const names = (app.ws?.Stories || []).filter((s) => s.TableBeams > 0 || s.Name === app.story).map((s) => s.Name);
  await Promise.all([...names.map(slabsOf), ...names.map(verticalsOf)]);
  const geos = await Promise.all(names.map(geometryOf)), story = app.story;
  if (app.force) await forcesOf(story);
  if (story !== app.story) return;
  if (app.view !== '3d') return;
  const stories = names.map((n, i) => ({ name: n, elevation: geos[i].ElevationMm, beams: geos[i].Beams || [], slabs: app.slabs[n] || [], verticals: app.vert[n] || [] }));
  // The building is built again only when what it is made of changed, not at every pick.
  const picture = partPicture(), made = [app.story, picture ? [partMode(), partBy(partMode()), picture.only].join() : '', ...stories.flatMap((s) => [s.beams, s.slabs, s.verticals])];
  if (!app.v3made || made.length !== app.v3made.length || made.some((x, i) => x !== app.v3made[i])) { app.v3.setData(stories, app.story, picture && { mode: partMode(), of: picture.paint }); app.v3made = made; }
  const b = beamsOf()[app.sel]; app.v3.select(b ? app.story : null, b?.Code, b ? null : app.part);
  const missing = geos.reduce((a, g) => a + (g.WithoutGeometry || 0) + (g.Error ? 1 : 0), 0), drawn = geos.reduce((a, g) => a + (g.Beams || []).length, 0);
  app.hint3d = drawn ? `${TOUCH ? 'Một ngón để xoay · hai ngón để phóng · chạm một dầm để xem thép, một vách hoặc sàn để xem kích thước' : 'Kéo để xoay · cuộn để phóng · bấm một dầm để xem thép, một cột, vách hoặc sàn để xem kích thước · bấm chỗ trống để ra ngoài'}${missing ? ' · ' + missing + ' dòng chưa có hình học' : ''}` : 'Chưa có dầm nào có hình học (cần đọc hình học từ ETABS trước).';
  if (!drawn && !hasPlan(story)) setNote(host, app.hint3d, false); else if (!drawn) app.hint3d = 'Tầng này chỉ có cột, vách, sàn.';
  app.v3.start();
  if (!b) drawForces3d(null);
  refreshBars();
}
/** The diagrams in 3D: of the story shown, or only of the beams whose bars are in view. */
function drawForces3d(codes) {
  const story = app.story, data = app.force && app.forces[story], beams = app.geo[story]?.Beams || [];
  // The same picture is not built again at every render.
  const key = data ? [story, app.force, app.forceOwn, codes ? codes.join() : ''].join('|') : ''; if (app.v3force === key && app.v3forceOf === data) return; app.v3force = key; app.v3forceOf = data;
  if (!data) return app.v3.setForces([]);
  const high = codes ? 0.9 : 2, peak = forcePeak(data, codes);
  app.v3.setForces(beams.filter((g) => !codes || codes.includes(g.Code)).map((geo) => ({ story, geo, d: data.of(geo.Code, app.force) })).filter((x) => x.d).map((x) => ({ ...x, k: app.forceOwn ? (codes ? high : 1.2) / (x.d.peak || 1) : high / (peak || 1) })));
}

// The bars are read for the picked beam only (or its axis when asked), at most 12 beams a call, and kept until dcviet is read again.
const MAX_BARS = 12;
async function barsOf(story, codes) {
  const kept = app.bars[story] = app.bars[story] || {}, need = codes.filter((c) => !kept[c]);
  if (app.demo) need.forEach((c) => { const b = app.geo[story].Beams.find((g) => g.Code === c); kept[c] = demoBars(c, Math.hypot(b.EndX - b.StartX, b.EndY - b.StartY), b.Width, b.Height); });
  else for (let i = 0; i < need.length; i += MAX_BARS) {
    const part = need.slice(i, i + MAX_BARS);
    try { (await tool('beam__rebar-model', { Story: story, Beams: part })).Beams.forEach((l) => { kept[l.Code] = l; }); }
    catch (e) { const why = /unknown tool|không có công cụ|not found/i.test(e.message) ? 'bản dcviet đang mở chưa có lệnh đọc thép 3D' : String(e.message); part.forEach((c) => { kept[c] = { Code: c, Problem: why, failed: true }; }); }
  }
  return kept;
}
let barsTicket = 0;
async function refreshBars() {
  const ticket = ++barsTicket, story = app.story, code = beamsOf()[app.sel]?.Code, geo = app.geo[story]?.Beams || [];
  if (!code || !can('thep') || !geo.some((g) => g.Code === code)) { app.barsKey = ''; app.v3.setDetail([], null); return drawBar3d(); }
  const axis = (await rebarOf(story)).Axes?.find((a) => a.Beams.includes(code))?.Beams || [code];
  const codes = app.barsWhole ? axis : [code];
  drawForces3d(codes);
  drawBar3d(axis.length, true);
  const kept = await barsOf(story, codes);
  if (ticket !== barsTicket || app.view !== '3d') return;
  const list = codes.map((c) => ({ story, geo: geo.find((g) => g.Code === c), line: kept[c] })).filter((d) => d.geo && d.line?.Sets?.length);
  // Glide only when another beam (or the whole axis) comes into view, not when the same bars are read again.
  const key = story + codes.join() + code, moved = key !== app.barsKey; app.barsKey = list.length ? key : '';
  app.v3.setDetail(list, moved ? new Set(codes) : null); app.v3.setShow(app.show);
  renderBeam(); drawBar3d(axis.length);
}
/** The switches, only while a beam is picked: what of it is drawn. */
function drawBar3d(spans = app.barSpans || 1, loading = false) {
  const bar = $('bar3d'), code = beamsOf()[app.sel]?.Code; app.barSpans = spans; if (!bar) return;
  bar.hidden = false;
  const data = app.force && app.forces[app.story], axis = code && app.barsWhole ? app.rebar[app.story]?.Axes?.find((a) => a.Beams.includes(code))?.Beams || [code] : code ? [code] : null;
  if (app.hint3d) { const caption = forceNote(data, axis); setNote($('view3d'), caption || app.hint3d, !!caption); }
  const lead = (forceModes().length + partModes().length ? seg('pm', [['', 'Dầm'], ...partModes(), ...forceModes()], app.force || partMode()) : '') + (data ? forceBar(data, axis) : '') + (partMode() ? partBar(partPicture()) : '');
  if (!code) { bar.innerHTML = lead; return; }
  const line = app.bars[app.story]?.[code];
  if (!line) { bar.innerHTML = lead + `<span class="dim">${loading ? 'Đang đọc thanh thép…' : ''}</span>`; return; }
  if (!line.Sets?.length) { bar.innerHTML = lead + `<span class="dim">${esc(nameOf(code))}: ${esc(line.Problem || 'chưa có thanh thép để vẽ.')}</span>`; return; }
  bar.innerHTML = lead + '<button class="look" data-look>Xem kỹ</button>' + (spans > 1 ? seg('whole', [['0', 'Dầm này'], ['1', `Cả trục (${spans})`]], app.barsWhole ? '1' : '0') : '') + switches(line);
}
const forceModes = () => (can('noiLuc') ? [['M', 'M'], ['V', 'V'], ['T', 'T']] : []);
const seg = (attr, items, now) => '<span class="seg">' + items.map(([v, t]) => `<button data-${attr}="${v}" class="${v === now ? 'on' : ''}">${t}</button>`).join('') + '</span>';
/** Concrete and each kind of steel the beam has: the same switches in the 3D view and in the window of the beam. */
function switches(line) {
  const has = new Set(line.Sets.map((s) => s.Role));
  return '<span class="dim">Bê tông</span>' + seg('conc', [['soft', 'Trong'], ['line', 'Nét'], ['none', 'Tắt']], app.show.concrete)
    + Object.entries(ROLES).filter(([k]) => has.has(k)).map(([k, r]) => `<span class="chip2 ${app.show[k] ? '' : 'off'}" style="--c:#${r.color.toString(16).padStart(6, '0')}" data-role="${k}"><b>${app.show[k] ? '●' : '○'}</b>${r.vn}</span>`).join('');
}
function showChanged() {
  app.v3?.setShow(app.show); drawBar3d();
  const line = app.bars[app.story]?.[beamsOf()[app.sel]?.Code]; if (app.win?.isOpen && line) { app.win.bar(switches(line)); app.win.setShow(app.show); }
}
document.addEventListener('pointerover', (e) => { const r = e.target.closest?.('[data-mark]'); if (!r) return; if (app.win?.isOpen) app.win.light(Number(r.dataset.mark)); else app.v3?.light(beamsOf()[app.sel]?.Code, r.dataset.mark); });
document.addEventListener('pointerout', (e) => { if (e.target.closest?.('[data-mark]')) { app.v3?.light(null); app.win?.light(null); } });

// ---- The window of the picked beam (beamwin.js): opened from any view, reads the bars of that beam only. ----
let winTicket = 0;
async function openBeam() {
  const ticket = ++winTicket, story = app.story, b = beamsOf()[app.sel]; if (!b || !can('thep')) return;
  const [kept, over] = await Promise.all([barsOf(story, [b.Code]), rebarOf(story)]), line = kept[b.Code];
  if (ticket !== winTicket || beamsOf()[app.sel]?.Code !== b.Code) return;
  if (!line?.Sets?.length) { const at = document.querySelector('[data-look]'); if (at) { at.textContent = line?.Problem || 'Chưa có thanh thép để vẽ.'; at.disabled = true; } return app.win?.close(); }
  if (!app.win) app.win = createBeamWindow($('beamwin'), { onStep: stepBeam });
  const axis = over.Axes?.find((a) => a.Beams.includes(b.Code))?.Beams || [b.Code], i = axis.indexOf(b.Code);
  app.win.open({ title: nameOf(b.Code), sub: `${b.Width} × ${b.Height} mm · ${story}${axis.length > 1 ? ` · nhịp ${i + 1}/${axis.length} của trục` : ''}${app.pack?.access?.note ? ' · ' + app.pack.access.note : ''}`, line, switches: switches(line), step: [i > 0, i < axis.length - 1], show: app.show });
}
/** The beam before or after in its axis; one without bars is passed over. */
async function stepBeam(by) {
  const code = beamsOf()[app.sel]?.Code, over = await rebarOf(app.story), axis = over.Axes?.find((a) => a.Beams.includes(code))?.Beams || [];
  const next = axis[axis.indexOf(code) + by]; if (!next) return;
  app.sel = beamsOf().findIndex((b) => b.Code === next); render(); await openBeam();
}
async function selectBeam(story, code) {
  if (story !== app.story) await loadStory(story);
  app.sel = beamsOf().findIndex((b) => b.Code === code); if (app.sel < 0) app.sel = null;
  render();
}

/** Light to dark and back: the drawings are made again in the other colours, from what is already read. The camera, the zoom and the picked beam stay. */
async function retone() {
  switchTheme(); app.v3made = null; app.v3force = null; app.v3?.relight(); if (!app.ws) return; render(); if (app.win?.isOpen) await openBeam();
}
$('tone').addEventListener('click', retone);

// Command palette: the only "control" surface, so the screen stays free of buttons.
const commands = [
  { t: 'Đổi sang chế độ sáng', when: () => !isLight(), f: retone },
  { t: 'Đổi sang chế độ tối', when: isLight, f: retone },
  { t: 'Làm mới dữ liệu', f: async () => {
    if (app.project) return openProject(app.project.id, app.project.name, true).then(() => say('Đã đọc lại bản đăng mới nhất.'), (e) => (account.state === 'out' ? gate.signIn('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.') : say(e.message)));
    if (app.pack && !app.pack.url) return say('Gói xem không tự đổi. Muốn số mới, xuất lại gói từ dcviet rồi mở gói đó.');
    if (app.pack) { const r = await fetch(app.pack.url).catch(() => null); if (r?.ok) await showPackage(await r.blob(), app.pack.name, app.pack.url); else say('Chưa tải lại được gói xem.'); return; }
    forget(); await load();
  } },
  { t: 'Mở gói xem ' + EXTENSION, f: () => $('packFile').click() },
  { t: 'Gói trên máy này, cài trang như app', when: () => app.alone, f: () => openShelf(true) },
  { t: 'Đăng nhập', when: () => account.state === 'out' || (account.state === 'none' && app.alone), f: () => gate.signIn('', !!app.pack) },
  { t: 'Dự án của tôi, đăng xuất', when: () => account.state === 'in', f: () => gate.projects(!!app.pack) },
  { t: 'Đọc dcviet đang chạy', when: () => !app.alone && account.state === 'none', f: async () => { app.pack = null; app.demo = false; forget(); app.story = null; await load(); } },
  ...['M', 'V', 'T'].map((k) => ({ t: 'Biểu đồ ' + FORCES[k].name.toLowerCase().replace(/ ([mvt]\d?)$/, (x) => x.toUpperCase()), when: () => can('noiLuc'), f: () => { if (app.view === 'steel') app.view = 'map'; setMode(k); render(); } })),
  ...[['vert', 'Xem cột, vách: tiết diện'], ['slab', 'Xem sàn: bề dày, diện tích']].map(([k, t]) => ({ t, when: () => partsOf(k).length > 0, f: () => { if (app.view === 'steel') app.view = 'map'; setMode(k); render(); } })),
  { t: 'Xem mô hình 3D', f: () => { app.view = '3d'; render(); } },
  { t: 'Mặt bằng: ghi thép trên dầm', when: () => can('thep'), f: () => { app.view = 'map'; setMode('steel'); render(); } },
  { t: 'Xem kỹ dầm đang chọn', when: () => can('thep'), f: () => openBeam() },
  { t: 'Xem thép dầm', when: () => can('thep'), f: () => { app.view = 'steel'; render(); } },
  { t: 'Xem bản đồ dầm', f: () => { app.view = 'map'; app.partMode = ''; render(); } },
  { t: 'Chuyển sang dữ liệu minh họa', f: () => { app.pack = null; forget(); demoData(); app.demo = true; app.note = 'minh họa'; app.story = app.ws.SelectedStory; render(); } },
];
let pi = 0;
function drawPalette() {
  const q = $('cmd').value.toLowerCase();
  const items = [...commands.filter((c) => !c.when || c.when()), ...(app.ws?.Stories || []).map((s) => ({ t: 'Đi tới ' + s.Name, f: async () => { await loadStory(s.Name); render(); } }))].filter((c) => c.t.toLowerCase().includes(q));
  pi = Math.min(pi, Math.max(0, items.length - 1));
  $('cmdList').innerHTML = items.map((c, i) => `<li class="${i === pi ? 'on' : ''}" data-i="${i}">${esc(c.t)}</li>`).join('');
  return items;
}
function openPalette() { $('palette').hidden = false; $('cmd').value = ''; pi = 0; drawPalette(); $('cmd').focus(); }
function closePalette() { $('palette').hidden = true; }
document.addEventListener('keydown', async (e) => {
  if ($('shelf').open || gate.isOpen) return; // these close themselves
  if (e.key === 'Escape' && $('palette').hidden && app.win?.isOpen) return app.win.close();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return $('palette').hidden ? openPalette() : closePalette(); }
  if ($('palette').hidden) return;
  const items = drawPalette();
  if (e.key === 'Escape') closePalette();
  else if (e.key === 'ArrowDown') { pi = Math.min(items.length - 1, pi + 1); drawPalette(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { pi = Math.max(0, pi - 1); drawPalette(); e.preventDefault(); }
  else if (e.key === 'Enter' && items[pi]) { closePalette(); await items[pi].f(); }
});
$('cmd').addEventListener('input', () => { pi = 0; drawPalette(); });
$('cmdList').addEventListener('click', async (e) => { const li = e.target.closest('li'); if (!li) return; const it = drawPalette()[Number(li.dataset.i)]; closePalette(); await it.f(); });

// Coming back from dcviet to this page: read again only what is on the screen (the checks and the steel of the story shown); the geometry is kept. No polling.
let refreshing = false;
async function refreshShown() {
  if (app.demo || app.pack || refreshing || document.hidden || !app.story) return; refreshing = true;
  try {
    const story = app.story, had = !!app.rebar[story], table = await tool('beam__table', { Story: story }), rebar = had ? await tool('beam__rebar-overview', { Story: story }) : null;
    if (story === app.story && !app.pack) {
      const code = beamsOf()[app.sel]?.Code; app.tables = { [story]: table }; app.rebar = rebar ? { [story]: rebar } : {}; app.bars = {}; app.forces = {}; app.v3made = null;
      const state = new Map(table.Beams.map((b) => [b.Code, b.Overall])); (app.geo[story]?.Beams || []).forEach((g) => { g.Overall = state.get(g.Code) ?? g.Overall; });
      const i = beamsOf().findIndex((b) => b.Code === code); app.sel = i < 0 ? null : i; render(); if (app.win?.isOpen) openBeam();
    }
  } catch { if (!app.pack) { app.note = 'chưa đọc lại được dcviet'; render(); } } finally { refreshing = false; }
}
// Sign-in: only where a sign-in server stands behind the page. The rest of the page does not know where a package came from.
/** Shows the package last published for a project. Throws with a message for the reader; the screen then stays as it was. It is not kept on this device: who may see it is the server's to say each time. */
async function openProject(id, name, keep = false) {
  const at = keep ? { story: app.story, code: beamsOf()[app.sel]?.Code, win: app.win?.isOpen } : null;
  const blob = await projectPackage(id); if (!await showPackage(blob, name)) throw new Error('Không mở được gói của dự án này. Báo kỹ sư phụ trách đăng lại.');
  if (at?.story && (app.ws.Stories || []).some((s) => s.Name === at.story && s.TableBeams)) { await loadStory(at.story); const i = beamsOf().findIndex((b) => b.Code === at.code); app.sel = i < 0 ? null : i; render(); if (at.win) await openBeam(); }
  app.project = { id, name }; if (!keep) watchProject(id, serverTold, () => leave('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.')); try { sessionStorage.setItem('dcviet-project', JSON.stringify(app.project)); } catch { /* the list is shown again after a reload */ }
}
/** Leaves the project for good: the page starts again, so that nothing of it stays in memory, and says why. */
function leave(why = '') { watchProject(null); try { sessionStorage.removeItem('dcviet-project'); if (why) sessionStorage.setItem('dcviet-why', why); } catch { /* it starts again without a word */ } location.reload(); }
/** The server has another version, or another right, for the project on the screen: shown in place, on the same story and beam. */
async function serverTold({ role, version }) {
  const open = app.project, now = app.pack?.access; if (!open || !now) return;
  if (!role) return leave('Dự án này không còn được chia sẻ cho bạn.'); if (!version) return leave('Bản phát hành đã được thu hồi. Hiện chưa có bản nào để xem.');
  if (role === now.role && version === now.version) return;
  try { await openProject(open.id, open.name, true); say(role !== now.role ? `Quyền của bạn vừa đổi: ${app.pack.access.name}.` : version > now.version ? `Có bản ${version}: trang vừa cập nhật.` : `Bản ${now.version} đã được thu hồi: trang quay về bản ${version}.`); } catch (e) { say(e.message); }
}
const gate = createGate($('gate'), {
  project: openProject, file: () => $('packFile').click(), theme: retone,
  left: () => leave(),
});
$('who').addEventListener('click', () => (account.state === 'in' ? gate.projects(!!app.pack) : gate.signIn('', !!app.pack)));
/** The round button of the person signed in (the first letter of the given name), or the way back to the sign-in screen. */
function drawWho() {
  const el = $('who'), name = account.user?.name || account.user?.email || ''; el.hidden = account.state === 'none'; el.classList.toggle('text', account.state === 'out');
  el.textContent = account.state === 'out' ? 'Đăng nhập' : name.trim().split(/\s+/).pop().slice(0, 1).toUpperCase(); el.title = name ? name + ' · dự án, đăng xuất' : ''; if (name) el.setAttribute('aria-label', el.title); else el.removeAttribute('aria-label');
}
async function start() {
  if (isKept() || await askAccount() === 'none') { if (location.hash === '#dang-nhap') gate.signIn(); return load(); }
  app.alone = false; let why = ''; try { why = sessionStorage.getItem('dcviet-why') || ''; sessionStorage.removeItem('dcviet-why'); } catch { /* no word */ }
  const code = /^#moi=([\w-]+)$/.exec(location.hash)?.[1]; if (code) { history.replaceState(null, '', location.pathname); return gate.invite(code); } // the code does not stay in the address bar
  if (account.state === 'out') return gate.signIn(why);
  let last = null; try { last = JSON.parse(sessionStorage.getItem('dcviet-project')); } catch { /* none */ }
  if (last?.id) try { return await openProject(last.id, last.name); } catch { /* no longer shared, or the server is away: the list says */ }
  await gate.projects(false, why);
}
addEventListener('hashchange', () => { if (location.hash === '#dang-nhap' && account.state === 'none') gate.signIn(); else if (location.hash.startsWith('#moi=') && account.state !== 'none') location.reload(); });
// A view package: chosen from the button, or dropped anywhere on the page.
$('openPack').addEventListener('click', () => openShelf());
// The sheet of the packages kept here: open one, delete one, choose a file, install the page. With nothing to show in it, the button goes straight to the file.
async function openShelf(always = false) {
  const kept = app.alone === false ? [] : await shelf.all().catch(() => []), apple = isApple() && !isInstalled(), offline = await pageIsKept(), el = $('shelf');
  if (!always && !kept.length && !(app.alone && (install.possible || apple))) return $('packFile').click();
  const mb = (n) => (n / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' MB';
  el.innerHTML = `<div tabindex="-1" autofocus><header><b>Gói xem trên máy này</b><button data-act="close" aria-label="Đóng">×</button></header>`
    + (kept.length ? `<ul>${kept.map((k, i) => `<li><button class="open" data-act="open" data-i="${i}"><b>${esc(k.project)}</b><span>xuất ${esc(when(new Date(k.built)))} · ${mb(k.bytes.byteLength)}</span></button><button class="del" data-act="del" data-i="${i}" aria-label="Xóa gói ${esc(k.project)}">Xóa</button></li>`).join('')}</ul>` : '<p class="dim">Chưa có gói nào.</p>')
    + `<button class="main" data-act="file">Chọn tệp ${EXTENSION}</button>`
    + (install.possible ? '<button class="main alt" data-act="install">Cài lên máy như một app</button>' : '')
    + (apple ? '<p class="dim">Cài lên iPhone, iPad: mở trang này bằng Safari, bấm <b>Chia sẻ</b> › <b>Thêm vào MH chính</b>. App giữ gói riêng với Safari: mở app rồi chọn lại tệp một lần.</p>' : '')
    + `<p class="dim">${offline ? 'Trang đã sẵn sàng chạy khi mất mạng.' : 'Trang chưa sẵn sàng chạy khi mất mạng.'} Gói chỉ nằm trên máy này, không gửi đi đâu, không có mật khẩu: ai dùng máy này mở trang là xem được.</p></div>`;
  el.onclick = async (e) => {
    if (e.target === el) return el.close();
    const b = e.target.closest('[data-act]'), k = kept[b?.dataset.i]; if (!b) return;
    if (b.dataset.act === 'close') el.close();
    else if (b.dataset.act === 'file') $('packFile').click();
    else if (b.dataset.act === 'install') { await install.ask(); el.close(); }
    else if (b.dataset.act === 'open') await openChosen(new Blob([k.bytes]), k.name);
    else if (b.textContent !== 'Xóa hẳn?') { b.textContent = 'Xóa hẳn?'; b.classList.add('sure'); } // the second press deletes
    else { await shelf.remove(k.key); if (app.pack && String(app.pack.projectId || app.pack.name) === k.key) { app.pack = null; forget(); app.story = null; await load(); } await openShelf(true); }
  };
  if (!el.open) el.showModal();
}
install.changed = () => { if ($('shelf').open) openShelf(true); };
$('packFile').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) await openChosen(f, f.name); });
addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); document.body.classList.add('dropping'); } });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', async (e) => { document.body.classList.remove('dropping'); const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault(); await openChosen(f, f.name); });

addEventListener('focus', refreshShown); document.addEventListener('visibilitychange', refreshShown);

addEventListener('pointermove', (e) => { document.documentElement.style.setProperty('--mx', e.clientX + 'px'); document.documentElement.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });
if (new URLSearchParams(location.search).has('demo')) { app.view = new URLSearchParams(location.search).get('view') === '3d' ? '3d' : 'map'; demoData(); app.demo = true; app.note = 'minh họa'; app.story = app.ws.SelectedStory; render(); } else start();

