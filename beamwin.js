// The window that shows one beam closely: its 3D alone, its elevation with a cut line that is dragged along it, and the section at that line.
// Pure drawing of beam__rebar-model (frame: X from end I, Y to the right, Z up from the top face, mm). The section is the 3D model cut at one X: no bar is placed or counted here by any rule.
import { LOCALE, POINT, said, vi } from './lang.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { isPaper, tone } from './theme.js';
import { buildCage, join, setText, ROLES } from './cage3d.js';
import { cutAt, endOf, isTie, points, rampsOf, runsOf, sideOf, slopeText } from './steps.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (role) => '#' + (ROLES[role] || ROLES.ClosedTie).color.toString(16).padStart(6, '0');
const mm = (v) => Math.round(v).toLocaleString(LOCALE);
/** " (L/4)": the typical rule dcviet cut this bar or this zone by, when it says one. */
const ruleText = (s) => (s.CutRule ? ` (${s.CutRule})` : '');
const anchorText = (end, total, hook) => vi`neo đầu ${end} ${mm(total)} mm${hook > 0 ? vi` = ${mm(total - hook)} thẳng + ${mm(hook)} móc` : vi(' (thẳng)')}`;

/** The bars as dcviet's schedule has them: one block per mark, then Lan · Ll in force and the splices. */
function barData(line) {
  const marks = new Map(); for (const s of line.Sets || []) { const k = s.Mark + s.Role; if (!marks.has(k)) marks.set(k, { s, zones: [] }); if (isTie(s)) marks.get(k).zones.push(s); }
  const kg = (v) => v.toFixed(1).replace('.', POINT) + ' kg';
  const rows = [...marks.values()].map(({ s, zones }) => {
    const n = s.Count || (zones.length ? zones.reduce((a, z) => a + z.Shifts.length, 0) : s.Shifts.length), steps = [...new Set(zones.map((z) => z.Spacing).filter(Boolean))].map(Math.round);
    const ends = [['I', s.StartAnchorage, s.StartHook, line.StartSupport], ['J', s.EndAnchorage, s.EndHook, line.EndSupport]].map(([e, a, h, sup]) => {
      if (a == null) return ''; const L = line.StartSupport?.Face ?? Math.min(...(line.Concrete || []).map((c) => c.X0)), R = line.EndSupport?.Face ?? Math.max(...(line.Concrete || []).map((c) => c.X1)), v = e === 'I' ? s.StartX : s.EndX, stops = v > L + 1 && v < R - 1, odd = endOf(s, e, L, R);
      // A cut in the span is measured as the elevation shows it: from the end the bar comes from.
      const other = e === 'I' ? !(s.EndX < R - 1) : s.StartX > L + 1, cut = other ? vi`cách J ${mm(R - v)}` : vi`cách I ${mm(v - L)}`;
      return `<span><u>${e}</u>${a > 0 ? vi`neo ${mm(a)}${h > 0 ? vi` (móc ${mm(h)})` : ''}` : odd?.hook ? vi`bẻ tại bậc, ${cut}: đứng ${mm(odd.hook)}, kéo tiếp ${mm(odd.foot)}` : odd?.past ? vi`kéo qua mép gối ${mm(odd.past)}` : stops ? vi`cắt ${cut}${ruleText(s)}` : sup ? vi('tới mép gối') : vi('hết dầm, không neo')}</span>`;
    }).join('') + (isTie(s) ? '' : rampsOf(s).map((r) => vi`<span>xiên ${slopeText(r)} dài ${mm(Math.abs(r.b - r.a))}, ${r.rise < 0 ? vi('xuống') : vi('lên')} ${mm(Math.abs(r.rise))}</span>`).join(''));
    return `<div data-mark="${s.Mark}" style="--c:${hex(s.Role)}"><i></i><b>${s.Mark}</b><strong>${zones.length ? vi`${n} đai Ø${s.Diameter}${steps.length ? ' a' + steps.join('/') : ''}` : `${n}Ø${s.Diameter}`}</strong><em>${s.CutLength ? 'L ' + mm(s.CutLength) : ''}</em>${ends ? `<p>${ends}</p>` : ''}<small>${[ROLES[s.Role]?.vn, s.Layer ? vi('lớp ') + s.Layer : '', s.Weight != null ? kg(s.Weight) : '', s.Manual ? vi('chỉnh tay') : ''].filter(Boolean).join(' · ')}</small></div>`;
  });
  const total = [...marks.values()].reduce((a, { s }) => a + (s.Weight || 0), 0), laps = line.Laps || [];
  let foot = '';
  if (line.Lengths?.length) foot += '<table><tr><th>Ø</th><th>Lan</th><th>Ll ≤50 %</th><th>Ll 100 %</th></tr>' + line.Lengths.map((l) => `<tr><td>${l.Diameter}</td><td>${mm(l.Anchorage)}</td><td>${mm(l.Lap)}</td><td>${l.LapFull ? mm(l.LapFull) : ''}</td></tr>`).join('') + vi`</table><small>Neo và nối chồng, mm; % là phần thanh nối tại một chỗ. Theo ${esc([...new Set(line.Lengths.map((l) => l.Rule))].join(', '))}</small>`;
  if (line.Laps) foot += `<small>${line.LapProblem ? vi('Mối nối: ') + esc(said(line.LapProblem)) : laps.length ? vi`${laps.length} mối nối trên dầm${line.Chain ? vi(', chuỗi ') + esc(line.Chain) : ''}` : line.Chain ? vi('Không có mối nối trên dầm này, chuỗi ') + esc(line.Chain) : vi('Không có mối nối: dầm chưa thuộc chuỗi nhịp, không thanh nào dài hơn cây thép')}</small>`;
  if (total) foot += vi`<small>Tổng thép ${kg(total)}</small>`;
  return rows.join('') + (foot ? `<footer>${foot}</footer>` : '');
}

/** Z of a long bar at X: where it steps with the beam, the height differs along it. */
function heightAt(s, x) { const p = points(s); for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; if (b[0] - a[0] > 1e-6 && x >= a[0] && x <= b[0]) return a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0]); } return p[Math.floor(p.length / 2)][2]; }

export function createBeamWindow(host, { onClose, onStep }) {
  host.innerHTML = vi`<div class="bw" role="dialog" aria-label="Xem kỹ dầm">
    <header><button data-step="-1" title="Dầm trước trong trục">‹</button><div class="bw-t"><b></b><span></span></div><button data-step="1" title="Dầm sau trong trục">›</button><span class="grow"></span><div class="bw-sw"></div><button data-close title="Đóng (Esc)">✕</button></header>
    <section class="bw-el"><h4>Mặt đứng <i></i></h4><div></div></section>
    <section class="bw-3d"><h4>3D</h4></section>
    <section class="bw-cut"><h4>Mặt cắt <i></i></h4><div class="bw-go"><button data-at="0.1667">Trái</button><button data-at="0.5">Giữa</button><button data-at="0.8333">Phải</button></div><div class="bw-svg"></div></section>
    <section class="bw-list"><h4>Thanh thép</h4><div class="bardata"></div></section></div>`;
  const q = (s) => host.querySelector(s), elHost = q('.bw-el>div'), cutHost = q('.bw-svg'), stage = q('.bw-3d'), tip = document.getElementById('tip');
  let line = null, curve = null, bent = false, x = 0, // curve: the arc of a curved beam (its run in curves.js), bent: drawn along it in 3D; the elevation is always laid out straight
      range = [0, 1], reach = [0, 1], // range: the concrete (X, Z, width); reach: X with the bars that run into the supports
     show = {}, lit = null, el = null, cage = null, plane = null, raf = 0;

  // ---- 3D of the beam alone ----
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { renderer = { domElement: document.createElement('canvas'), setPixelRatio() {}, setSize() {}, render() {} }; q('.bw-3d h4').textContent = vi('3D: trình duyệt này không vẽ được'); } // the elevation and the cuts do not need it (WST-R56)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.02, 200), controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 0.3;
  const sky = new THREE.HemisphereLight(0xcfe0ff, 0x182030, 1.3); scene.add(sky); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 8, 6); scene.add(sun);
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  const drop = (o) => { o.traverse((m) => { m.geometry?.dispose?.(); m.material?.dispose?.(); m.isInstancedMesh && m.dispose(); }); scene.remove(o); };
  function build() {
    if (cage) { drop(cage.group); drop(plane); }
    sky.color.setHex(isPaper() ? 0xffffff : 0xcfe0ff); sky.groundColor.setHex(isPaper() ? 0xa9bfe3 : 0x182030); sky.intensity = isPaper() ? 2 : 2.2; // on paper the bars keep their own colour
    cage = buildCage(line, bent ? curve : null); scene.add(cage.group);
    const h = (range[3] - range[2]) * 0.001 + 0.16, b = range[4] * 0.001 + 0.16;
    plane = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: tone(0x7df3ff), transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); plane.rotation.y = Math.PI / 2; plane.renderOrder = 3;
    plane.add(new THREE.LineSegments(new THREE.EdgesGeometry(plane.geometry), new THREE.LineBasicMaterial({ color: tone(0x7df3ff) }))); scene.add(plane);
  }
  function frame() {
    // Back away until the eight corners of the beam, bars in the supports included, are inside the picture.
    const mid = (range[0] + range[1]) / 2, a = (reach[0] - mid) * 0.001, b = (reach[1] - mid) * 0.001, h = (range[3] - range[2]) * 0.0005, w = range[4] * 0.0005, eye = new THREE.Vector3(-0.42, 0.38, 0.86).normalize(), v = new THREE.Vector3();
    const at = new THREE.Vector3((a + b) / 2, 0, 0); let d = 0.8, ends = [a, b].flatMap((X) => [-h, h].flatMap((Y) => [-w, w].map((Z) => [X, Y, Z])));
    if (bent && curve) { const box = new THREE.Box3().setFromObject(cage.group); box.getCenter(at); ends = [box.min.x, box.max.x].flatMap((X) => [box.min.y, box.max.y].flatMap((Y) => [box.min.z, box.max.z].map((Z) => [X, Y, Z]))); }
    for (; d < 150; d *= 1.04) {
      camera.position.copy(eye).multiplyScalar(d).add(at); camera.lookAt(at); camera.updateMatrixWorld();
      if (ends.every((p) => { v.set(...p).project(camera); return v.z < 1 && Math.abs(v.x) < 0.93 && Math.abs(v.y) < 0.82; })) break;
    }
    controls.target.copy(at); controls.update();
  }
  function resize() { const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const loop = () => { controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
  const say = (text, e) => { tip.hidden = !text; if (!text) return; tip.textContent = text; tip.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)) + 'px'; tip.style.top = e.clientY + 12 + 'px'; };
  function bar3d(e) {
    const r = renderer.domElement.getBoundingClientRect(); pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(pt, camera);
    return ray.intersectObjects(cage.bars.filter((b) => b.visible), false)[0]?.object.userData.set || null;
  }
  const point = (e) => { if (e.type === 'pointermove' && e.buttons) return; const s = bar3d(e); light(s?.Mark ?? null); say(s && setText(s), e); };
  renderer.domElement.addEventListener('pointermove', point); renderer.domElement.addEventListener('pointerup', point);

  // ---- elevation ----
  /** The dimensions of the bars of one face: [{ layer, items: [{ a, b, t, tip, m, lap }] }], nearest row first. Every number is dcviet's (anchorage, hook, lap) or the distance between two of its places. */
  function barDims(role) {
    const once = new Set(), rows = new Map(), L = line.StartSupport?.Face ?? range[0], R = line.EndSupport?.Face ?? range[1];
    const add = (layer, d) => { if (d.b - d.a < 1) return; if (!rows.has(layer)) rows.set(layer, []); const r = rows.get(layer), same = r.find((o) => Math.abs(o.a - d.a) < 1 && Math.abs(o.b - d.b) < 1); if (!same) r.push(d); };
    for (const s of line.Sets || []) {
      if (s.Role !== role || s.StartX == null) continue;
      const name = `SH${s.Mark} ${s.Count || s.Shifts.length}Ø${s.Diameter}`;
      if (s.StartAnchorage > 0) add(s.Layer, { a: s.StartX, b: L, t: mm(L - s.StartX), m: s.Mark, tip: name + ' · ' + anchorText('I', s.StartAnchorage, s.StartHook) });
      if (s.EndAnchorage > 0) add(s.Layer, { a: R, b: s.EndX, t: mm(s.EndX - R), m: s.Mark, tip: name + ' · ' + anchorText('J', s.EndAnchorage, s.EndHook) });
      for (const e of ['I', 'J']) {
        const odd = endOf(s, e, L, R), key = odd && e + (odd.hook ? vi('bẻ') + Math.round(odd.foot) : Math.round(odd.past)); if (!odd || once.has(key)) continue; once.add(key); // the layers are bent alike: said once, the list has every bar
        if (odd.hook) add(s.Layer, { a: Math.min(odd.x, odd.tip), b: Math.max(odd.x, odd.tip), t: mm(odd.foot), m: s.Mark, tip: vi`${name} · bẻ tại bậc: đứng ${mm(odd.hook)} mm, kéo tiếp ${mm(odd.foot)} mm` });
        else add(s.Layer, { a: e === 'I' ? s.StartX : R, b: e === 'I' ? L : s.EndX, t: mm(odd.past), m: s.Mark, tip: vi`${name} · kéo qua mép gối ${e} ${mm(odd.past)} mm` });
      }
      for (const r of rampsOf(s)) {
        const [a, b] = [Math.min(r.a, r.b), Math.max(r.a, r.b)], key = vi('xiên') + Math.round((b - a) / 10) + Math.round((a + b) / 400); if (once.has(key)) continue; once.add(key);
        add(s.Layer, { a, b, t: `${mm(b - a)} (${slopeText(r)})`, m: s.Mark, tip: vi`${name} · uốn xiên ${slopeText(r)} qua bậc: dài ${mm(b - a)} mm, ${r.rise < 0 ? vi('xuống') : vi('lên')} ${mm(Math.abs(r.rise))} mm` });
      }
      // An additional bar that stops in the span: how far it runs from the face of its support, or where it lies when it touches neither.
      const from = s.StartX > L + 1, to = s.EndX < R - 1;
      if (to && !from) add(s.Layer, { a: L, b: s.EndX, t: mm(s.EndX - L) + ruleText(s), m: s.Mark, tip: name + vi(' · dừng cách mép gối I ') + mm(s.EndX - L) + ' mm' + ruleText(s) });
      if (from && !to) add(s.Layer, { a: s.StartX, b: R, t: mm(R - s.StartX) + ruleText(s), m: s.Mark, tip: name + vi(' · bắt đầu cách mép gối J ') + mm(R - s.StartX) + ' mm' + ruleText(s) });
      if (from && to) { add(s.Layer, { a: L, b: s.StartX, t: mm(s.StartX - L) + ruleText(s), m: s.Mark, tip: name + vi(' · bắt đầu cách mép gối I ') + mm(s.StartX - L) + ' mm' + ruleText(s) }); add(s.Layer, { a: s.EndX, b: R, t: mm(R - s.EndX) + ruleText(s), m: s.Mark, tip: name + vi(' · dừng cách mép gối J ') + mm(R - s.EndX) + ' mm' + ruleText(s) }); }
    }
    for (const l of (line.Laps || []).filter((v) => v.Role === role)) {
      const s = (line.Sets || []).find((v) => v.Role === role && v.Layer === l.Layer && Math.abs(v.Diameter - l.Diameter) < 0.05);
      if (!rows.has('lap')) rows.set('lap', []);
      rows.get('lap').push({ a: l.X0, b: l.X1, t: (l.NeedsEngineer ? '(!) ' : '') + vi('nối ') + mm(l.X1 - l.X0), m: s?.Mark ?? 0, lap: l, tip: vi`nối chồng ${l.Count}Ø${l.Diameter} lớp ${l.Layer} · Ll ${mm(l.X1 - l.X0)} mm · từ ${mm(l.X0)} đến ${mm(l.X1)} mm${l.NeedsEngineer ? vi(' · ngoài vùng được phép nối, cần kỹ sư xử lý') : ''}` });
    }
    return [...rows.entries()].sort((p, r) => (p[0] === 'lap' ? 99 : p[0]) - (r[0] === 'lap' ? 99 : r[0])).flatMap(([layer, items]) => {
      // Two bars of one layer cut at different places have dimensions over the same length: they take rows of their own, the shorter nearer the beam.
      const split = [];
      for (const d of [...items].sort((p, r) => (p.b - p.a) - (r.b - r.a))) {
        const free = split.find((row) => row.every((o) => d.a > o.b - 1 || d.b < o.a + 1));
        if (free) free.push(d); else split.push([d]);
      }
      return split.map((row) => ({ layer, items: row }));
    });
  }
  /** The L tails at one end: one column for each different tail of a face. */
  function hookDims(end) {
    const out = [];
    for (const s of line.Sets || []) {
      const h = s[end + 'Hook']; if (!(h > 0) || show[s.Role] === false || endOf(s, end === 'Start' ? 'I' : 'J', line.StartSupport?.Face ?? range[0], line.EndSupport?.Face ?? range[1])?.hook) continue; // a leg at a step stands there, not at the end of the beam
      const p = points(s), at = end === 'Start' ? 0 : p.length - 1, tipZ = p[at][2], sign = s.Role === 'Bottom' ? -1 : 1, x0 = p[at][0];
      if (out.some((o) => o.role === s.Role && Math.abs(o.h - h) < 1)) continue;
      out.push({ role: s.Role, m: s.Mark, h, x: x0, z0: tipZ, z1: tipZ + sign * h, tip: `SH${s.Mark} · ${anchorText(end === 'Start' ? 'I' : 'J', s[end + 'Anchorage'], h)}` });
    }
    return out.sort((p, r) => (p.role === 'Top' ? 0 : 1) - (r.role === 'Top' ? 0 : 1));
  }
  function elevation() {
    const W = Math.max(280, elHost.clientWidth), wide = W > 600, depth = range[3] - range[2], left = hookDims('Start'), right = hookDims('End');
    const tops = show.Top === false ? [] : barDims('Top'), lows = show.Bottom === false ? [] : barDims('Bottom'), step = 17;
    const padL = 22 + left.length * 17, padR = 22 + right.length * 17, sx = (W - padL - padR) / (reach[1] - reach[0]);
    // A long beam at one scale is a thin strip: the height may be drawn larger, and the title says by how much.
    const sy = Math.min(Math.max(sx, 96 / depth), sx * 6, 170 / depth), y0 = 14 + tops.length * step, yb = y0 + depth * sy, X = (v) => padL + (v - reach[0]) * sx, Z = (v) => y0 + (range[3] - v) * sy;
    q('.bw-el h4 i').textContent = `L = ${mm((line.Concrete || []).reduce((a, b) => a + b.X1 - b.X0, 0))} mm ${wide ? vi('giữa hai mép gối') : vi('thông thủy')}${sy / sx > 1.05 ? vi` · đứng ×${(sy / sx).toFixed(1).replace('.', POINT)}` : ''}`;
    // Where each number of a row stands: in its dimension when it fits, else on the side that is free, the outer one first; with no room at all it is written small on its own dimension.
    const settle = (items) => {
      const taken = [], wide = (d) => d.t.length * 6.6, room = (d) => X(d.b) - X(d.a) - wide(d) - 6;
      for (const d of [...items].sort((p, r) => room(r) - room(p))) {
        const a = X(d.a), b = X(d.b), w = wide(d), mid = (a + b) / 2, sides = mid < W / 2 ? [a - 5 - w, b + 5] : [b + 5, a - 5 - w];
        // Beside its own dimension, never over that of another: there it would be read as the other one.
        const clear = sides.filter((v) => items.every((o) => o === d || v >= X(o.b) - 1 || v + w <= X(o.a) + 1));
        const at = [...(room(d) > 0 ? [mid - w / 2] : []), ...clear].find((v) => v >= 1 && v + w <= W - 1 && taken.every(([p, q]) => v >= q + 4 || v + w <= p - 4));
        d.small = at == null; d.at = at ?? mid - d.t.length * 2.4; taken.push([d.at, d.at + (d.small ? d.t.length * 4.8 : w)]);
      }
      return items;
    };
    const dim = (d, y, color) => {
      const a = X(d.a), b = X(d.b), x = d.at;
      return `<g class="rb" data-m="${d.m}" data-t="${esc(d.tip)}"><path d="M${a} ${y - 4}v8M${a} ${y}H${b}M${b} ${y - 4}v8" class="dimn" style="stroke:${color}"/><path d="M${a - 2} ${y + 2}l4 -4M${b - 2} ${y + 2}l4 -4" class="slash" style="stroke:${color}"/><path d="M${a} ${y}H${b}" class="grab"/>`
        + `<text x="${x}" y="${y - 3}" style="fill:${color}${d.small ? ';font-size:8px' : ''}">${d.t}</text></g>`;
    };
    let g = '';
    // The supports the anchorage goes into: dashed, as wide as the detailing took them.
    for (const [s, sign] of [[line.StartSupport, -1], [line.EndSupport, 1]]) {
      if (!s) continue;
      const far = s.Width ? s.Face + sign * s.Width : sign < 0 ? reach[0] : reach[1], a = Math.max(2, X(Math.min(s.Face, far))), b = Math.min(W - 2, X(Math.max(s.Face, far))); if (b - a < 2) continue;
      g += `<path d="M${a} ${y0 - 6}V${yb + 8}M${b} ${y0 - 6}V${yb + 8}" class="sup"/><rect x="${a}" y="${y0 - 6}" width="${b - a}" height="${yb - y0 + 14}" class="supb" data-t="${esc(vi`Gối ${sign < 0 ? 'I' : 'J'}${s.Width ? vi(' rộng ') + mm(s.Width) + ' mm' : vi(', chưa biết bề rộng')}${s.Continuous ? vi(' · gối liên tục, thép neo thẳng sang nhịp kề') : ''}`)}"/>`;
    }
    for (const run of runsOf(line.Concrete || [])) {
      g += `<path d="M${sideOf(run).map(([v, z]) => X(v).toFixed(1) + ' ' + Z(z).toFixed(1)).join('L')}Z" class="con"/>`;
      // How far a face steps, written in the corner the step leaves free.
      run.slice(1).forEach((b, i) => { const a = run[i]; for (const [k, face] of [['Z1', vi('trên')], ['Z0', vi('dưới')]]) { const d = b[k] - a[k]; if (Math.abs(d) < 1) continue; const right = k === 'Z1' ? d < 0 : d > 0, y = k === 'Z1' ? Z(Math.min(a[k], b[k])) - 2 : Z(Math.max(a[k], b[k])) + 9; g += `<text x="${X(b.X0) + (right ? 4 : -4)}" y="${y}" text-anchor="${right ? 'start' : 'end'}" style="font-size:9px" data-t="${esc(vi`Bậc mặt ${face} ${mm(Math.abs(d))} mm, cách đầu I ${mm(b.X0)} mm`)}">${mm(Math.abs(d))}</text>`; } });
    }
    for (const pass of [true, false]) for (const s of line.Sets || []) {
      if (isTie(s) !== pass || show[s.Role] === false) continue;
      const p = points(s), zs = p.map((v) => v[2]), w = Math.max(pass ? 1 : 1.8, s.Diameter * sx);
      const d = pass ? s.Shifts.map((v) => `M${X(p[0][0] + v).toFixed(1)} ${Z(Math.max(...zs)).toFixed(1)}V${Z(Math.min(...zs)).toFixed(1)}`).join('') : 'M' + p.map((v) => X(v[0]).toFixed(1) + ' ' + Z(v[2]).toFixed(1)).join('L');
      g += `<path d="${d}" stroke="${hex(s.Role)}" stroke-width="${w.toFixed(1)}" class="rb${pass ? ' thin' : ''}" data-m="${s.Mark}"/><path d="${d}" class="hit" data-m="${s.Mark}" data-t="${esc(setText(s))}"/>`;
    }
    // Laps: a light band on the bar, its length in the row of dimensions.
    for (const l of line.Laps || []) {
      const s = (line.Sets || []).find((v) => v.Role === l.Role && v.Layer === l.Layer && Math.abs(v.Diameter - l.Diameter) < 0.05); if (!s || show[l.Role] === false) continue;
      const y = Z(heightAt(s, (l.X0 + l.X1) / 2)), a = X(Math.max(l.X0, reach[0])), b = X(Math.min(l.X1, reach[1]));
      g += `<rect x="${a}" y="${y - 5}" width="${Math.max(1, b - a)}" height="10" rx="3" class="lapb${l.NeedsEngineer ? ' warn' : ''}"/>`;
    }
    tops.forEach((r, i) => { for (const d of settle(r.items)) g += dim(d, y0 - 9 - i * step, d.lap?.NeedsEngineer ? tone('#ffcf5a') : hex('Top')); });
    lows.forEach((r, i) => { for (const d of settle(r.items)) g += dim(d, yb + 20 + i * step, d.lap?.NeedsEngineer ? tone('#ffcf5a') : hex('Bottom')); });
    for (const [list, sign] of [[left, -1], [right, 1]]) {
      const edge = sign < 0 ? X(reach[0]) - 6 : X(reach[1]) + 6;
      list.forEach((h, i) => {
        const x = edge + sign * (6 + i * 17), a = Z(h.z0), b = Z(h.z1), m = (a + b) / 2;
        g += `<g class="rb" data-m="${h.m}" data-t="${esc(h.tip)}"><path d="M${x - 4} ${a}h8M${x} ${a}V${b}M${x - 4} ${b}h8" class="dimn" style="stroke:${hex(h.role)}"/><path d="M${x} ${a}V${b}" class="grab"/><text transform="translate(${x - 3} ${m}) rotate(-90)" text-anchor="middle" style="fill:${hex(h.role)}">${mm(h.h)}</text></g>`;
      });
    }
    // The zones of stirrups under the beam, once per zone (its nested ties share the places).
    // With the bounds of its zone a set is measured from the face of the support, as on a sheet of dcviet: the length and its rule over the line, the stirrups under it.
    const seen = new Set(), base = yb + 24 + lows.length * step, zones = (line.Sets || []).filter((v) => v.Role === 'ClosedTie' && v.ZoneStart != null && v.ZoneEnd != null), Z0 = Math.min(...zones.map((v) => v.ZoneStart)), Z1 = Math.max(...zones.map((v) => v.ZoneEnd));
    if (show.ClosedTie !== false) for (const s of (line.Sets || []).filter((v) => v.Role === 'ClosedTie')) {
      const zone = s.ZoneStart != null && s.ZoneEnd != null, a = !zone ? s.Path[0] : s.ZoneStart === Z0 ? line.StartSupport?.Face ?? Z0 : s.ZoneStart, b = !zone ? a + s.Shifts[s.Shifts.length - 1] : s.ZoneEnd === Z1 ? line.EndSupport?.Face ?? Z1 : s.ZoneEnd, k = Math.round(a / 60); if (seen.has(k)) continue; seen.add(k);
      // A zone over a step of the beam is in two sets, one for each height of the stirrup; ties nested at one station stand elsewhere across the beam and are not counted twice.
      const across = (v) => points(v).map((p) => p[1]), same = (v) => Math.abs(Math.min(...across(v)) - Math.min(...across(s))) < 1 && Math.abs(Math.max(...across(v)) - Math.max(...across(s))) < 1;
      const many = zone ? zones.filter((v) => v.ZoneStart === s.ZoneStart && v.ZoneEnd === s.ZoneEnd && same(v)).reduce((sum, v) => sum + v.Shifts.length, 0) : s.Shifts.length;
      const t = `${many}Ø${s.Diameter}${s.Spacing ? '-a' + Math.round(s.Spacing) : ''}`;
      const first = (list) => list.find((v) => (b - a) * sx > v.length * 6.6 - 4), long = zone && first([mm(b - a) + ruleText(s), mm(b - a), s.CutRule || '', '']);
      g += `<path d="M${X(a)} ${base - 4}v8M${X(a)} ${base}H${X(b)}M${X(b)} ${base - 4}v8" class="dimn"/>${zone ? `<path d="M${X(a) - 2} ${base + 2}l4 -4M${X(b) - 2} ${base + 2}l4 -4" class="slash"/>` : ''}`;
      if (long) g += `<text x="${(X(a) + X(b)) / 2}" y="${base - 3}" text-anchor="middle">${esc(long)}</text>`;
      const fit = [t, s.Spacing ? 'a' + Math.round(s.Spacing) : '', ''].find((v) => (b - a) * sx > v.length * 6.6 - 4); if (fit) g += `<text x="${(X(a) + X(b)) / 2}" y="${base + 14}" text-anchor="middle">${fit}</text>`;
    }
    const H = base + 20;
    elHost.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}<g class="cutline"><path d="M0 ${y0 - 8}V${yb + 10}"/><circle cy="${y0 - 8}" r="5"/></g></svg>`;
    el = { X, back: (px) => reach[0] + (px - padL) / sx, svg: elHost.firstChild }; place();
  }
  elHost.addEventListener('pointerdown', (e) => { elHost.setPointerCapture(e.pointerId); drag(e); });
  elHost.addEventListener('pointermove', (e) => { if (e.buttons) return drag(e); const m = e.target.closest?.('[data-t]'); light(m?.dataset.m ? Number(m.dataset.m) : null); say(m?.dataset.t, e); });
  elHost.addEventListener('pointerleave', () => { light(null); say(null); });
  const drag = (e) => { const r = el.svg.getBoundingClientRect(); say(null); cut(el.back(e.clientX - r.left)); };

  // ---- section, in the manner of the sheets of dcviet (spec beam-drawing-style.md DST-R45…R49, R63, R64) ----
  function section() {
    const c = cutAt(line, x), W = Math.max(240, cutHost.clientWidth), H = Math.max(230, innerWidth > 1100 ? cutHost.clientHeight : 360), BR = 10, PITCH = 2 * BR + 3;
    const box = c.box || { Y0: -range[4] / 2, Y1: range[4] / 2, Z0: range[2], Z1: range[3] }, b = box.Y1 - box.Y0, h = box.Z1 - box.Z0;
    const k = Math.min((W - 30 - 118) / b, (H - 74) / h), ox = 30, oy = 26, Y = (v) => ox + (v - box.Y0) * k, Z = (v) => oy + (box.Z1 - v) * k, yb = oy + h * k, side = ox + b * k;
    q('.bw-cut h4 i').textContent = vi`cách đầu I ${mm(x)} mm${c.box ? '' : vi(' · trong gối')}`;
    let g = `<rect x="${ox}" y="${oy}" width="${b * k}" height="${h * k}" class="con${c.box ? '' : ' out'}"/>`;
    if (c.box) for (const { s, outline } of c.ties) if (show[s.Role] !== false) g += `<path d="M${outline.map((p) => Y(p[0]).toFixed(1) + ' ' + Z(p[1]).toFixed(1)).join('L')}" stroke="${hex(s.Role)}" stroke-width="${Math.max(1.4, s.Diameter * k).toFixed(1)}" class="rb" data-m="${s.Mark}" data-t="${esc(setText(s))}"/>`;
    const notes = [], bars = c.bars.filter((r) => show[r.s.Role] !== false).map((r) => ({ ...r, xs: [...r.y].sort((p, v) => p - v).map(Y), cy: Z(r.z), rr: Math.max(2.4, (r.s.Diameter / 2) * k) }));
    for (const r of bars) g += r.xs.map((v) => `<circle cx="${v.toFixed(1)}" cy="${r.cy.toFixed(1)}" r="${r.rr.toFixed(1)}" style="fill:${hex(r.s.Role)}" class="rb" data-m="${r.s.Mark}" data-t="${esc(setText(r.s))}"/>`).join('');
    // Each group: a line along its bars with a short leg to each of them. The first group of the outer layer has its line outside the face, the others inside, on the side away from the face.
    for (const role of ['Top', 'Bottom']) {
      const up = role === 'Top' ? -1 : 1, used = new Map();
      for (const r of bars.filter((v) => v.s.Role === role).sort((p, v) => p.s.Layer - v.s.Layer || v.xs[v.xs.length - 1] - v.xs[0] - (p.xs[p.xs.length - 1] - p.xs[0]))) {
        const n = used.get(r.s.Layer) || 0; used.set(r.s.Layer, n + 1);
        const out = r.s.Layer <= 1 && n === 0, ly = out ? (role === 'Top' ? oy : yb) + up * 9 : r.cy - up * (r.rr + 5 + 5 * (r.s.Layer <= 1 ? n - 1 : n));
        notes.push({ y: ly, m: r.s.Mark, t: `${r.xs.length}Ø${r.s.Diameter}`, role, tip: setText(r.s), d: (tx) => `M${tx} ${ly}H${r.xs[0]}` + r.xs.map((v) => `M${v} ${ly}V${r.cy + (out ? up : -up) * r.rr}`).join('') });
      }
    }
    const sides = bars.filter((r) => r.s.Role === 'Side'); if (sides.length) { const r = sides.reduce((p, v) => (v.cy < p.cy ? v : p)), at = r.xs[r.xs.length - 1] + r.rr; notes.push({ y: r.cy, m: r.s.Mark, t: `${r.s.Count || sides.reduce((n, v) => n + v.xs.length, 0)}Ø${r.s.Diameter}`, role: 'Side', tip: setText(r.s), d: (tx) => `M${tx} ${r.cy}H${at}` }); }
    // Stirrup and C bar: a slash across the stroke.
    if (c.box) for (const role of ['ClosedTie', 'CrossTie']) {
      const all = c.ties.filter((v) => v.s.Role === role); if (!all.length || show[role] === false) continue;
      const v = all.reduce((p, n) => (Math.max(...n.outline.map((o) => o[0])) > Math.max(...p.outline.map((o) => o[0])) ? n : p)), at = Y(role === 'ClosedTie' ? Math.max(...v.outline.map((o) => o[0])) : v.outline[Math.floor(v.outline.length / 2)][0]), ly = oy + h * k * (role === 'ClosedTie' ? 0.42 : 0.55);
      notes.push({ y: ly, m: v.s.Mark, t: `Ø${v.s.Diameter}${v.s.Spacing ? ' a' + Math.round(v.s.Spacing) : ''}`, role, tip: setText(v.s), d: (tx) => `M${tx} ${ly}H${at}M${at - 4} ${ly + 4}l8 -8` });
    }
    // Bubbles in one column at the height of their lines; crowded ones move apart and an oblique stroke joins them to the line.
    notes.sort((p, r) => p.y - r.y); let last = -1e9; for (const n of notes) { n.at = Math.max(n.y, last + PITCH, BR + 2); last = n.at; }
    let next = H - BR - 4; for (const n of [...notes].reverse()) { n.at = Math.min(n.at, next); next = n.at - PITCH; }
    // Moving down only would pull a group of neighbours to one side: each run of touching bubbles is centred on its lines.
    for (let i = 0; i < notes.length;) { let j = i; while (j + 1 < notes.length && notes[j + 1].at - notes[j].at < PITCH + 0.5) j++; const run = notes.slice(i, j + 1), off = run.reduce((a, n) => a + n.y - n.at, 0) / run.length, lo = i ? notes[i - 1].at + PITCH : BR + 2, hi = j + 1 < notes.length ? notes[j + 1].at - PITCH : H - BR - 4, move = Math.max(lo - run[0].at, Math.min(hi - run[run.length - 1].at, off)); for (const n of run) n.at += move; i = j + 1; }
    const turn = side + 9, bx = side + 34;
    g += notes.map((n) => `<g class="rb" data-m="${n.m}" data-t="${esc(n.tip)}"><path d="M${bx - BR} ${n.at}L${turn} ${n.y}${n.d(turn)}" class="lead"/><circle cx="${bx}" cy="${n.at}" r="${BR}" class="bub" style="stroke:${hex(n.role)}"/><text x="${bx}" y="${n.at + 4}" text-anchor="middle">${n.m}</text><text x="${bx + BR + 5}" y="${n.at + 4}" style="fill:${hex(n.role)}">${n.t}</text></g>`).join('');
    // Width and height, one row each.
    const low = yb + 26, far = ox - 13;
    g += `<path d="M${ox} ${low - 5}v9M${ox} ${low}H${side}M${side} ${low - 5}v9M${far - 4} ${oy}h9M${far} ${oy}V${yb}M${far - 4} ${yb}h9" class="dimn"/><path d="M${ox - 3} ${low + 3}l6 -6M${side - 3} ${low + 3}l6 -6M${far - 3} ${oy + 3}l6 -6M${far - 3} ${yb + 3}l6 -6" class="slash"/><text x="${ox + (b * k) / 2}" y="${low + 13}" text-anchor="middle">${mm(b)}</text><text transform="translate(${far - 4} ${oy + (h * k) / 2}) rotate(-90)" text-anchor="middle">${mm(h)}</text>`;
    cutHost.innerHTML = `<svg width="${W}" height="${Math.ceil(yb + 46)}">${g}</svg>`; paint();
  }
  cutHost.addEventListener('pointermove', (e) => { const m = e.target.closest?.('[data-t]'); light(m ? Number(m.dataset.m) : null); say(m?.dataset.t, e); });
  cutHost.addEventListener('pointerleave', () => { light(null); say(null); });

  function place() {
    el?.svg.querySelector('.cutline').setAttribute('transform', `translate(${el.X(x)} 0)`);
    if (plane) { const p = cage.on(x); plane.position.set(p.x, 0, p.y); plane.rotation.y = Math.PI / 2 + p.turn; }
    const f = (x - range[0]) / (range[1] - range[0]); host.querySelectorAll('[data-at]').forEach((b) => b.classList.toggle('on', Math.abs(Number(b.dataset.at) - f) < 0.004));
  }
  let ask = 0;
  function cut(v) { x = Math.min(range[1], Math.max(range[0], v)); place(); cancelAnimationFrame(ask); ask = requestAnimationFrame(section); }
  /** One mark lit in every drawing of the window; null = none. */
  function light(mark) { if (mark === lit) return; lit = mark; paint(); }
  function paint() {
    host.querySelectorAll('.rb').forEach((n) => n.classList.toggle('dimmed', lit != null && Number(n.dataset.m) !== lit));
    host.querySelectorAll('.bw-list [data-mark]').forEach((n) => n.classList.toggle('on', Number(n.dataset.mark) === lit));
    for (const b of cage?.bars || []) b.material.emissiveIntensity = lit == null ? 0.42 : b.userData.set.Mark === lit ? 1.1 : 0.08;
  }
  function setShow(next) {
    show = { ...next }; if (!line) return;
    cage.concrete.visible = show.concrete === 'soft'; cage.edges.visible = show.concrete !== 'none'; for (const b of cage.bars) b.visible = show[b.userData.role] !== false;
    elevation(); section();
  }

  host.addEventListener('click', (e) => {
    if (e.target === host || e.target.closest('[data-close]')) return close();
    const st = e.target.closest('[data-step]'); if (st) return onStep?.(Number(st.dataset.step));
    const at = e.target.closest('[data-at]'); if (at) cut(range[0] + Number(at.dataset.at) * (range[1] - range[0]));
  });
  new ResizeObserver(() => { if (!host.hidden && line) { resize(); elevation(); section(); } }).observe(q('.bw'));
  let back = null; // the back button of an Android phone closes this window, not the app
  function close() { if (host.hidden) return; host.hidden = true; back?.destroy(); back = null; cancelAnimationFrame(raf); raf = 0; say(null); light(null); onClose?.(); }

  /** A curved beam along its arc or straight, as the switch says. */
  function setBent(on) { if (on === bent) return; bent = on; if (!line || !curve || host.hidden) return; build(); setShow(show); frame(); }

  return {
    get isOpen() { return !host.hidden; }, close, light, setShow, setBent,
    /** title, sub: texts; line: the bars; switches: html of the page; step: [has a beam before, after]; the cut stays at the same share of the length when only the beam is read again. curve: the arc of a curved beam or null, bent: whether 3D follows it. */
    open({ title, sub, line: next, switches, step, show: s, curve: arc = null, bent: along = false }) {
      const f = line && !host.hidden ? (x - range[0]) / (range[1] - range[0]) : 0.5;
      line = { ...next, Concrete: join(next.Concrete || []) }; curve = arc; bent = along; host.hidden = false;
      if (!back && 'CloseWatcher' in window && matchMedia('(pointer: coarse)').matches) { back = new CloseWatcher(); back.onclose = () => { back = null; close(); }; }
      const c = line.Concrete || [], span = c.length ? c : [{ X0: 0, X1: Math.max(...line.Sets.flatMap((v) => points(v).map((p) => p[0]))), Y0: -150, Y1: 150, Z0: -600, Z1: 0 }];
      range = [Math.min(...span.map((b) => b.X0)), Math.max(...span.map((b) => b.X1)), Math.min(...span.map((b) => b.Z0)), Math.max(...span.map((b) => b.Z1)), Math.max(...span.map((b) => b.Y1 - b.Y0))];
      const run = line.Sets.filter((v) => !isTie(v)).flatMap((v) => points(v).map((p) => p[0])); reach = [Math.min(range[0], ...run), Math.max(range[1], ...run)];
      const { StartSupport: a, EndSupport: b } = line; if (a?.Width) reach[0] = Math.min(reach[0], a.Face - Math.min(a.Width, 1200)); if (b?.Width) reach[1] = Math.max(reach[1], b.Face + Math.min(b.Width, 1200));
      x = range[0] + f * (range[1] - range[0]); lit = null;
      q('.bw-t b').textContent = title; q('.bw-t span').textContent = sub; q('.bw-list .bardata').innerHTML = barData(line); this.bar(switches);
      q('[data-step="-1"]').disabled = !step[0]; q('[data-step="1"]').disabled = !step[1];
      build(); setShow(s); resize(); frame(); if (!raf) loop();
    },
    bar(html) { q('.bw-sw').innerHTML = html; },
  };
}
