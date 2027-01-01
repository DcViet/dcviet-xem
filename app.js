// dcviet web console: READ-ONLY view of a running dcviet (via server.mjs -> MCP HTTP). No engineering formula lives here:
// every number shown is a value dcviet returned (or demo data, clearly labelled).
import { LANG, LOCALE, readPage, said, shownName, speak, vi } from './lang.js';
import { createView3d } from './view3d.js';
import { createPlan } from './plan2d.js';
import { ROLES } from './cage3d.js';
import { demoMembers, demoSlabSteel, demoStrips, demoVertSteel } from './demo-bars.js';
import { slabSteel } from './slab-steel.js';
import { fromDcviet, verticalSteel } from './vert-steel.js';
import { partForces } from './part-forces.js';
import { OBJECTS, layersOf } from './layers.js';
import { FORCES, PART_FORCES, TINT, diagramOf, readAt, fmt } from './forces.js';
import { createBeamWindow } from './beamwin.js';
import { curvesOf, runLine } from './curves.js';
import { NOT_CHOSEN, sizeOfBeam, stepsOf, stepText } from './steps.js';
import { nameOfPart, pictureOf, groupChips, isCompared, noteOfPart, tipOfPart, partCard, summaryCard, noteOfBeam, tipOfBeam, beamAgainstRevit } from './parts.js';
import { isLight, switchTheme, tinted, tone } from './theme.js';
import { LEAD, account, askAccount, projectPackages, projects, seeAs, signOut, watchProject } from './account.js';
import { ABOUT, HOME, PROJECTS, SAMPLE, SIGN_IN, VIEW, navMenu, personMenu, projectAt, readAddress, roleChooser, setBehind } from './nav.js';
import { createGate } from './gate.js';
import { createIntro } from './intro.js';
import { SITE_PAGES, createSite } from './site.js';
import { openPackage, EXTENSION } from './package.js';
import { join } from './floors.js';
import { createReports } from './reports.js';
import { isKept, isInstalled, isApple, keepPage, pageIsKept, install, shelf } from './offline.js';
const $ = (id) => document.getElementById(id);
readPage();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const OVERALL = ['notcalculated', 'incomplete', 'passed', 'failed', 'stale'];
const overallOf = (v) => (typeof v === 'number' ? OVERALL[v] : String(v || '').toLowerCase()) || 'notcalculated';
const STATE = ['missing', 'passed', 'failed', 'skipped'];
const stateOf = (v) => (typeof v === 'number' ? STATE[v] : String(v || '').toLowerCase());
const OVERALL_VN = { passed: vi('Đạt'), failed: vi('Không đạt'), stale: vi('Cần tính lại'), incomplete: vi('Thiếu dữ liệu'), notcalculated: vi('Chưa tính') };
const GROUPS = [['TopMomentTorsion', vi('Trên M–T')], ['TopCrack', vi('Trên nứt')], ['BottomMomentTorsion', vi('Dưới M–T')], ['BottomCrack', vi('Dưới nứt')], ['ShearTorsion', vi('Cắt–xoắn')]];

const TOUCH = matchMedia('(pointer: coarse)').matches; // a phone or a tablet: other words for the gestures
const app = { ws: null, tables: {}, geo: {}, slabs: {}, rebar: {}, steelGroup: null, object: 'beam', layer: { beam: 'info', vert: 'size', slab: 'size' }, partGroup: null, part: null, forces: {}, forceOwn: false, partForces: {}, stripLayer: 'A', strip: null, slabSteel: {}, vertSteel: null, vertParts: {}, slabFace: 'Top', slabDir: 'X', vert: {}, bars: {}, show: { concrete: 'soft', Top: true, Bottom: true, Side: true, ClosedTie: true, CrossTie: true }, barsWhole: false, plan: null, story: null, sel: null, demo: false, note: '', view: 'map', v3: null, floorOnly: false, floorsOff: new Set(),
  // What is in front, told from the element and the layer picked (layers.js): the force drawn on the beams, the steel written on them, the columns and walls or the slabs.
  get partForce() { const o = shownObject(), k = o === 'beam' ? '' : shownLayer(); return k && PART_FORCES[o][k] ? k : ''; },
  get force() { const k = shownObject() === 'beam' ? shownLayer() : ''; return FORCES[k] ? k : ''; }, get planSteel() { return shownObject() === 'beam' && shownLayer() === 'steel'; },
  alone: null }; // alone: no dcviet behind this page (a plain web host, the app on a phone); null until known

/** Whether this reader is given a part of the project (matBang, thep, ketQua, noiLuc, noiBo: dcviet.Web/quyen.json). The server has already left the rest out; the page only must not show an empty place as a result. */
const can = (part) => !app.pack?.access || app.pack.access.parts.includes(part);
/** Whether this reader is given a kind of element (dam, cot-vach, san), which who runs the project can switch off for a role (WSI-R44). */
const sees = (kind) => !app.pack?.access?.kinds || app.pack.access.kinds.includes(kind);
const KIND_VN = { dam: vi('dầm'), 'cot-vach': vi('cột vách'), san: vi('sàn') }, seenKinds = () => Object.keys(KIND_VN).filter(sees).map((k) => KIND_VN[k]), unseen = () => Object.keys(KIND_VN).filter((k) => !sees(k)).map((k) => KIND_VN[k]);
/** What this reader can pick, in words: "dầm, cột, vách hoặc sàn". */
const pickable = (kinds = seenKinds()) => kinds.join(', ').replace(vi('cột vách'), vi('cột, vách')).replace(/, (?=[^,]*$)/, vi(' hoặc '));
/** Whether a story has something to open: beams, or, for a reader without the beams, whatever it holds. */
const isFilled = (s) => s.TableBeams > 0 || !sees('dam');
/** One answer of dcviet: from the open view package, else from the running program through the relay. */
async function tool(name, args) {
  if (app.pack) return app.pack.answer(name, args);
  if (isKept()) throw Object.assign(new Error(vi('Trang này không nối với DCFrame.')), { status: 404 });
  const r = await fetch('/api/tool', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, arguments: args || {} }) });
  const j = await r.json().catch(() => ({ error: vi('Trang này không nối với DCFrame.') })); // a plain web host has no relay
  if (!r.ok) throw Object.assign(new Error(j.error || r.status), { status: r.status });
  return j;
}

/** The beams of the sample building: a view package dcviet itself wrote for a made-up building (dcvietTests/SiteSampleTests.cs), so its checks, bars and lengths are real answers of dcviet. */
let sampleRead = null;
const sampleInEnglish = (text) => text.replaceAll('Dự án mẫu (dữ liệu minh họa)', 'Sample project (illustrative data)').replace(/Tầng(?= ?\d)/g, 'Level').replaceAll('Mái', 'Roof');
const readSample = () => (sampleRead ??= fetch('nha-mau.bin').then(async (r) => { if (!r.ok) throw new Error(vi('không tải được tệp dự án mẫu')); return openPackage(await r.blob(), vi('dự án mẫu'), null, LANG === 'en' ? sampleInEnglish : undefined); }).catch((e) => { sampleRead = null; throw e; }));
/** The Revit side of a beam of the sample building is made up, as that of its columns and slabs is. */
const besideRevit = (b, i) => { const Compare = i % 12 === 7 ? 'NotLinked' : i % 9 === 4 ? 'Differs' : 'Agrees', RevitHeight = b.Height + (Compare === 'Differs' ? 100 : 0); return { ...b, Compare, ...(Compare !== 'NotLinked' && { RevitWidth: b.Width, RevitHeight, RevitSection: vi`Dầm BTCT: ${b.Width}x${RevitHeight}` }) }; };
/** pack: the package above. The columns, walls and slabs round its beams are made up here (their forces and steel too, until dcviet answers them). */
function demoData(pack) {
  app.sample = pack; app.ws = pack.answer('workspace__state'); app.ws.Stories.reverse(); // from the ground up
  const stories = app.ws.Stories.map((s) => s.Name), gx = [0, 6000, 12000, 18000], gy = [0, 5000, 10000, 15000];
  const axes = ['1', '2', '3', '4'], rows = ['A', 'B', 'C', 'D'], at = (i, j) => rows[j] + '/' + axes[i];
  app.vert = Object.fromEntries(stories.map((s) => [s, []]));
  stories.forEach((s, k) => {
    const z = (k + 1) * 3300; app.tables[s] = pack.answer('beam__table', { Story: s }); app.geo[s] = pack.answer('beam__geometry', { Story: s }); app.geo[s] = { ...app.geo[s], Beams: app.geo[s].Beams.map((b, i) => besideRevit(b, i)) }; app.rebar[s] = pack.answer('beam__rebar-overview', { Story: s });
    app.slabs[s] = [];
    gx.forEach((x, i) => gy.forEach((y, j) => {
      const size = i % 3 && j % 3 ? 600 : 400, both = { Story: s, Material: 'B35', Grid: at(i, j), BottomZ: z - 3300, TopZ: z, Compare: (i + j) % 5 ? 'Khớp' : 'Lệch tiết diện' };
      app.vert[s].push({ ...both, Label: 'C' + (i * 4 + j + 1), Kind: 'Column', Shape: 'Rectangular', Section: size + '×' + size, SectionName: `B35-C${size}x${size}`, CenterX: x, CenterY: y, Rotation: 0, Depth: size, Width: size, RevitName: 'C' + (i * 4 + j + 1), RevitSection: both.Compare === 'Khớp' ? size + '×' + size : '500×500' });
    }));
    [[6000, 5000, 6000, 10000, 300, 'P1'], [12000, 5000, 12000, 10000, 300, 'P2'], [7000, 5000, 11000, 5000, 250, 'P3']].forEach(([x1, y1, x2, y2, t, pier], i) => app.vert[s].push({ Label: 'W' + (i + 1), PierLabel: pier, Kind: 'Wall', Shape: 'Wall', Story: s, Section: 't=' + t, SectionName: 'B35-W' + t, Material: 'B35', Grid: 'B~C/' + (i + 2), StartX: x1, StartY: y1, EndX: x2, EndY: y2, Thickness: t, BottomZ: z - 3300, TopZ: z, Compare: 'Khớp', RevitName: pier, RevitSection: 't=' + t }));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) app.slabs[s].push({ Name: 'S' + i + j, Story: s, Corners: [[gx[i], gy[j]], [gx[i + 1], gy[j]], [gx[i + 1], gy[j + 1]], [gx[i], gy[j + 1]]].map((p) => p.join(';')).join('|'), Openings: [], ...[[150, 'S150'], [200, 'S200'], [120, 'S120-WC']].map(([t, n], k) => ({ ThicknessMm: t, PropertyName: n, k }))[(i + j) % 3], ElevationMm: z, AreaM2: ((gx[i + 1] - gx[i]) * (gy[j + 1] - gy[j])) / 1e6, RevitName: vi('Sàn ') + (i + j === 3 ? 220 : [150, 200, 120][(i + j) % 3]), RevitThicknessMm: i + j === 3 ? 220 : [150, 200, 120][(i + j) % 3], Compare: i + j === 3 ? 'ThicknessDiffers' : 'Match' });
  });
}

/** Forgets everything read: the next picture asks again. */
function forget() { app.tables = {}; app.geo = {}; app.rebar = {}; app.vert = {}; app.bars = {}; app.forces = {}; app.partForces = {}; app.slabSteel = {}; app.vertSteel = null; app.vertParts = {}; app.strip = null; app.stripLayer = 'A'; app.slabs = {}; app.simulated = null; app.part = null; app.partGroup = null; app.v3made = null; app.floorOnly = false; app.floorsOff.clear(); app.win?.close(); }
const when = (d) => d.toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
/** Shows a view package in place of the running dcviet. A file that cannot be read leaves the screen as it is and says why. */
const showPackage = (blob, name, url = '') => showPack(async () => Object.assign(await openPackage(blob, name), { url }));
/** read(): the package, or several joined into one (floors.js). */
async function showPack(read) {
  try { app.pack = await read(); }
  catch (e) { say(e.message); return false; }
  $('say').hidden = true; if (!(can('thep') && sees('dam')) && app.view === 'steel') app.view = 'map';
  forget(); app.story = null; app.sel = null; await load(); return true;
}
/** A package the reader chose: shown, and kept on this device for the next visit where the page has no dcviet to read. */
async function openChosen(blob, name) {
  $('shelf').close(); if (!await showPackage(blob, name)) return; if (intro.isOpen) intro.close(); site.close();
  app.project = null; watchProject(null); reports.reset(); if (gate.isOpen) gate.close(); at(VIEW);
  if (app.alone === false) return;
  try { await shelf.put(blob, app.pack, $('projName').textContent); say(vi('Đã giữ gói trên máy này: lần sau mở trang là thấy, kể cả khi mất mạng.')); }
  catch { say(vi('Trình duyệt không cho giữ gói trên máy này: lần sau phải mở lại tệp.')); }
}
let saying = 0;
function say(text) { const el = $('say'); el.textContent = text; el.hidden = false; clearTimeout(saying); saying = setTimeout(() => { el.hidden = true; }, 6000); }

async function load() {
  const from = app.pack;
  try {
    const ws = await tool('workspace__state');
    if (app.pack !== from) return; // a package was opened while dcviet was still answering
    app.ws = ws; if (!app.pack) app.alone = false;
    app.demo = false; app.note = app.pack ? ((app.pack.access?.name || vi('gói xem')) + ' · ' + when(app.pack.builtAt)) : vi('đang đọc DCFrame');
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
    const made = e.status === 503 && await readSample().catch(() => null); if (app.pack !== from) return;
    if (made) { demoData(made); app.demo = true; app.note = vi('minh họa · ') + String(e.message).slice(0, 60); }
    else { app.ws = { ProjectName: vi('Đang chờ DCFrame…'), Stories: [] }; app.demo = false; app.note = vi('chưa đọc được DCFrame, đang thử lại'); app.story = null; render(); setTimeout(() => { if (!app.pack && !app.demo) load(); }, 4000); return; }
  }
  const filled = (app.ws.Stories || []).filter(isFilled).map((s) => s.Name);
  if (!app.story || !filled.includes(app.story)) app.story = filled.includes(app.ws.SelectedStory) ? app.ws.SelectedStory : filled[0] || app.ws.SelectedStory;
  await loadStory(app.story);
  render();
}

/** Without the right to the results a beam has no check state at all: not "chưa tính", which would be a statement about the design. */
function unjudged(answer) { if (!can('ketQua')) (answer.Beams || []).forEach((b) => { b.Overall = 'plain'; }); return answer; }
async function loadStory(s) {
  app.story = s; app.sel = null; app.part = null; app.strip = null;
  if (!app.demo && s && !app.tables[s]) { try { app.tables[s] = unjudged(await tool('beam__table', { Story: s })); } catch (e) { app.tables[s] = { Story: s, Beams: [], Warnings: [String(e.message)] }; } }
}

const kv = (k, v) => `<div class="kv"><span>${esc(k)}</span><span>${esc(v ?? '—')}</span></div>`;
const status = (cls, title, body) => `<h3><i class="dot ${cls}"></i>${esc(title)}</h3>${body}`;
const beamsOf = () => (app.tables[app.story]?.Beams || []);
// The name an engineer knows the beam by: its Revit name, else its ETABS label, else the dcviet code without the story in front.
const nameOf = (code, story = app.story) => { const b = (app.tables[story]?.Beams || []).find((x) => x.Code === code); return b?.RevitName || b?.EtabsLabel || String(code || '').replace(story + '-', ''); };
// Several ETABS pieces can carry one Revit name: the ETABS label tells them apart in the table.
const twin = (code) => { const t = beamsOf(), b = t.find((x) => x.Code === code); return b?.RevitName && t.some((x) => x !== b && x.RevitName === b.RevitName) ? b.EtabsLabel : ''; };
const axisName = (ax) => nameOf(ax.Beams[0]) + (ax.Beams.length > 1 ? vi` … ${nameOf(ax.Beams[ax.Beams.length - 1])} (${ax.Beams.length} nhịp)` : '');
// Only stirrups entered: the two beams have no bars to compare, so "same as the neighbour" would mislead. The class of dcviet is kept for every beam that has bars.
const noBars = (b) => b.HasRebar && (b.Positions || []).every((p) => !(p.Top || []).length && !(p.Bottom || []).length);
const jointKey = (b) => (noBars(b) ? 'NoBars' : b.JointClass);
const axisKey = (ax, beams) => (ax.Beams.every((c) => { const b = beams.find((x) => x.Code === c); return b && noBars(b); }) ? 'NoBars' : ax.Class);

function counts(beams) { const c = { passed: 0, failed: 0, stale: 0, incomplete: 0, notcalculated: 0 }; beams.forEach((b) => { c[overallOf(b.Overall)] = (c[overallOf(b.Overall)] || 0) + 1; }); return c; }

function render() {
  const w = app.ws || {}, all = Object.values(app.tables).flatMap((t) => t.Beams || []);
  $('projName').textContent = w.ProjectName || (w.File || '').replace(/\.[^.]+$/, '') || (app.pack?.access && app.pack.name) || vi('Dự án chưa đặt tên');
  $('projMeta').textContent = [w.ProjectNumber, (w.Stories || []).length + vi(' tầng')].filter(Boolean).join(' · ');
  const access = app.pack?.access, part = access?.version && app.pack.partOf?.(app.story), own = { ...w, ...app.pack?.stateOf?.(app.story) }; // own: as the package of this storey has it (WFL-R08)
  $('modeNote').textContent = part ? vi`${access.name} · bản ${part.n}` : app.note; $('modeNote').className = 'live' + (app.demo ? ' demo' : app.pack ? ' pack' : ''); $('modeNote').title = app.pack ? vi`${app.pack.name} · DCFrame ${app.pack.app}: dữ liệu tại lúc xuất, không đổi theo DCFrame` : '';
  drawWho();
  $('openPack').hidden = account.state === 'in' || !(app.pack || app.demo || !(w.Stories || []).length);
  entitle();

  $('cardEtabs').hidden = $('cardRevit').hidden = !can('noiBo'); $('cardChecks').hidden = $('cardLegend').hidden = !can('ketQua');
  $('cardAccess').hidden = !access; if (access) $('cardAccess').innerHTML = vi`<h3>Quyền xem</h3><p><b>${esc(access.name)}</b></p>` + (part ? vi`<p class="dim">${app.pack.parts.length > 1 ? esc(app.story) + vi(' · bản') : vi('Bản')} ${part.n} · xuất ${esc(when(part.built))} · ${part.issued ? vi('phát hành ') + esc(when(part.issued)) : vi('chưa phát hành cho thi công')}</p>` : '') + (unseen().length ? vi`<p class="dim">Không gồm ${unseen().join(', ')}.</p>` : '') + caution();
  $('cardEtabs').innerHTML = status(w.EtabsConnected ? 'ok' : 'idle', 'ETABS', (app.pack ? '' : kv(vi('Trạng thái'), w.EtabsConnected ? vi('Đang kết nối') : vi('Chưa kết nối'))) + kv(vi('Dầm đã nhập'), own.ImportedBeams) + (own.Model ? `<p class="dim path" title="${esc(own.Model)}">${esc(own.Model)}</p>` : ''));
  $('cardRevit').innerHTML = status(w.RevitSession ? 'ok' : 'idle', 'Revit', (app.pack ? '' : kv(vi('Trạng thái'), w.RevitSession || vi('Chưa kết nối'))) + kv(vi('Dầm đã đọc'), own.RevitBeamsRead));
  $('cardMat').hidden = !sees('dam');
  $('cardMat').innerHTML = status('info', vi('Thiết kế'), kv(vi('Bê tông'), own.Concrete) + kv(vi('Thép dọc'), own.LongitudinalSteel) + kv(vi('Đai'), [own.StirrupSteel1, own.StirrupSteel2].filter(Boolean).join(' / ')) + kv(vi('Lớp bảo vệ'), own.Cover != null ? own.Cover + ' mm' : null) + (can('noiLuc') ? kv(vi('Tổ hợp ULS'), own.UlsCombo) + kv('F1 / F2', [own.F1Combo, own.F2Combo].filter(Boolean).join(' / ')) : ''));

  const eyes = app.view === '3d' ? floors3d() : [];
  $('stories').innerHTML = (w.Stories || []).map((s) => { const tab = `<button data-s="${esc(s.Name)}" class="${s.Name === app.story ? 'on' : ''}${isFilled(s) ? '' : ' none'}">${esc(s.Name)}${sees('dam') ? `<i>${s.TableBeams}</i>` : ''}</button>`; return eyes.length > 1 && eyes.includes(s.Name) ? floorTab(s.Name, tab) : tab; }).join('') + vi`<span class="grow"></span><button class="v ${app.view === 'map' ? 'on' : ''}" data-v="map">Mặt bằng</button><button class="v ${app.view === '3d' ? 'on' : ''}" data-v="3d">3D</button>${can('thep') && sees('dam') ? vi`<button class="v ${app.view === 'steel' ? 'on' : ''}" data-v="steel">Thép</button>` : ''}`;

  const beams = beamsOf();
  $('steel').hidden = app.view !== 'steel';
  const realPlan = app.view === 'map' && hasPlan(app.story);
  $('plan').hidden = !(app.view === 'map' && !realPlan); $('planreal').hidden = !realPlan; $('view3d').hidden = app.view !== '3d';
  $('empty').textContent = sees('dam') ? vi('Chưa có bảng thiết kế cho tầng này.') : vi('Tầng này không có phần nào bạn được xem.'); $('empty').hidden = beams.length > 0 || realPlan || app.view !== 'map';
  if (partMode() || beamPicture()) $('cardChecks').hidden = $('cardLegend').hidden = true; // both are of the beams
  const lens = beams.map((b) => b.Length || 0), maxL = Math.max(1, ...lens);
  $('plan').innerHTML = beams.map((b, i) => {
    const o = overallOf(b.Overall), width = 70 + Math.round(((b.Length || 0) / maxL) * 110);
    const pips = GROUPS.map(([k]) => { const s = stateOf(b.Groups?.[k]); return `<u class="${s === 'passed' ? 'p' : s === 'failed' ? 'f' : ''}"></u>`; }).join('');
    return `<div class="beam ${o} ${app.sel === i ? 'sel' : ''}" data-i="${i}" style="width:${width}px" title="${esc(OVERALL_VN[o] || '')}"><span class="id">${esc(nameOf(b.Code))}${b.IsLocked ? ' 🔒' : ''}</span><span class="sub"><span>${esc(sizeOf(b))}</span><span class="pips">${can('ketQua') ? pips : ''}</span></span></div>`;
  }).join('');

  const c = counts(beams), n = beams.length || 1;
  const seg = (k, col) => `<i style="width:${(c[k] / n) * 100}%;background:var(${col});box-shadow:0 0 8px var(${col})"></i>`;
  // Ring: the share of the story's beams in each check state (a count of rows dcviet returned, not an engineering value).
  const CIRC = 2 * Math.PI * 50; let acc = 0;
  const arc = (k, col) => { const f = c[k] / n, len = Math.max(0, f * CIRC - (c[k] && f < 1 ? 3 : 0)), d = `<circle class="seg" cx="60" cy="60" r="50" style="color:var(${col})" stroke-dasharray="${len.toFixed(1)} ${CIRC.toFixed(1)}" stroke-dashoffset="${(-acc).toFixed(1)}"/>`; acc += f * CIRC; return c[k] ? d : ''; };
  const pct = Math.round((c.passed / n) * 100), judged = c.passed + c.failed + c.stale > 0;
  const mid = judged ? vi`<b data-n="${pct}" data-k="ring">${pct}</b><small>% đạt</small>` : `<b>–</b><small>${beams.length ? vi('chưa có kết quả') : vi('chưa có dầm')}</small>`;
  $('cardChecks').innerHTML = `<h3>${esc(app.story || vi('Tầng'))}</h3><div class="ringwrap"><svg class="ring" viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="50"/>${arc('passed', '--ok')}${arc('failed', '--bad')}${arc('stale', '--warn')}${arc('incomplete', '--warn')}</svg><div class="ringtxt">${mid}</div></div><div class="bar-chart">${seg('passed', '--ok')}${seg('failed', '--bad')}${seg('stale', '--warn')}${seg('incomplete', '--warn')}</div>` + kv(vi('Đạt'), c.passed) + kv(vi('Không đạt'), c.failed) + kv(vi('Cần tính lại'), c.stale) + kv(vi('Thiếu dữ liệu'), c.incomplete) + kv(vi('Chưa tính'), c.notcalculated);
  $('cardLegend').innerHTML = [['ok', vi('Đạt')], ['bad', vi('Không đạt')], ['warn', vi('Cần tính lại hoặc thiếu dữ liệu')], ['idle', vi('Chưa tính')]].map(([k, t]) => `<div><i class="dot ${k}"></i>${t}</div>`).join('');
  renderBeam();
  if (app.view === '3d') refresh3d(); else app.v3?.stop();
  if (app.view === 'map') refreshPlan();
  if (app.view === 'steel') refreshSteel();

  const tot = all.length, sums = counts(all);
  const st = (cls, k, v, t) => `<div class="stat ${cls}"><b data-n="${v}" data-k="${k}">${v}</b><span>${t}</span></div>`;
  $('stats').innerHTML = (sees('dam') ? st('', 'tot', tot, vi('dầm đã tải')) : '') + (can('ketQua') && sees('dam') ? st('ok', 'pass', sums.passed, vi('đạt')) + st('bad', 'fail', sums.failed, vi('không đạt')) + [['stale', vi('cần tính lại')], ['incomplete', vi('thiếu dữ liệu')], ['notcalculated', vi('chưa tính')]].map(([k, t]) => (sums[k] ? st('rest', k, sums[k], t) : '')).join('') : '') + st('', 'stories', (w.Stories || []).length, vi('tầng'));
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
  if (!b.HasRebar) return vi('<div class="sect">Thép</div>') + kv(vi('Thép'), vi('chưa nhập'));
  const col = (p) => '<div class="pos"><h4>' + esc(said(p.Name)) + '</h4>' + (p.Top || []).map((t) => `<div class="top ${p.TopDiffers ? 'd' : ''}">${esc(t)}</div>`).join('') + (p.Bottom || []).map((t) => `<div class="bot ${p.BottomDiffers ? 'd' : ''}">${esc(t)}</div>`).join('') + `<div class="st">${esc(p.Stirrup || vi('đai: –'))}</div></div>`;
  return vi('<div class="sect">Thép · so với dầm kề</div>') + kv(vi('Kết quả so'), JOINT[jointKey(b)]?.vn) + '<div class="posgrid">' + (b.Positions || []).map(col).join('') + '</div>';
}
/** The bars of the picked beam as dcviet details them: one row per mark; the row lights its bars in the 3D view. */
function barList(code) {
  const line = app.view === '3d' && app.bars[app.story]?.[code]; if (!line || !line.Sets?.length) return '';
  return vi('<div class="sect">Thanh thép</div><div class="barlist">') + barRows(line) + '</div>';
}
function barRows(line) {
  const rows = new Map();
  for (const s of line.Sets) { const k = s.Mark + s.Role, r = rows.get(k); if (r) { r.n += s.Shifts.length; if (s.Spacing) r.a.add(s.Spacing); } else rows.set(k, { s, n: s.Shifts.length, a: new Set(s.Spacing ? [s.Spacing] : []) }); }
  const tie = (r) => r === 'ClosedTie' || r === 'CrossTie';
  return [...rows.values()].map(({ s, n, a }) => `<div data-mark="${s.Mark}" style="--c:#${(ROLES[s.Role] || ROLES.ClosedTie).color.toString(16).padStart(6, '0')}"><i></i><b>SH${esc(s.Mark)}</b><span>${tie(s.Role) ? vi`${n} đai Ø${esc(s.Diameter)}${a.size ? '-a' + [...a].map(Math.round).join('/') : ''}` : `${n}Ø${esc(s.Diameter)}`}</span><em>${s.CutLength ? Math.round(s.CutLength) : ''}</em></div>`).join('');
}
/** b × h of a beam of the table or of the steel, with every depth of a stepped one, which only its geometry tells. */
const sizeOf = (b, by) => sizeOfBeam(app.geo[app.story]?.Beams?.find((g) => g.Code === b.Code && g.Pieces?.length) || b, by);
/** The steps of the picked beam, a row for each. */
const stepRows = (line) => (stepsOf(line).length ? vi('<div class="sect">Giật cấp</div>') + stepsOf(line).map((s) => `<p class="step">${esc(stepText(s))}</p>`).join('') : '') + (line?.Placement === 'NotChosen' ? `<p class="dim">${NOT_CHOSEN}</p>` : '');
/** What this role must know before reading bars off the screen: said where the bars are read, not only in a card a phone puts last. */
const caution = () => (app.pack?.access?.note ? `<p class="caution">${esc(app.pack.access.note)}</p>` : '');
function renderBeam() {
  const b = beamsOf()[app.sel];
  if (!b) { $('cardBeam').innerHTML = withReports(partText()) || vi`<h3>Cấu kiện</h3><p class="dim">${hasPlan(app.story) ? vi`Chọn một ${pickable()} để xem chi tiết.` : vi('Chọn một dầm trên mặt bằng để xem chi tiết.')}</p>`; return; }
  const o = overallOf(b.Overall), line = app.geo[app.story]?.Beams?.find((g) => g.Code === b.Code), tone = o === 'passed' ? 'ok' : o === 'failed' ? 'bad' : o === 'notcalculated' ? '' : 'warn';
  const groups = '<div class="leds">' + GROUPS.map(([k, t]) => { const s = stateOf(b.Groups?.[k]); return `<div class="led ${s === 'passed' ? 'p' : s === 'failed' ? 'f' : ''}"><i></i><span>${t}</span><em>${s === 'passed' ? vi('Đạt') : s === 'failed' ? vi('Không') : s === 'skipped' ? vi('Bỏ qua') : '–'}</em></div>`; }).join('') + '</div>';
  $('cardBeam').innerHTML = vi`<h3>Dầm đang chọn</h3><div class="bhead"><div class="bcode">${esc(nameOf(b.Code))}</div>${can('ketQua') ? `<span class="badge ${tone}">${esc(OVERALL_VN[o])}</span>` : ''}</div>`
    + `<div class="bsub">${esc(sizeOf(b, ' × '))} mm${b.Length != null ? ' · ' + Math.round(b.Length) + ' mm' : ''}${b.IsLocked ? vi(' · khóa') : ''}</div>`
    + caution()
    + (can('thep') ? vi('<button class="look" data-look>Xem kỹ dầm này</button>') : '') + reports.card() + stepRows(line)
    + kv(vi('Mã DCFrame'), b.Code) + (can('noiBo') ? kv('ETABS', b.EtabsLabel || b.EtabsName) + (line?.Compare ? beamAgainstRevit(line, b.RevitName) : b.RevitName ? '' : kv('Revit', vi('chưa ghép'))) : '') + forceText(b.Code) + barList(b.Code) + steelText(b.Code) + (can('ketQua') ? vi('<div class="sect">Kiểm tra</div>') + groups + (b.WarningCount ? kv(vi('Cảnh báo'), b.WarningCount) : '') : '');
}

$('cardBeam').addEventListener('clear', () => { app.sel = null; app.part = null; app.strip = null; render(); }); // the app closed its card
document.addEventListener('click', async (e) => {
  if (e.target.closest('#reports')) return;
  if (e.target.closest('[data-rep-new]')) return reports.openNew(); const rep = e.target.closest('[data-rep]'); if (rep) return reports.openOne(rep.dataset.rep);
  if (e.target.closest('.planbar')) $('tip').hidden = true; // what it says belongs to the diagram that is about to change
  const role = e.target.closest('[data-role]'); if (role) { app.show[role.dataset.role] = !app.show[role.dataset.role]; return showChanged(); }
  const conc = e.target.closest('[data-conc]'); if (conc) { app.show.concrete = conc.dataset.conc; return showChanged(); }
  const cv = e.target.closest('[data-curve]'); if (cv) { app.curved = cv.dataset.curve === '1'; render(); app.win?.setBent(app.curved); const b = beamsOf()[app.sel], line = b && app.bars[app.story]?.[b.Code]; if (app.win?.isOpen && line) app.win.bar(switches(line, true)); return; }
  if (e.target.closest('[data-look]')) return openBeam();
  if (e.target.closest('#beamwin')) return;
  const fl = e.target.closest('[data-floor]'); if (fl) { toggleFloor(fl.dataset.floor); return render(); }
  const fs = e.target.closest('[data-floors]'); if (fs) { setFloorOnly(fs.dataset.floors === 'one'); return render(); }
  const whole = e.target.closest('[data-whole]'); if (whole) { app.barsWhole = whole.dataset.whole === '1'; return refreshBars(); }
  const ob = e.target.closest('[data-obj]'); if (ob) { setLayer(ob.dataset.obj); return render(); }
  const ly = e.target.closest('[data-layer]'); if (ly) { setLayer(shownObject(), ly.dataset.layer); return render(); }
  const pg = e.target.closest('[data-pg]'); if (pg) { app.partGroup = app.partGroup === pg.dataset.pg ? null : pg.dataset.pg; app.part = null; app.sel = null; return render(); }
  const sf = e.target.closest('[data-slabface], [data-slabdir]'); if (sf) { if (sf.dataset.slabface) app.slabFace = sf.dataset.slabface; else app.slabDir = sf.dataset.slabdir; app.strip = null; return render(); }
  const sl = e.target.closest('[data-striplayer]'); if (sl) { app.stripLayer = sl.dataset.striplayer; app.strip = null; return render(); }
  const st = e.target.closest('[data-strip]'); if (st && st.closest('.ptab')) return selectStrip(Number(st.dataset.strip));
  const tier = e.target.closest('[data-tier]'); if (tier) { const vs = shownVertSteel(), i = vs && app.part ? vs.same(app.story, app.part.i, tier.dataset.tier) : -1; await loadStory(tier.dataset.tier); if (i >= 0) app.part = { mode: 'vert', i }; return render(); }
  const mb = e.target.closest('[data-member]'); if (mb) return selectPart({ mode: 'vert', i: Number(mb.dataset.member) });
  const own = e.target.closest('[data-own]'); if (own) { app.forceOwn = own.dataset.own === '1'; return render(); }
  const chip = e.target.closest('[data-g]'); if (chip) { app.steelGroup = app.steelGroup === chip.dataset.g ? null : chip.dataset.g; return render(); }
  const row = e.target.closest('tr[data-b]'); if (row) { app.sel = beamsOf().findIndex((b) => b.Code === row.dataset.b); if (app.sel < 0) app.sel = null; return render(); }
  const vb = e.target.closest('[data-v]'); if (vb) { app.view = vb.dataset.v; return render(); }
  const t = e.target.closest('[data-s]'); if (t) { await loadStory(t.dataset.s); return render(); }
  const b = e.target.closest('.beam'); if (b) { app.sel = Number(b.dataset.i); render(); }
});

// ---- Thép: as the plan "Tô theo Bố trí thép" of dcviet shows it (spec plan-display-options.md PDO-R31, R32). The comparison with the continuous neighbour is dcviet's own (beam__rebar-overview). ----
const JOINT = tinted({
  BothDiffer: { vn: vi('Khác dầm kề: thép trên và dưới'), color: '#c58bff' }, TopDiffers: { vn: vi('Khác dầm kề: thép trên'), color: '#ffa03a' },
  BottomDiffers: { vn: vi('Khác dầm kề: thép dưới'), color: '#4da3ff' }, Same: { vn: vi('Giống dầm kề (trên, dưới)'), color: '#3ddc84' },
  NoNeighbour: { vn: vi('Không có dầm kề liên tục'), color: '#3fd0d0' }, NoBars: { vn: vi('Chưa nhập thép dọc'), color: '#8a94a8' }, NotEntered: { vn: vi('Chưa nhập thép'), color: '#6b7789' },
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
  return tops + bots + `<span class="l ${p.StirrupChanges ? 'ds' : ''}">${esc(p.Stirrup || vi('đai: –'))}</span>`;
};
async function refreshSteel() {
  const host = $('steel'), story = app.story, data = await rebarOf(story);
  if (app.view !== 'steel' || story !== app.story) return;
  const beams = data.Beams || [];
  if (!beams.length) { host.innerHTML = '<p class="dim">' + esc(data.Error || vi('Chưa có bảng thiết kế cho tầng này.')) + '</p>'; return; }
  const keep = app.steelGroup, sel = beamsOf()[app.sel]?.Code, byCode = new Map(beams.map((b) => [b.Code, b]));
  const row = (b) => `<tr class="row ${b.Code === sel ? 'sel' : ''}" data-b="${esc(b.Code)}"><td><i class="dot" style="background:${jointOf(b).color}"></i>${esc(nameOf(b.Code))}${twin(b.Code) ? ` <small class="dim">${esc(twin(b.Code))}</small>` : ''}</td><td>${esc(sizeOf(b))}</td>${b.HasRebar ? (b.Positions || []).map((p) => '<td>' + posCell(p) + '</td>').join('') : vi('<td colspan="3" class="none">Chưa nhập thép</td>')}</tr>`;
  let body = '';
  const placed = new Set();
  const singles = [];
  for (const ax of data.Axes || []) {
    if (ax.Beams.length === 1) { const b = byCode.get(ax.Beams[0]); placed.add(ax.Beams[0]); if (b && (keep == null || jointKey(b) === keep)) singles.push(b); continue; }
    const items = ax.Beams.map((c) => byCode.get(c)).filter((b) => b && (keep == null || jointKey(b) === keep));
    ax.Beams.forEach((c) => placed.add(c));
    if (!items.length) continue;
    body += vi`<tr class="axis"><td colspan="5"><i class="dot" style="background:${(JOINT[axisKey(ax, beams)] || JOINT.NotEntered).color}"></i>Trục ${ax.Number}: ${esc(axisName(ax))}${ax.DiameterDiffers ? vi(' · khác đường kính ở gối') : ''}</td></tr>` + items.map(row).join('');
  }
  if (singles.length) body += vi`<tr class="axis"><td colspan="5">Dầm một nhịp (${singles.length})</td></tr>` + singles.map(row).join('');
  const rest = beams.filter((b) => !placed.has(b.Code) && (keep == null || jointKey(b) === keep));
  if (rest.length) body += vi('<tr class="axis"><td colspan="5">Chưa có hình học (không xếp được vào trục)</td></tr>') + rest.map(row).join('');
  host.innerHTML = vi`${caution()}<div class="chips">${steelChips(beams, keep)}</div><table><thead><tr><th>Dầm</th><th>Tiết diện</th><th>Trái (đầu I)</th><th>Giữa</th><th>Phải (đầu J)</th></tr></thead><tbody>${body}</tbody></table>
    <p class="dim" style="margin:8px 0 0">Chữ cam: thép trên khác dầm kề ở đầu liên tục · chữ xanh: thép dưới khác dầm kề · đai đậm: đai khác nhau giữa ba vị trí.</p>`;
}

// ---- Nội lực: the ULS envelopes dcviet read from ETABS (beam__force-diagrams), on the plan and in 3D. ----
async function forcesOf(story) {
  if (app.forces[story]) return app.forces[story];
  let data;
  if (app.demo) data = app.sample.answer('beam__force-diagrams', { Story: story });
  else try { data = await tool('beam__force-diagrams', { Story: story }); }
  catch (e) { data = { Beams: [], Error: /unknown tool|không có công cụ|not found/i.test(e.message) ? vi('bản DCFrame đang mở chưa có lệnh đọc biểu đồ nội lực') : String(e.message) }; }
  const byCode = new Map((data.Beams || []).map((l) => [l.Code, l])), made = {};
  app.forces[story] = { ...data, line: (code) => byCode.get(code), of: (code, kind) => { const kept = made[kind] = made[kind] || {}; return code in kept ? kept[code] : (kept[code] = diagramOf(byCode.get(code), kind)); } };
  if (story === app.story && app.sel != null) renderBeam(); // the card was drawn before its forces came
  return app.forces[story];
}
/** The largest ordinate of some beams (null = the story): what the common scale puts at full height. */
const forcePeak = (data, codes) => Math.max(0, ...(codes || (data.Beams || []).map((l) => l.Code)).map((c) => data.of(c, app.force)?.peak || 0));
const scopeOf = (codes) => (!codes ? vi('tầng') : codes.length > 1 ? vi('trục') : vi('dầm'));
/** The scale switch and the colours; what is drawn, its unit and its scale go under the picture (forceNote), where a narrow screen shows them too. */
function forceBar(data, codes) {
  const all = codes || (data.Beams || []).map((l) => l.Code), n = all.filter((c) => data.of(c, app.force)).length;
  if (data.Error || !n) return `<span class="dim">${esc(data.Error || (app.force === 'T' && data.Beams?.length ? all.map((c) => said(data.line(c)?.TorsionProblem)).find(Boolean) : '') || vi('Chưa có biểu đồ nội lực: cần trích nội lực trong DCFrame.'))}</span>`;
  const drawn = all.map((c) => data.of(c, app.force)).filter(Boolean), states = new Set(drawn.flatMap((d) => d.pieces.map((p) => p.state)));
  return (all.length > 1 ? seg('own', [['0', vi('Chung tỉ lệ')], ['1', vi('Từng dầm')]], app.forceOwn ? '1' : '0') : '')
    + `<span class="flegend">${!can('ketQua') ? '' : [['passed', vi('đạt')], ['failed', vi('không đạt')], ['none', vi('chưa có kết quả')]].filter(([k]) => states.has(k)).map(([k, t]) => `<i style="background:${TINT[k]}"></i>${t}`).join(' ')}</span>`;
}
/** Under the picture: the force, its unit, the combination, the largest value and which side is which; null when nothing is drawn. */
function forceNote(data, codes) {
  if (!app.force || !data || data.Error) return null;
  const f = FORCES[app.force], all = codes || (data.Beams || []).map((l) => l.Code), n = all.filter((c) => data.of(c, app.force)).length, combos = [...new Set((data.Beams || []).map((l) => l.Combo))];
  if (!n) return null;
  const missing = (codes ? 0 : data.WithoutDiagram || 0) + all.length - n;
  return vi`Dầm · ${f.name}, ${f.unit} · bao TTGH I${combos.length === 1 && combos[0] ? ` (${combos[0]})` : ''} · lớn nhất ${scopeOf(codes)} ${fmt(forcePeak(data, codes))} · ${f.over}${missing ? vi` · ${missing} dầm không có ${app.force}` : ''}`;
}
/** The extremes of the picked beam, and what an engineer must know before reading them as design forces. */
function forceText(code) {
  const data = app.force && app.view !== 'steel' && app.forces[app.story], line = data && data.line(code); if (!line) return '';
  const row = (k) => { const d = data.of(code, k); return kv(FORCES[k].name, d ? `${fmt(Math.max(...d.hi))} / ${fmt(Math.min(...d.lo))} ${FORCES[k].unit}` : vi('không có theo trạm')); };
  const note = line.UsesMarkEnvelope ? vi('Thiết kế đang dùng bao của nhóm cùng Mark, có thể lớn hơn biểu đồ riêng của dầm này.') : line.ForcesEdited ? vi('Kỹ sư đã sửa ô nội lực thiết kế; biểu đồ vẫn là số đọc từ ETABS.') : '';
  return vi`<div class="sect">Nội lực · max / min</div>` + ['M', 'V', 'T'].map(row).join('') + (note ? `<p class="dim">${note}</p>` : '');
}
const forceTip = (h) => { const d = app.force && h.along != null && app.forces[h.story || app.story]?.of(h.code, app.force); return d ? readAt(d, app.force, h.along) : ''; };

// ---- Nội lực cột, vách, dải sàn (part-forces.js): dcviet does not read them yet, so only the sample building has them, made up. A real project offers no such layer; what dcviet will answer goes in here. ----
function partForcesOf(story = app.story) {
  if (!app.demo || !can('noiLuc')) return null;
  if (app.partForces[story]) return app.partForces[story];
  const verts = app.vert[story] || [], slabs = app.slabs[story] || [], all = (app.ws.Stories || []).map((s) => s.Name), at = all.indexOf(story), xs = (k) => [...new Set(verts.filter((v) => v.Kind === 'Column').map((v) => v[k]))].sort((p, q) => p - q);
  return (app.partForces[story] = partForces({ verts, slabs, members: demoMembers(verts, all.length - at), strips: demoStrips(xs('CenterX'), xs('CenterY'), at) }));
}
const shownPartForce = () => (app.partForce && app.view !== 'steel' ? partForcesOf() : null);
function selectStrip(i) { app.sel = null; app.part = null; app.strip = app.strip === i ? null : i; render(); }
// ---- Thép gia cường sàn (slab-steel.js): the same condition as the forces above. On the plan one layer and one direction at a time, as on the four sheets; in 3D both can stand together. ----
function shownSlabSteel() {
  if (!app.demo || !can('thep') || app.view === 'steel' || partMode() !== 'slab' || shownLayer('slab') !== 'steel') return null;
  const story = app.story; if (app.slabSteel[story]) return app.slabSteel[story];
  const all = (app.ws.Stories || []).map((s) => s.Name), at = all.indexOf(story), slabs = app.slabs[story] || [], xs = (k) => [...new Set((app.vert[story] || []).filter((v) => v.Kind === 'Column').map((v) => v[k]))].sort((p, q) => p - q), gx = xs('CenterX'), gy = xs('CenterY');
  return (app.slabSteel[story] = slabSteel(demoSlabSteel(demoStrips(gx, gy, at), gx, gy, (i, j) => slabs[i * (gy.length - 1) + j], at === all.length - 1)));
}
const slabFace = () => (app.view === '3d' || app.slabFace !== 'both' ? app.slabFace : 'Top'), slabDir = () => (app.view === '3d' || app.slabDir !== 'both' ? app.slabDir : 'X');
/** The kind of bar and the group asked for, where the picture has them. */
const slabKind = (rs) => (rs.hasKind(slabFace(), slabDir(), app.partGroup) ? app.partGroup : null), slabGroup = (rs) => (rs.has(slabFace(), slabDir(), app.strip) ? app.strip : null);
const slabSteelBar = () => { const both = (t) => (app.view === '3d' ? [['both', t]] : []); return '<span class="then" aria-hidden="true">›</span>' + seg('slabface', [['Top', vi('Trên')], ['Bottom', vi('Dưới')], ...both(vi('Cả hai'))], slabFace()) + seg('slabdir', [['X', 'X'], ['Y', 'Y'], ...both('X + Y')], slabDir()) + groupChips(partPicture()) + vi('<span class="made">Thép giả để xem thử</span>'); };
const slabSteelNote = (rs) => rs.note(slabFace(), slabDir()) + vi(' · THÉP GIẢ');
// ---- Thép cột, vách (vert-steel.js): what dcviet's column / wall detailing has (vertical__steel); made up in the sample building only. All the stories are read together: the card follows one column from floor to floor. ----
/** The parts of a story: read with its columns, so that the layer is offered only where steel was entered. A dcviet or a package from before vertical__steel has none. */
async function vertPartsOf(story) {
  if (app.demo || !can('thep')) return; const at = app.vertParts; if (at[story]) return at[story];
  return (at[story] = tool('vertical__steel', { Story: story }).then((r) => ({ entered: r.SegmentsEntered || 0, apart: r.SegmentsWithoutEtabs || 0, parts: (r.Parts || []).map(fromDcviet) }), () => ({ entered: 0, parts: [] })).then((r) => (at[story] = r)));
}
const steeled = () => app.demo || Object.values(app.vertParts).some((r) => r.entered > 0);
const wantsVertSteel = () => can('thep') && app.view !== 'steel' && partMode() === 'vert' && shownLayer('vert') === 'steel';
/** Before the layer is drawn: every story, once; the card, drawn before they answered, is then written again. */
async function readVertSteel() { if (app.demo || !wantsVertSteel() || app.vertSteel) return; await Promise.all((app.ws.Stories || []).flatMap((s) => [verticalsOf(s.Name), vertPartsOf(s.Name)])); renderBeam(); }
function shownVertSteel() {
  if (!wantsVertSteel()) return null;
  if (app.vertSteel) return app.vertSteel;
  const all = (app.ws.Stories || []).map((s) => s.Name);
  if (!app.demo) { // each member with the part that names its label; not before every story has answered
    if (!all.every((name) => app.vert[name] && Array.isArray(app.vertParts[name]?.parts))) return null;
    return (app.vertSteel = verticalSteel(all.map((name) => ({ name, verts: app.vert[name], steel: app.vert[name].map((v) => app.vertParts[name].parts.find((p) => p.Kind === v.Kind && p.Labels.includes(v.Label)) || null) }))));
  }
  return (app.vertSteel = verticalSteel(all.map((name, k) => ({ name, verts: app.vert[name], steel: demoVertSteel(app.vert[name], k, all.length) }))));
}
const vertKind = (vs) => (vs.hasKind(app.story, app.partGroup) ? app.partGroup : null), vertPick = () => (app.part?.mode === 'vert' ? app.part.i : null);
const vertSteelBar = () => groupChips(partPicture()) + (app.demo ? vi('<span class="made">Thép giả để xem thử</span>') : '');
const vertSteelNote = (vs) => { const apart = app.demo ? 0 : app.vertParts[app.story]?.apart; return vs.note + (app.demo ? vi(' · THÉP GIẢ') : apart ? vi` · ${apart} đoạn tầng có thép chưa đặt được vào cột vách ETABS` : ''); };
/** Beside the two switches: which strips, and the scale. */
const partForceBar = (pf) => (partMode() === 'slab' ? '<span class="then" aria-hidden="true">›</span>' + seg('striplayer', pf.layers.map((l) => [l, l === 'Other' ? l : vi('Dải ') + l]), app.stripLayer) : '') + seg('own', [['0', vi('Chung tỉ lệ')], ['1', partMode() === 'slab' ? vi('Từng dải') : vi('Từng cấu kiện')]], app.forceOwn ? '1' : '0') + vi('<span class="made">Số giả để xem thử</span>');
const partForceNote = (pf) => pf.note(partMode(), app.partForce, app.stripLayer) + vi(' · SỐ GIẢ');
/** Under the mouse: a value read at the nearest station of the diagram, or on the plan of a column its largest and smallest. */
function partForceTip(h) {
  if (h.strip != null) { const rs = shownSlabSteel(); if (rs) return rs.tip(h.strip); }
  const vs = h.part?.mode === 'vert' && shownVertSteel(); if (vs) return vs.tip(app.story, h.part.i);
  const pf = shownPartForce(), mode = h.strip != null ? 'slab' : 'vert', i = h.strip ?? h.part?.i; if (!pf || i == null || mode !== partMode()) return '';
  const k = app.partForce, f = PART_FORCES[mode][k], d = pf.of(mode, i, k); if (!d) return '';
  return pf.nameAt(mode, i) + ' · ' + (h.along != null ? readAt(d, k, h.along, f) : `${k} max ${fmt(Math.max(...d.hi))} · min ${fmt(Math.min(...d.lo))} ${f.unit}`);
}
const partForceRows = (pf, mode, i) => vi('<div class="sect">Nội lực · max / min (số giả)</div>') + pf.rows(mode, i).map(([n, v]) => kv(n, v)).join('');

// ---- 3D (Three.js) ----
async function verticalsOf(story) {
  if (app.vert[story]) return app.vert[story];
  try { app.vert[story] = (await tool('vertical__geometry', { Story: story })).Members || []; } catch { app.vert[story] = []; }
  return app.vert[story];
}
let planTicket = 0;
async function refreshPlan() {
  const story = app.story, ticket = ++planTicket, first = !app.geo[story];
  await Promise.all([geometryOf(story), verticalsOf(story), slabsOf(story), vertPartsOf(story), app.planSteel || (app.force && app.sel != null) ? rebarOf(story) : null, app.force ? forcesOf(story) : null]); await readVertSteel();
  if (ticket !== planTicket || app.view !== 'map' || story !== app.story) return;
  const real = hasPlan(story);
  if ($('planreal').hidden === real) return render(); // the first load decided to show the plan: draw the screen again once
  if (!real) return;
  if (first && beamPicture()) return render(); // what the beams are against Revit came with their geometry: the cards tell it too
  const host = $('planreal');
  if (!app.plan) { host.innerHTML = '<div class="planbar" id="planbar"></div><div class="note"></div>'; const svgHost = app.planHost = document.createElement('div'); svgHost.style.cssText = 'position:absolute;inset:50px 0 0 0'; host.prepend(svgHost); app.plan = createPlan(svgHost, { onPick: (code, part, strip) => { if (strip != null) selectStrip(strip); else if (code) selectBeam(app.story, code); else if (part) selectPart(part); else if (app.strip != null) selectStrip(app.strip); else if (app.part || ((app.planSteel || app.force) && app.sel != null)) { app.sel = null; app.part = null; render(); } }, onHover }); app.planStory = null; }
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
      bar = vi`<span class="chip2" style="--c:var(--accent)"><b>Trục ${selAxis.Number}</b>${esc(axisName(selAxis))}</span>` + steelChips(ov.filter((x) => steelCodes.has(x.Code)), null);
    } else { // overview (PDO-R32 b): one colour per axis, no steel text, the axis name on its longest span
      axisLabels = {};
      for (const ax of axes) {
        ax.Beams.forEach((c) => { colors[c] = (JOINT[axisKey(ax, ov)] || JOINT.NotEntered).color; });
        if (ax.Beams.length > 1) { const longest = ax.Beams.map((c) => app.geo[story].Beams.find((g) => g.Code === c)).filter(Boolean).sort((p, q) => Math.hypot(q.EndX - q.StartX, q.EndY - q.StartY) - Math.hypot(p.EndX - p.StartX, p.EndY - p.StartY))[0]; if (longest) axisLabels[longest.Code] = vi('Trục ') + ax.Number; }
      }
      const byAxis = ov.map((x) => { const ax = axes.find((a) => a.Beams.includes(x.Code)); return { JointClass: ax ? axisKey(ax, ov) : jointKey(x) }; });
      if (app.steelGroup != null) dim = new Set(ov.filter((x, i) => byAxis[i].JointClass !== app.steelGroup).map((x) => x.Code));
      bar = steelChips(byAxis, app.steelGroup) + vi('<span class="dim">Bấm một dầm để xem thép cả trục</span>');
    }
  }
  let zoomTo = steelCodes, beamNotes = null; const beside = beamPicture();
  if (beside) {
    const beams = app.geo[story].Beams; colors = {}; beamNotes = {}; dim = new Set();
    for (const g of beams) { const look = beside.paint(g); colors[g.Code] = look.color; if (look.off) dim.add(g.Code); else beamNotes[g.Code] = noteOfBeam(g); }
    bar = groupChips(beside);
  }
  if (app.force) { // the story, or the axis of the picked beam: its beams continuous over their supports, the rest dimmed
    const data = app.forces[story], beams = app.geo[story].Beams, axis = b ? app.rebar[story]?.Axes?.find((ax) => ax.Beams.includes(b.Code))?.Beams || [b.Code] : null, some = axis ? beams.filter((g) => axis.includes(g.Code)) : beams;
    const long = Math.max(1, ...some.map((g) => Math.hypot(g.EndX - g.StartX, g.EndY - g.StartY))), high = axis ? Math.min(2200, Math.max(900, long * 0.28)) : 1900, peak = forcePeak(data, axis);
    force = { of: (c) => data.of(c, app.force), scale: (d) => (app.forceOwn ? high * (axis ? 1 : 0.7) / (d.peak || 1) : high / (peak || 1)) };
    colors = Object.fromEntries(beams.map((g) => [g.Code, tone('#5f7596')]));
    if (axis) { zoomTo = new Set(axis); dim = new Set(beams.filter((g) => !zoomTo.has(g.Code)).map((g) => g.Code)); }
    bar = forceBar(data, axis); caption = forceNote(data, axis);
  }
  const picture = partPicture(), pf = shownPartForce(), marks = pf && partMode() === 'vert' ? pf.marks(app.partForce, app.forceOwn) : null, strips = pf && partMode() === 'slab' ? pf.strips(app.partForce, app.stripLayer, app.forceOwn, 1100, app.strip) : null, rs = shownSlabSteel(), rebars = rs?.list(slabFace(), slabDir(), slabKind(rs), slabGroup(rs)), vs = shownVertSteel(), cages = vs?.list(app.story, vertKind(vs), vertPick()); if (picture) { bar = pf ? partForceBar(pf) : rs ? slabSteelBar() : vs ? vertSteelBar() : groupChips(picture); if (pf) caption = partForceNote(pf); else if (rs) caption = slabSteelNote(rs); else if (vs) caption = vertSteelNote(vs); colors = Object.fromEntries((app.geo[story].Beams || []).map((g) => [g.Code, tone('#5f7596')])); }
  $('planbar').innerHTML = layerBar() + curveSwitch() + bar;
  setNote(host, caption || (TOUCH ? vi('Một ngón để dịch · hai ngón để phóng · chạm một cấu kiện để chọn') : vi`Kéo để dịch · cuộn để phóng · bấm một ${pickable()} để chọn`), !!caption);
  app.planHost.style.top = $('planbar').offsetTop + $('planbar').offsetHeight + 12 + 'px'; // the chips may take two lines: the drawing starts below them
  app.planHost.style.bottom = caption && !app.planSteel ? host.querySelector('.note').offsetHeight + 14 + 'px' : 0; // and ends above the words
  app.plan.setData({ flagged: flagged(), marks, strips, rebars, cages, bare: vs && ((i) => !vs.has(app.story, i)), force, nameOf, steel, colors, dim, beamNotes, axisLabels, steelCodes, beams: app.geo[story].Beams || [], curves: app.curved ? curvesOf(app.geo[story].Beams) : null, verts: members, slabs: app.slabs[story] || [], partMode: partMode(), partsOpen: !app.planSteel && !app.force, paint: picture?.paint, partNote: (mode, x) => (pf ? marks?.get(x)?.text : noteOfPart(mode, x, picture ? partBy(mode) : '')), part: app.part, reframe: app.planStory !== story }, b?.Code);
  // Steel on the plan: glide to the picked axis (its notes are unreadable at the scale of a whole floor), and back when it is let go.
  const axisKeyNow = zoomTo ? story + [...zoomTo].join() : '', more = force ? 1300 : 0;
  if (axisKeyNow !== (app.planAxis || '') && app.planStory === story) app.plan.focus(zoomTo, zoomTo ? more : 0);
  else if (axisKeyNow && app.planStory !== story) app.plan.focus(zoomTo, more);
  app.planAxis = axisKeyNow; app.planStory = story;
}
const besideTip = (h) => { const g = beamPicture() && (h.story == null || h.story === app.story) && app.geo[app.story].Beams.find((x) => x.Code === h.code); return g ? tipOfBeam(g) : ''; };
function setNote(host, text, read) { const n = host.querySelector('.note'); n.textContent = text; n.classList.toggle('read', read); }
function onHover(h) { const tip = $('tip'); if (!h) return (tip.hidden = true); tip.hidden = false; tip.textContent = h.part || h.strip != null ? partForceTip(h) || tipOf(h.part) : `${nameOf(h.code, h.story)} · ${forceTip(h) || besideTip(h) || [h.section, OVERALL_VN[h.state]].filter(Boolean).join(' · ')}`; tip.style.left = Math.max(8, Math.min(h.x + 14, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = h.y + 12 + 'px'; }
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
  app.slabs[story].note = [read.RevitOnly ? vi`Revit có thêm ${read.RevitOnly} sàn mà ETABS không có.` : '', read.CompareProblem ? vi('Chưa so với Revit: ') + read.CompareProblem : ''];
  return app.slabs[story];
}

// ---- Cột vách, Sàn: two more ways to look at the plan and the 3D model. The picked one is app.part = { mode: 'vert' | 'slab', i: its place in the list of the story }. ----
const hasPlan = (story) => app.geo[story]?.Beams?.length > 0 || app.vert[story]?.length > 0 || app.slabs[story]?.length > 0;
const partsOf = (mode, story = app.story) => (mode === 'slab' ? app.slabs[story] : app.vert[story]) || [];
/** The element in front, when the story has it; a story without it shows its beams, and the element is back on the next one. */
const shownObject = () => (app.object !== 'beam' && partsOf(app.object).length ? app.object : sees('dam') ? 'beam' : ['vert', 'slab'].find((k) => partsOf(k).length) || (sees('cot-vach') ? 'vert' : 'slab'));
const objects = () => Object.keys(OBJECTS).filter((k) => (k === 'beam' ? sees('dam') : partsOf(k).length));
const layers = (object = shownObject()) => layersOf(object, { view: app.view, can, compared: comparesParts, forced: () => app.demo, steeled });
/** Each element keeps the layer it was last seen with; one that cannot be shown here (another view, fewer rights) gives way to the first. */
const shownLayer = (object = shownObject()) => { const all = layers(object); return (all.find((l) => l.k === app.layer[object]) || all[0]).k; };
const partMode = () => (app.view !== 'steel' && shownObject() !== 'beam' ? shownObject() : '');
function setLayer(object, layer) {
  if (object !== shownObject()) { app.sel = null; if (app.part?.mode !== object) app.part = null; }
  app.object = object; if (layer) app.layer[object] = layer; app.partGroup = null; app.strip = null;
  if (object === 'beam' && shownLayer() !== 'info') app.part = null; // the card beside a force or the steel of the beams is that of a beam
}
/** The two switches, the same in the plan and in 3D: of what, then which data. One choice alone needs no switch. */
function layerBar() {
  const view = app.view, all = objects(), now = shownObject(), some = layers();
  return (all.length > 1 ? seg('obj', all.map((k) => [k, OBJECTS[k].name]), now) : '') + (some.length > 1 ? (all.length > 1 ? '<span class="then" aria-hidden="true">›</span>' : '') + seg('layer', some.map((l) => [l.k, typeof l.name === 'function' ? l.name(view) : l.name]), shownLayer()) : '');
}
const comparesParts = (mode) => can('noiBo') && isCompared(mode === 'beam' ? app.geo[app.story]?.Beams || [] : partsOf(mode));
/** The beams coloured by their b × h against Revit, when that layer of theirs is in front; else null. */
const beamPicture = () => (app.view !== 'steel' && shownObject() === 'beam' && shownLayer() === 'compare' ? pictureOf('beam', app.geo[app.story].Beams, 'compare', app.partGroup) : null);
const partBy = (mode) => shownLayer(mode);
const partPicture = () => { const mode = partMode(); if (!mode) return null; if (app.partForce) return { groups: [], only: null, paint: () => ({ color: tone('#5f7596'), off: mode === 'slab' }) }; const rs = shownSlabSteel(); if (rs) return { groups: rs.kinds(slabFace(), slabDir()), only: slabKind(rs), paint: () => ({ color: tone('#5f7596'), off: true }) }; const vs = shownVertSteel(); if (vs) return { groups: vs.kinds(app.story), only: vertKind(vs), paint: () => ({ color: tone('#5f7596'), off: true }) }; return pictureOf(mode, partsOf(mode), partBy(mode), app.partGroup); };
const tipOf = (part) => { const x = partsOf(part.mode)[part.i]; return x ? tipOfPart(part.mode, x) : ''; };
function selectPart(part) { app.sel = null; app.part = part; render(); }
/** The card without a beam: the picked part, else the groups of the mode in front. */
function partText() {
  const x = app.part && partsOf(app.part.mode)[app.part.i], mode = partMode(), pf = shownPartForce(), vs = shownVertSteel(); if (vs) return x && app.part.mode === 'vert' ? vs.card(app.story, app.part.i) : vs.table(app.story, vertKind(vs)); if (x) return partCard(app.part.mode, x, can('noiBo')) + (pf && app.part.mode === 'vert' ? partForceRows(pf, 'vert', app.part.i) : '');
  const rs = shownSlabSteel(); if (rs) return slabGroup(rs) != null ? rs.card(app.strip) : rs.table(slabFace(), slabDir(), slabKind(rs), app.story);
  if (pf) return app.strip != null ? pf.stripHead(app.strip) + partForceRows(pf, 'slab', app.strip) : pf.table(mode, app.partForce, app.stripLayer, app.story, null);
  const beams = beamPicture(); if (beams) return summaryCard('beam', app.story, app.geo[app.story].Beams, beams, 'compare');
  return mode ? summaryCard(mode, app.story, partsOf(mode), partPicture(), partBy(mode), mode === 'slab' && can('noiBo') ? app.slabs[app.story].note : []) : '';
}
// ---- Reports about elements (reports.js, spec docs/specs/web-reports.md): which element is picked, and the way back to it from a report. ----
/** What an element is known by from one version to the next: the code dcviet gives a beam, the label ETABS gives a column or a wall, the name of a slab. */
const keyOf = (mode, x) => (mode === 'beam' ? x.Code : mode === 'slab' ? x.Name : x.Label && `${x.Kind}:${x.Label}`), REPORT_KIND = { beam: 'dam', vert: 'cot-vach', slab: 'san' };
function pickedElement() {
  const b = beamsOf()[app.sel], mode = b ? 'beam' : app.part?.mode, x = b || (mode && partsOf(mode)[app.part.i]), key = x && keyOf(mode, x); if (!key || !openNow() || !app.pack?.access) return null;
  return { kind: REPORT_KIND[mode], story: app.story, key, name: storedName(b ? 'Dầm' : mode === 'slab' ? 'Sàn' : x.Kind === 'Wall' ? 'Vách' : 'Cột', b ? nameOf(b.Code) : nameOfPart(mode, x)), version: app.pack.partOf?.(app.story)?.n ?? app.pack.access.version };
}
/** A report keeps the name of its element in Vietnamese, whatever language its writer reads the page in: others read it too (shownName of lang.js). */
const storedName = (kind, name) => `${kind} ${name}`.replace(/^(Sàn|Vách|Cột) \1\b/, '$1');
/** The reports of the picked column, wall or slab, right under its name. */
function withReports(html) { const more = html && app.part ? reports.card() : ''; if (!more) return html; const i = html.indexOf('</div>', html.indexOf('class="bsub"')); return i < 0 || !html.includes('class="bsub"') ? html + more : html.slice(0, i + 6) + more + html.slice(i + 6); }
async function showReported(r) {
  const mode = Object.keys(REPORT_KIND).find((k) => REPORT_KIND[k] === r.kind), gone = () => say(vi`Bản đang xem không còn ${shownName(r.name)} ở ${r.story}.`); if (!(app.ws?.Stories || []).some((s) => s.Name === r.story)) return gone();
  if (app.view === 'steel') app.view = 'map'; if (app.story !== r.story) await loadStory(r.story); if (mode !== 'beam') await (mode === 'slab' ? slabsOf : verticalsOf)(r.story);
  const i = (mode === 'beam' ? beamsOf() : partsOf(mode)).findIndex((x) => keyOf(mode, x) === r.key); if (i < 0) { render(); return gone(); }
  setLayer(mode, mode === 'beam' ? 'info' : 'size'); app.sel = mode === 'beam' ? i : null; app.part = mode === 'beam' ? null : { mode, i }; render(); $('cardBeam').scrollIntoView({ block: 'nearest' });
}
/** What carries a mark on the plan: a report that waits. */
const flagged = () => { const set = reports.flags(app.story); return set.size ? (mode, x) => set.has(REPORT_KIND[mode] + '|' + keyOf(mode, x)) : null; };

// ---- The stories drawn in 3D: all of them, only the one shown, or without those switched off. The story shown is always drawn, so moving to a hidden one brings it into view. ----
const floors3d = () => (app.ws?.Stories || []).filter((s) => isFilled(s) || s.Name === app.story).map((s) => s.Name);
const floorDrawn = (name) => name === app.story || (!app.floorOnly && !app.floorsOff.has(name));
/** The tab of a story with its switch; the story shown has none, it cannot be hidden. */
function floorTab(name, tab) {
  if (name === app.story) return tab;
  const on = floorDrawn(name), what = on ? vi`Ẩn ${name} trong 3D` : vi`Hiện ${name} trong 3D`;
  return `<span class="floor${on ? '' : ' off'}">${tab}<button class="eye" data-floor="${esc(name)}" aria-pressed="${on}" title="${esc(what)}" aria-label="${esc(what)}">${on ? '●' : '○'}</button></span>`;
}
function setFloorOnly(only) { app.floorOnly = only; app.floorsOff.clear(); }
function toggleFloor(name) {
  const others = floors3d().filter((n) => n !== app.story);
  if (app.floorOnly) { app.floorOnly = false; app.floorsOff = new Set(others); }
  if (!app.floorsOff.delete(name)) app.floorsOff.add(name);
  if (others.every((n) => app.floorsOff.has(n))) setFloorOnly(true);
}
const floorSwitch = () => { const all = floors3d(); return all.length > 1 ? `<span class="floors">${seg('floors', [['all', vi('Cả nhà')], ['one', vi('Một tầng')]], app.floorOnly ? 'one' : all.every(floorDrawn) ? 'all' : '')}</span>` : ''; };
let ticket3d = 0;
async function refresh3d() {
  const ticket = ++ticket3d;
  const host = $('view3d');
  if (!app.v3) {
    host.innerHTML = '<div class="planbar bar3d" id="bar3d" hidden></div><div class="note"></div>';
    try { app.v3 = createView3d(host, {
      onPick: (p) => { if (p?.strip != null) selectStrip(p.strip); else if (!p && app.strip != null) selectStrip(app.strip); else if (p?.part) selectPart(p.part); else if (p) selectBeam(p.story, p.code); else if (app.sel != null || app.part) { app.sel = null; app.part = null; render(); } },
      onHover: (h) => { const tip = $('tip'); if (!h) return (tip.hidden = true); tip.hidden = false; tip.textContent = h.text || ((h.part || h.strip != null) && (partForceTip(h) || tipOf(h.part))) || `${nameOf(h.code, h.story)} · ${forceTip(h) || besideTip(h) || [h.section, OVERALL_VN[h.state]].filter(Boolean).join(' · ')}`; tip.style.left = Math.max(8, Math.min(h.x + 14, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = h.y + 12 + 'px'; },
    }); } catch (e) { console.warn('3D:', e.message); host.innerHTML = ''; app.view = 'map'; render(); return say(vi('Trình duyệt này không vẽ được 3D. Đang xem mặt bằng.')); } // no WebGL here (WST-R56)
  }
  const names = floors3d().filter(floorDrawn); // a hidden story is not read either
  await Promise.all([...names.map(slabsOf), ...names.map(verticalsOf), vertPartsOf(app.story)]); await readVertSteel();
  const first = !app.geo[app.story], geos = await Promise.all(names.map(geometryOf)), story = app.story;
  if (app.force) await forcesOf(story);
  if (ticket !== ticket3d || story !== app.story || app.view !== '3d') return;
  if (first && beamPicture()) return render();
  const stories = names.map((n, i) => ({ name: n, elevation: geos[i].ElevationMm, beams: geos[i].Beams || [], curves: app.curved ? curvesOf(geos[i].Beams) : null, slabs: app.slabs[n] || [], verticals: app.vert[n] || [] }));
  // The building is built again only when what it is made of changed, not at every pick.
  const beside = beamPicture(), picture = partPicture() || beside, front = partMode() || 'beam', made = [app.story, app.curved, picture ? [front, shownLayer(), shownSlabSteel() || shownVertSteel() ? '' : picture.only].join() : '', ...stories.flatMap((s) => [s.beams, s.slabs, s.verticals])];
  if (!app.v3made || made.length !== app.v3made.length || made.some((x, i) => x !== app.v3made[i])) { app.v3.setData(stories, app.story, picture && { mode: front, of: picture.paint }); app.v3made = made; }
  const b = beamsOf()[app.sel]; app.v3.select(b ? app.story : null, b?.Code, b ? null : app.part);
  const missing = geos.reduce((a, g) => a + (g.WithoutGeometry || 0) + (g.Error ? 1 : 0), 0), drawn = geos.reduce((a, g) => a + (g.Beams || []).length, 0);
  const sized = pickable(seenKinds().filter((k) => k !== KIND_VN.dam)), pick = [sees('dam') && vi('một dầm để xem thép'), sized && vi`một ${sized} để xem kích thước`].filter(Boolean).join(', ');
  app.hint3d = drawn || !sees('dam') ? `${TOUCH ? vi`Một ngón để xoay · hai ngón để phóng · chạm ${pick}` : vi`Kéo để xoay · cuộn để phóng · bấm ${pick} · bấm chỗ trống để ra ngoài`}${missing ? ' · ' + missing + vi(' dòng chưa có hình học') : ''}` : vi('Chưa có dầm nào có hình học (cần đọc hình học từ ETABS trước).');
  if (!drawn && !hasPlan(story)) setNote(host, app.hint3d, false); else if (!drawn && sees('dam')) app.hint3d = vi('Tầng này chỉ có cột, vách, sàn.');
  app.v3.start();
  if (!b) drawForces3d(null);
  refreshBars();
}
/** The diagrams in 3D: of the story shown, or only of the beams whose bars are in view. */
function drawForces3d(codes) {
  const pf = !codes && shownPartForce();
  if (pf) { const mode = partMode(), key = ['part', app.story, mode, app.partForce, app.stripLayer, app.forceOwn, app.strip].join('|'); if (app.v3force !== key || app.v3forceOf !== pf) { app.v3force = key; app.v3forceOf = pf; app.v3.setForces(pf.sheets(mode, app.partForce, app.stripLayer, app.forceOwn, mode === 'slab' ? app.strip : null).map((x) => ({ ...x, story: app.story }))); } return; }
  const rs = !codes && shownSlabSteel();
  if (rs) { const key = ['steel', app.story, slabFace(), slabDir(), slabKind(rs), slabGroup(rs)].join('|'); if (app.v3force !== key || app.v3forceOf !== rs) { app.v3force = key; app.v3forceOf = rs; app.v3.setForces(rs.list(slabFace(), slabDir(), slabKind(rs), slabGroup(rs)).map((bars) => ({ story: app.story, bars }))); } return; }
  const vs = !codes && shownVertSteel();
  if (vs) { // the story shown with its rods and ties, the other stories in view as lines: the same steel keeps its colour from floor to floor
    const only = vertKind(vs), at = vertPick(), names = floors3d().filter(floorDrawn), key = ['cages', app.story, only, at, names].join('|'); if (app.v3force === key && app.v3forceOf === vs) return; app.v3force = key; app.v3forceOf = vs;
    app.v3.setForces(names.flatMap((story) => vs.list(story, only, at == null ? null : vs.same(app.story, at, story)).map((cage) => ({ story, cage, full: story === app.story }))));
    return app.v3.visit(at);
  }
  app.v3.visit(null);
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
  if (app.demo) { if (need.length) app.sample.answer('beam__rebar-model', { Story: story, Beams: need }).Beams.forEach((l) => { kept[l.Code] = l; }); }
  else for (let i = 0; i < need.length; i += MAX_BARS) {
    const part = need.slice(i, i + MAX_BARS);
    try { (await tool('beam__rebar-model', { Story: story, Beams: part })).Beams.forEach((l) => { kept[l.Code] = l; }); }
    catch (e) { const why = /unknown tool|không có công cụ|not found/i.test(e.message) ? vi('bản DCFrame đang mở chưa có lệnh đọc thép 3D') : String(e.message); part.forEach((c) => { kept[c] = { Code: c, Problem: why, failed: true }; }); }
  }
  return kept;
}
let barsTicket = 0;
async function refreshBars() {
  const ticket = ++barsTicket, story = app.story, code = beamsOf()[app.sel]?.Code, geo = app.geo[story]?.Beams || [];
  if (!code || !can('thep') || !geo.some((g) => g.Code === code)) { app.barsKey = ''; app.v3.setDetail([], null); return drawBar3d(); }
  const axis = (await rebarOf(story)).Axes?.find((a) => a.Beams.includes(code))?.Beams || [code];
  const curves = app.curved ? curvesOf(geo) : null, codes = app.barsWhole ? axis : curves?.get(code)?.run.codes || [code]; // along its arc a curved beam shows its pieces together
  drawForces3d(codes);
  drawBar3d(axis.length, true);
  const kept = await barsOf(story, codes);
  if (ticket !== barsTicket || app.view !== '3d') return;
  const list = codes.map((c) => ({ story, geo: geo.find((g) => g.Code === c), line: kept[c], curve: curves?.get(c) })).filter((d) => d.geo && d.line?.Sets?.length);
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
  if (app.hint3d) { const caption = shownPartForce() ? partForceNote(shownPartForce()) : shownSlabSteel() ? slabSteelNote(shownSlabSteel()) : shownVertSteel() ? vertSteelNote(shownVertSteel()) : forceNote(data, axis); setNote($('view3d'), caption || app.hint3d, !!caption); }
  const lead = floorSwitch() + layerBar() + curveSwitch() + (data ? forceBar(data, axis) : '') + (partMode() ? (shownPartForce() ? partForceBar(shownPartForce()) : shownSlabSteel() ? slabSteelBar() : shownVertSteel() ? vertSteelBar() : groupChips(partPicture())) : beamPicture() ? groupChips(beamPicture()) : '');
  if (!code) { bar.innerHTML = lead; return; }
  const line = app.bars[app.story]?.[code];
  if (!line) { bar.innerHTML = lead + `<span class="dim">${loading ? vi('Đang đọc thanh thép…') : ''}</span>`; return; }
  if (!line.Sets?.length) { bar.innerHTML = lead + `<span class="dim">${esc(nameOf(code))}: ${esc(said(line.Problem) || vi('chưa có thanh thép để vẽ.'))}</span>`; return; }
  bar.innerHTML = lead + vi('<button class="look" data-look>Xem kỹ</button>') + (spans > 1 ? seg('whole', [['0', vi('Dầm này')], ['1', vi`Cả trục (${spans})`]], app.barsWhole ? '1' : '0') : '') + switches(line);
}
const seg = (attr, items, now) => '<span class="seg">' + items.map(([v, t]) => `<button data-${attr}="${v}" class="${v === now ? 'on' : ''}">${t}</button>`).join('') + '</span>';
/** Beams that ETABS has as short pieces of one arc (curves.js): along the arc, or straight as they are calculated. Only where the story shown has some. */
const curveSwitch = () => (sees('dam') && curvesOf(app.geo[app.story]?.Beams).size ? vi('<span class="dim">Dầm cong</span>') + seg('curve', [['1', vi('Cong')], ['0', vi('Thẳng')]], app.curved ? '1' : '0') : '');
/** Concrete and each kind of steel the beam has: the same switches in the 3D view and in the window of the beam. */
function switches(line, inWindow = false) {
  const has = new Set(line.Sets.map((s) => s.Role));
  return (inWindow && curveAt() ? curveSwitch() : '') + vi('<span class="dim">Bê tông</span>') + seg('conc', [['soft', vi('Trong')], ['line', vi('Nét')], ['none', vi('Tắt')]], app.show.concrete)
    + Object.entries(ROLES).filter(([k]) => has.has(k)).map(([k, r]) => `<span class="chip2 ${app.show[k] ? '' : 'off'}" style="--c:#${r.color.toString(16).padStart(6, '0')}" data-role="${k}"><b>${app.show[k] ? '●' : '○'}</b>${r.vn}</span>`).join('');
}
function showChanged() {
  app.v3?.setShow(app.show); drawBar3d();
  const line = app.bars[app.story]?.[beamsOf()[app.sel]?.Code]; if (app.win?.isOpen && line) { app.win.bar(switches(line, true)); app.win.setShow(app.show); }
}
document.addEventListener('pointerover', (e) => { const r = e.target.closest?.('[data-mark]'); if (!r) return; if (app.win?.isOpen) app.win.light(Number(r.dataset.mark)); else app.v3?.light(beamsOf()[app.sel]?.Code, r.dataset.mark); });
document.addEventListener('pointerout', (e) => { if (e.target.closest?.('[data-mark]')) { app.v3?.light(null); app.win?.light(null); } });

// ---- The window of the picked beam (beamwin.js): opened from any view, reads the bars of that beam only. ----
let winTicket = 0;
/** The arc the picked beam is a piece of, or undefined. */
const curveAt = () => curvesOf(app.geo[app.story]?.Beams).get(beamsOf()[app.sel]?.Code);
async function openBeam() {
  const ticket = ++winTicket, story = app.story, b = beamsOf()[app.sel]; if (!b || !can('thep')) return;
  await geometryOf(story); const run = curveAt()?.run, [kept, over] = await Promise.all([barsOf(story, run ? run.codes : [b.Code]), rebarOf(story)]), line = run ? runLine(run, kept) : kept[b.Code]; // a curved beam is shown whole, not a piece of half a metre
  if (ticket !== winTicket || beamsOf()[app.sel]?.Code !== b.Code) return;
  if (!line?.Sets?.length) { const at = document.querySelector('[data-look]'); if (at) { at.textContent = said(kept[b.Code]?.Problem) || vi('Chưa có thanh thép để vẽ.'); at.disabled = true; } return app.win?.close(); }
  if (!app.win) app.win = createBeamWindow($('beamwin'), { onStep: stepBeam });
  const axis = over.Axes?.find((a) => a.Beams.includes(b.Code))?.Beams || [b.Code], i = axis.indexOf(b.Code);
  const ends = run && [run.codes[0], run.codes[run.codes.length - 1]].map((c) => nameOf(c)); app.win.open({ curve: run, bent: !!app.curved, title: run ? ends.join(' … ') : nameOf(b.Code), sub: `${sizeOf(b, ' × ')} mm · ${story}${run ? vi` · dầm cong ${run.codes.length} đoạn, R ≈ ${Math.round(run.r)} mm${line.Sets.some((s) => s.Layer) ? '' : vi(' · chưa nhập thép dọc')}` : axis.length > 1 ? vi` · nhịp ${i + 1}/${axis.length} của trục` : ''}${app.pack?.access?.note ? ' · ' + app.pack.access.note : ''}`, line, switches: switches(line, true), step: [i > 0, i < axis.length - 1], show: app.show });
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
async function retone(light) {
  switchTheme(light); for (const page of [intro, site, gate]) if (page.isOpen) page.repaint(); document.querySelector('.pages .tone')?.focus({ preventScroll: true }); app.v3made = null; app.v3force = null; app.v3?.relight(); if (!app.ws) return; render(); if (app.win?.isOpen) await openBeam();
}
$('tone').addEventListener('click', () => retone()); document.addEventListener('click', (e) => { if (e.target.closest?.('[data-tone]')) retone(); if (e.target.closest?.('[data-lang]')) speak(LANG === 'en' ? 'vi' : 'en'); });
{ const b = $('lang'); b.textContent = LANG === 'en' ? 'VI' : 'EN'; b.title = LANG === 'en' ? 'Tiếng Việt' : 'English'; b.setAttribute('aria-label', b.title); b.lang = LANG === 'en' ? 'vi' : 'en'; }

/** The made-up building in place of whatever is shown. */
async function showSample() { let made; const from = app.pack; try { made = await readSample(); } catch (e) { return say(vi('Chưa mở được dự án mẫu: ') + e.message); } if (app.pack !== from) return;
  app.pack = null; app.project = null; watchProject(null); reports.reset(); forget(); demoData(made); app.demo = true; app.note = vi('minh họa'); app.story = app.ws.SelectedStory; render(); }
// Command palette: the only "control" surface, so the screen stays free of buttons.
const commands = [
  { t: LANG === 'en' ? 'Tiếng Việt' : 'English', f: () => speak(LANG === 'en' ? 'vi' : 'en') },
  { t: vi('Đổi sang chế độ sáng'), when: () => !isLight(), f: () => retone() },
  { t: vi('Đổi sang chế độ tối'), when: isLight, f: () => retone() },
  { t: vi('Làm mới dữ liệu'), f: async () => {
    if (app.project) return openProject(app.project.id, true).then(() => say(vi('Đã đọc lại bản đăng mới nhất.')), (e) => (account.state === 'out' ? gate.signIn(vi('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.')) : say(e.message)));
    if (app.pack && !app.pack.url) return say(vi('Gói xem không tự đổi. Muốn số mới, xuất lại gói từ DCFrame rồi mở gói đó.'));
    if (app.pack) { const r = await fetch(app.pack.url).catch(() => null); if (r?.ok) await showPackage(await r.blob(), app.pack.name, app.pack.url); else say(vi('Chưa tải lại được gói xem.')); return; }
    forget(); await load();
  } },
  { t: vi('Báo lỗi cấu kiện'), when: () => !$('bell').hidden, f: () => $('bell').click() },
  { t: vi`Mở tệp ${EXTENSION}`, f: () => $('packFile').click() },
  { t: vi('Gói trên máy này, cài trang như app'), when: () => app.alone, f: () => openShelf(true) },
  { t: vi('Trang mở đầu'), f: () => { location.hash = HOME; } },
  { t: vi('Giới thiệu DCFrame, tải về, liên hệ'), f: () => { location.hash = ABOUT; } },
  { t: vi('Đăng nhập'), when: () => account.state === 'out' || (account.state === 'none' && app.alone), f: () => { location.hash = SIGN_IN; } },
  { t: vi('Dự án của tôi, đăng xuất'), when: () => account.state === 'in', f: () => { location.hash = PROJECTS; } },
  { t: vi('Đọc DCFrame đang chạy'), when: () => !app.alone && account.state === 'none', f: async () => { app.pack = null; app.demo = false; forget(); app.story = null; await load(); } },
  ...Object.entries(OBJECTS).flatMap(([object, o]) => o.layers.map((l) => ({ t: `${o.name}: ${l.long}`, when: () => objects().includes(object) && layersOf(object, { view: l.views?.[0] || app.view, can, compared: comparesParts, forced: () => app.demo, steeled }).includes(l), f: () => { if (l.views && !l.views.includes(app.view)) app.view = l.views[0]; else if (app.view === 'steel') app.view = 'map'; setLayer(object, l.k); render(); } }))),
  { t: vi('Xem mô hình 3D'), f: () => { app.view = '3d'; render(); } },
  { t: vi('3D: chỉ tầng đang xem'), when: () => floors3d().length > 1 && !(app.view === '3d' && app.floorOnly), f: () => { app.view = '3d'; setFloorOnly(true); render(); } },
  { t: vi('3D: hiện tất cả các tầng'), when: () => floors3d().length > 1 && (app.floorOnly || app.floorsOff.size > 0), f: () => { app.view = '3d'; setFloorOnly(false); render(); } },
  { t: vi('Xem kỹ dầm đang chọn'), when: () => can('thep'), f: () => openBeam() },
  { t: vi('Xem thép dầm'), when: () => can('thep'), f: () => { app.view = 'steel'; render(); } },
  { t: vi('Xem mặt bằng dầm'), f: () => { app.view = 'map'; setLayer('beam', 'info'); render(); } },
  { t: vi('Chuyển sang dữ liệu minh họa'), f: showSample },
];
let pi = 0;
function drawPalette() {
  const q = $('cmd').value.toLowerCase();
  const items = [...commands.filter((c) => !c.when || c.when()), ...(app.ws?.Stories || []).map((s) => ({ t: vi('Đi tới ') + s.Name, f: async () => { await loadStory(s.Name); render(); } }))].filter((c) => c.t.toLowerCase().includes(q));
  pi = Math.min(pi, Math.max(0, items.length - 1));
  $('cmdList').innerHTML = items.map((c, i) => `<li class="${i === pi ? 'on' : ''}" data-i="${i}">${esc(c.t)}</li>`).join('');
  return items;
}
function openPalette() { $('palette').hidden = false; $('cmd').value = ''; pi = 0; drawPalette(); $('cmd').focus(); }
function closePalette() { $('palette').hidden = true; }
document.addEventListener('keydown', async (e) => {
  if ($('shelf').open || reports.isOpen || gate.isOpen || intro.isOpen || site.isOpen) return; // these close themselves
  if (e.key === 'Escape' && !$('whoMenu').hidden) return closeMenu(true);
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
  } catch { if (!app.pack) { app.note = vi('chưa đọc lại được DCFrame'); render(); } } finally { refreshing = false; }
}
// Sign-in: only where a sign-in server stands behind the page. The rest of the page does not know where a package came from.
/** Shows a project as this person (or the role they look as) is given it. Throws with a message for the reader; the screen then stays as it was. It is not kept on this device: who may see it is the server's to say each time. */
async function openProject(id, keep = false) {
  const spot = keep ? { story: app.story, code: beamsOf()[app.sel]?.Code, win: app.win?.isOpen } : null, as = account.as;
  const p = (await projects()).find((x) => x.id === id); if (!p) throw new Error(vi('Dự án không còn được chia sẻ cho bạn.'));
  const { parts, version, ...told } = await projectPackages(id), read = async () => join(await Promise.all(parts.map(async (x) => ({ n: x.n, stands: x.stands, issued: x.issuedUtc && new Date(x.issuedUtc), pack: await openPackage(x.blob, p.name, { version: x.n, issuedUtc: x.issuedUtc, kinds: told.kinds, ...(told.name && { name: told.name }) }) }))));
  if (!await showPack(read)) throw new Error(vi('Không mở được gói của dự án này. Báo kỹ sư phụ trách đăng lại.'));
  const watched = app.project?.id === id && app.project.as === as; app.project = { id, name: p.name, manages: p.manages, as }; if (!watched) reports.reset(); render();
  if (spot?.story && (app.ws.Stories || []).some((s) => s.Name === spot.story && isFilled(s))) { await loadStory(spot.story); const i = beamsOf().findIndex((b) => b.Code === spot.code); app.sel = i < 0 ? null : i; render(); if (spot.win) await openBeam(); }
  if (!watched) watchProject(id, serverTold, () => leave(vi('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'), true)); try { sessionStorage.setItem('dcviet-project', JSON.stringify({ id })); } catch { /* the list is shown again after a reload */ }
}
/** Leaves the project for good: the page starts again, so that nothing of it stays in memory, and says why. stay: at the same address, to come back to it after signing in. */
function leave(why = '', stay = false) { watchProject(null); try { sessionStorage.removeItem('dcviet-project'); if (why) sessionStorage.setItem('dcviet-why', why); } catch { /* it starts again without a word */ } if (!stay) history.replaceState(null, '', location.pathname + location.search); location.reload(); }
/** The server has another version, or another right, for the project on the screen: shown in place, on the same story and beam. */
async function serverTold({ role, version, parts = [], kinds = null, reports: news = null }) {
  const open = app.project, now = app.pack?.access; if (!open || !now) return;
  if (!role) return leave(vi('Dự án này không còn được chia sẻ cho bạn.')); if (!version) return leave(vi('Hiện chưa có bản nào của dự án này để bạn xem.'));
  reports.told(news);
  const had = app.pack.parts || [now.version], fresh = parts.filter((n) => !had.includes(n)), moved = !!kinds && kinds.join() !== (now.kinds || []).join(); if (role === now.role && !moved && !fresh.length && parts.length === had.length) return;
  try { await openProject(open.id, true); say(role !== now.role ? vi`Quyền của bạn vừa đổi: ${app.pack.access.name}.` : moved ? vi`Quyền xem vừa đổi: ${seenKinds().join(', ')}.` : fresh.length && version >= now.version ? vi`Có bản ${fresh.join(', ')}: trang vừa cập nhật.` : vi`Bản ${had.filter((n) => !parts.includes(n)).join(', ')} đã được thu hồi hoặc xóa: trang vừa cập nhật.`); } catch (e) { say(e.message); }
}

// ---- The pages and their addresses (nav.js). A link changes the address and the address brings up the page, so the back button of the browser works, and an address can be sent to a colleague. ----
/** The project on the screen, when it is there as the person now looks at it. */
const openNow = () => (app.project && app.project.as === account.as ? app.project : null);
let turning = 0; const PAGE_OF_SITE = SITE_PAGES;
/** The name on the tab of the browser: of the page in front, else of the project. */
function entitle() { const w = app.ws || {}; setBehind(account.state === 'none' && (app.pack || (app.ws && !app.demo))); document.title = site.isOpen ? site.title : gate.isOpen ? gate.title : intro.isOpen ? vi('DCFrame · Môi trường thiết kế kết cấu cho kỹ sư và AI') : (w.ProjectName || vi('Tổng quan')) + ' · DCFrame'; }
/** Writes the address of what is on the screen; while a page is being brought up from its address, in place of that address. */
function at(address) { if (location.hash !== address) history[turning ? 'replaceState' : 'pushState'](null, '', address); entitle(); }
const clear = () => {
  if (intro.isOpen || gate.isOpen || site.isOpen) { const v = document.createElement('div'); v.className = 'veil paper'; document.body.append(v); setTimeout(() => v.remove(), 600); } // the paper goes softly, not at a stroke
  if (intro.isOpen) intro.close(); if (gate.isOpen) gate.close(); site.close(); closeMenu();
};
async function go(hash, why = '') {
  const { page, id } = readAddress(hash); turning++; closeMenu();
  try {
    if (PAGE_OF_SITE.includes(page)) { site.open(page); if (intro.isOpen) intro.close(); if (gate.isOpen) gate.close(); return; }
    if (page === 'home') { if (intro.isOpen) return; front(); if (gate.isOpen) gate.close(); site.close(); return; }
    if (page === 'view' && account.state !== 'none' && !app.pack && !app.demo) await showSample(); // with an account but nothing opened yet: the made-up building
    if (page === 'sample') { if (!app.demo) await showSample(); return clear(); }
    if (page === 'view' && (app.pack || app.demo)) return clear();
    site.close();
    if (account.state === 'none') { if (page === 'signIn') { gate.signIn('', !!(app.pack || app.demo)); if (intro.isOpen) intro.close(); } else clear(); return; }
    if (account.state === 'out') { gate.signIn(why, !!app.pack, page === 'leave' ? vi('Đăng nhập để xóa tài khoản.') : undefined); if (intro.isOpen) intro.close(); return; } // the address asked for stays: signing in leads there
    if (page === 'manage') { if (!await gate.manage(id) && account.state === 'in') at(PROJECTS); } else if (page === 'password') gate.password(); else if (page === 'leave') gate.leave();
    else if (page === 'project') {
      if (openNow()?.id === id) return clear();
      try { await openProject(id); clear(); } catch (e) { if (account.state === 'out') gate.signIn(vi('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.')); else { await gate.projects(false, e.message); at(PROJECTS); } }
    } else { await gate.projects(!!openNow(), why); at(PROJECTS); }
    if (gate.isOpen && intro.isOpen) intro.close();
  } finally { turning--; entitle(); }
}
/** Somebody who runs the projects looks at the pages as another role: the page in front is brought up again as that role has it. */
async function lookAs(role) {
  seeAs(role); drawWho(); if (gate.isOpen || !app.project) return go(readAddress(location.hash).page === 'manage' && account.as ? PROJECTS : location.hash);
  try { await openProject(app.project.id, true); say(account.as ? vi`Đang xem đúng như ${app.pack.access.name} nhận được.` : vi`Đã trở lại quyền ${LEAD}.`); }
  catch (e) { if (account.state === 'out') return leave(vi('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'), true); await gate.projects(false, `${account.user.roles.find((r) => r.id === account.as)?.name || LEAD}: ${e.message}`); at(PROJECTS); }
}
document.addEventListener('change', (e) => { if (e.target.matches?.('[data-as]')) lookAs(e.target.value); });
const site = createSite($('site'), { open: openNow });
const reports = createReports($('reports'), $('bell'), { project: openNow, picked: pickedElement, show: showReported, say, changed: () => { if (app.ws) { renderBeam(); if (app.view === 'map') refreshPlan(); } } });
const gate = createGate($('gate'), {
  project: openProject, open: openNow, at, file: () => $('packFile').click(), left: (why) => leave(why),
  signedIn: () => go(['project', 'manage', 'password', 'leave'].includes(readAddress(location.hash).page) ? location.hash : PROJECTS),
});
// The opening page (spec WST): the way in for somebody who has nothing to look at yet.
const intro = createIntro($('intro'));
function front() {
  const open = openNow(), about = { text: vi('Giới thiệu DCFrame'), run: () => { location.hash = ABOUT; } }, to = (text, address) => ({ text, run: () => { location.hash = address; } });
  intro.open(account.state === 'out' ? [to(vi('Đăng nhập'), SIGN_IN), about] : account.state === 'in' ? [to(vi('Dự án'), PROJECTS), ...(open ? [to(vi('Trở lại ') + open.name, projectAt(open.id))] : [])] : [app.demo ? { text: vi('Xem dự án mẫu'), run: () => { app.view = '3d'; render(); location.hash = SAMPLE; } } : to(vi('Quay lại trang xem'), VIEW), about], open);
  at(HOME);
}
/** The round button of the person signed in (the first letter of the given name) opens the menu to the other pages; signed out, it is the way to the sign-in screen. */
function drawWho() {
  const el = $('who'), name = account.user?.name || account.user?.email || '', role = $('roleHost'), html = roleChooser(); el.hidden = account.state === 'none'; el.classList.toggle('text', account.state === 'out'); $('crumb').hidden = account.state !== 'in';
  el.textContent = account.state === 'out' ? vi('Đăng nhập') : name.trim().split(/\s+/).pop().slice(0, 1).toUpperCase(); el.title = name ? name + vi(' · các trang, đăng xuất') : ''; if (name) el.setAttribute('aria-label', el.title); else el.removeAttribute('aria-label');
  if (role.dataset.of !== html) { role.innerHTML = html; role.dataset.of = html; role.hidden = !html; }
}
function closeMenu(back = false) { if ($('whoMenu').hidden) return; $('whoMenu').hidden = true; $('who').setAttribute('aria-expanded', 'false'); if (back) $('who').focus(); }
$('who').addEventListener('click', () => {
  if (account.state !== 'in') { location.hash = SIGN_IN; return; } const m = $('whoMenu'); if (!m.hidden) return closeMenu();
  m.innerHTML = personMenu(openNow()); m.hidden = false; $('who').setAttribute('aria-expanded', 'true'); const r = $('who').getBoundingClientRect(); m.style.top = r.bottom + 10 + 'px'; m.style.right = Math.max(8, document.documentElement.clientWidth - r.right) + 'px'; m.querySelector('a').focus({ preventScroll: true });
});
$('whoMenu').addEventListener('click', async (e) => { if (e.target.closest('a')) return closeMenu(); if (!e.target.closest('[data-out]')) return; try { await signOut(); leave(); } catch (x) { closeMenu(); say(x.message); } }); // still signed in: say so rather than look signed out
addEventListener('pointerdown', (e) => { if (!e.target.closest('#whoMenu,#who')) closeMenu(); });
addEventListener('scroll', () => closeMenu(), true);
/** What to show is decided: until then the console stays out of sight, so that it does not flash before a page in front of it. */
const settled = () => document.body.classList.remove('deciding');
async function start() {
  const { page } = readAddress(location.hash); turning++;
  try {
    if (isKept() || await askAccount() === 'none') { if (page === 'signIn') gate.signIn(); else if (PAGE_OF_SITE.includes(page)) site.open(page); await load(); if (page === 'sample' && !app.demo) await showSample(); if (page === 'home' || (app.demo && app.alone && !page)) front(); return; }
    app.alone = false; let why = ''; try { why = sessionStorage.getItem('dcviet-why') || ''; sessionStorage.removeItem('dcviet-why'); } catch { /* no word */ }
    const code = /^#moi=([\w-]+)$/.exec(location.hash)?.[1]; if (code) { history.replaceState(null, '', location.pathname); return await gate.invite(code); } // the code does not stay in the address bar
    if (account.state === 'out' && !page) return void (why ? gate.signIn(why) : front());
    let last = null; try { last = JSON.parse(sessionStorage.getItem('dcviet-project')); } catch { /* none */ }
    if (page || !last?.id) return await go(location.hash, why);
    try { await openProject(last.id); at(projectAt(last.id)); } catch { await go(PROJECTS, why); } // no longer shared, or the server is away: the list says
  } finally { turning--; entitle(); }
}
navMenu();
addEventListener('hashchange', () => { if (location.hash.startsWith('#moi=')) { if (account.state !== 'none') location.reload(); } else go(location.hash); });
// A view package: chosen from the button, or dropped anywhere on the page.
$('openPack').addEventListener('click', () => openShelf());
// The sheet of the packages kept here: open one, delete one, choose a file, install the page. With nothing to show in it, the button goes straight to the file.
async function openShelf(always = false) {
  const kept = app.alone === false ? [] : await shelf.all().catch(() => []), apple = isApple() && !isInstalled(), offline = await pageIsKept(), el = $('shelf');
  if (!always && !kept.length && !(app.alone && (install.possible || apple))) return $('packFile').click();
  const mb = (n) => (n / 1048576).toLocaleString(LOCALE, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' MB';
  el.innerHTML = vi`<div tabindex="-1" autofocus><header><b>Tệp đã mở trên máy này</b><button data-act="close" aria-label="Đóng">×</button></header>`
    + (kept.length ? `<ul>${kept.map((k, i) => vi`<li><button class="open" data-act="open" data-i="${i}"><b>${esc(k.project)}</b><span>xuất ${esc(when(new Date(k.built)))} · ${mb(k.bytes.byteLength)}</span></button><button class="del" data-act="del" data-i="${i}" aria-label="Xóa tệp ${esc(k.project)}">Xóa</button></li>`).join('')}</ul>` : vi('<p class="dim">Chưa có tệp nào.</p>'))
    + vi`<button class="main" data-act="file">Chọn tệp ${EXTENSION}</button>`
    + (install.possible ? vi('<button class="main alt" data-act="install">Cài lên máy như một app</button>') : '')
    + (apple ? vi('<p class="dim">Cài lên iPhone, iPad: mở trang này bằng Safari, bấm <b>Chia sẻ</b> › <b>Thêm vào MH chính</b>. App giữ tệp riêng với Safari: mở app rồi chọn lại tệp một lần.</p>') : '')
    + vi`<p class="dim">${offline ? vi('Trang đã sẵn sàng chạy khi mất mạng.') : vi('Trang chưa sẵn sàng chạy khi mất mạng.')} Tệp chỉ nằm trên máy này, không gửi đi đâu, không có mật khẩu: ai dùng máy này mở trang là xem được.</p></div>`;
  el.onclick = async (e) => {
    if (e.target === el) return el.close();
    const b = e.target.closest('[data-act]'), k = kept[b?.dataset.i]; if (!b) return;
    if (b.dataset.act === 'close') el.close();
    else if (b.dataset.act === 'file') $('packFile').click();
    else if (b.dataset.act === 'install') { await install.ask(); el.close(); }
    else if (b.dataset.act === 'open') await openChosen(new Blob([k.bytes]), k.name);
    else if (b.textContent !== vi('Xóa hẳn?')) { b.textContent = vi('Xóa hẳn?'); b.classList.add('sure'); } // the second press deletes
    else { await shelf.remove(k.key); if (app.pack && String(app.pack.projectId || app.pack.name) === k.key) { app.pack = null; forget(); app.story = null; await load(); } await openShelf(true); }
  };
  if (!el.open) el.showModal();
}
install.changed = () => { site.offer(); if ($('shelf').open) openShelf(true); };
$('packFile').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) await openChosen(f, f.name); });
addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); document.body.classList.add('dropping'); } });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', async (e) => { document.body.classList.remove('dropping'); const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault(); await openChosen(f, f.name); });

addEventListener('focus', refreshShown); document.addEventListener('visibilitychange', refreshShown);

addEventListener('pointermove', (e) => { document.documentElement.style.setProperty('--mx', e.clientX + 'px'); document.documentElement.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });
if (new URLSearchParams(location.search).has('demo')) { app.view = new URLSearchParams(location.search).get('view') === '3d' ? '3d' : 'map'; showSample().finally(settled); } else start().finally(settled);

