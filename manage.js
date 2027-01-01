// The manager's screen of one project: the versions published to the server, which of them is issued for construction, and who sees the project. Drawing and typing only.
import { LOCALE, vi } from './lang.js';
import { LEAD, versionsOf, readPacks, publishAsked, nameOf, toldOf, issueVersion, removeVersion, removeProject, peopleOf, setPerson, setView, removePerson, inviteAgain } from './account.js';
import { floorsOf, inShort, isShown, without } from './floors.js';
import { PROJECTS, esc, linkBox, projectAt } from './nav.js';
const time = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const STATE = [['passed', vi('đạt')], ['failed', vi('không đạt')], ['stale', vi('cần tính lại')], ['incomplete', vi('thiếu dữ liệu')], ['notcalculated', vi('chưa tính')]];
const count = (beams, kinds = STATE) => kinds.filter(([k]) => beams?.[k]).map(([k, t]) => `${beams[k]} ${t}`).join(', ');

/** Asks, in a box of the page, before packages that stand out are published: true to publish them too. list: [{ file, told: [sentence] }] */
export const askFirst = (box, list) => new Promise((answer) => {
  box.innerHTML = vi`<div class="ask" role="alertdialog" aria-label="Xem lại trước khi đăng">${list.map((x) => `<p><b>${esc(x.file)}</b></p><ul>${x.told.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`).join('')}<button type="button" class="go" data-yes="1">Vẫn đăng</button><button type="button" class="side wide" data-yes="">Không đăng ${list.length > 1 ? vi('các gói này') : vi('gói này')}</button></div>`;
  box.onclick = (e) => { const b = e.target.closest('[data-yes]'); if (!b) return; box.onclick = null; box.innerHTML = ''; answer(!!b.dataset.yes); }; box.scrollIntoView({ block: 'nearest' }); box.querySelector('[data-yes=""]').focus({ preventScroll: true });
});
/** Where the storeys of a version go when it is taken away: "L1, L2 về bản 1; L5 không còn". */
const movesOf = (list) => { const to = new Map(); for (const m of list) to.set(m.to, [...(to.get(m.to) || []), m.name]); return [...to].map(([n, names]) => inShort(names) + (n ? vi(' về bản ') + n : vi(' không còn'))).join('; '); };

/** gate: { host, frame(html), say(text, good), busy(button, text), expired(), gone(project) } */
export function createManage(gate) {
  const { host, say } = gate; let p = null, versions = [], team = { people: [], roles: [] };
  const options = (now) => team.roles.map((r) => `<option value="${esc(r.id)}"${r.id === now ? ' selected' : ''}>${esc(r.name)}</option>`).join('');
  const failed = (x, redraw) => { if (gate.expired()) return; redraw?.(); say(x.message); };

  async function open(project) {
    p = project; versions = []; team = { people: [], roles: [] };
    gate.frame(vi`<h1 id="gateTitle">Quản lý</h1><p class="dim of"><span>${esc(p.name)}</span><a href="${projectAt(p.id)}">Mở dự án</a></p><p class="gate-say" role="alert" hidden></p>
      <h2>Bản đã đăng</h2><div class="gate-list versions" aria-live="polite"><p class="dim">Đang đọc…</p></div><div class="storeys-now"></div><button type="button" class="side wide" data-m="pick">Đăng các bản .dcvview</button><input type="file" id="newVersion" multiple hidden><div class="apart" aria-live="polite"></div>
      <h2>Quyền xem</h2><div class="views"></div>
      <h2>Người xem</h2><div class="gate-list people" aria-live="polite"></div>
      <form novalidate data-form="add"><label for="addMail">Thêm người bằng email</label><input id="addMail" name="email" type="email" autocomplete="off" autocapitalize="none" spellcheck="false">
        <label for="addRole">Vai trò</label><select id="addRole" name="role"></select><p class="dim sees"></p><button class="go" type="submit">Thêm vào dự án</button></form>
      <p class="gate-say beside" role="alert" hidden></p><button type="button" class="side wide drop" data-m="dropProject">Xóa dự án này</button>
`, { here: 'manage', note: LEAD });
    const mine = p;
    try { const [v, t] = await Promise.all([versionsOf(p.id), peopleOf(p.id)]); if (p !== mine || !shown()) return; versions = v.versions; team = t; drawVersions(); drawPeople(); drawViews(); host.querySelector('#addRole').innerHTML = vi('<option value="">Chọn vai trò</option>') + options(null); }
    catch (e) { if (!gate.expired()) { host.querySelector('.versions').innerHTML = ''; say(e.message); } }
  }
  const shown = () => !!host.querySelector('.versions');
  function drawVersions() {
    const issued = versions.filter((v) => v.issuedUtc), now = floorsOf(versions), given = issued.filter((v) => v.cut || !offFor(team.roles.find((r) => r.issuedOnly)?.id).length), site = floorsOf(given), bySite = (v) => isShown([...issued.filter((x) => x !== v), v], v.n); // site: what construction sees now
    const built = (v) => (v.floors || []).filter(([, beams]) => beams > 0).map(([name]) => name), storeys = (v) => { if (!v.floors) return vi('Mọi tầng trong tệp'); const all = built(v), old = all.filter((name) => now.of.get(name) !== v.n); return (inShort(all) || vi('Chưa tầng nào có dầm')) + (!old.length ? '' : old.length === all.length ? vi(' · đã có bản mới hơn') : vi` · bản mới hơn: ${inShort(old)}`); };
    host.querySelector('.versions').innerHTML = versions.map((v) => vi`<div class="row person"><span><b>Bản ${v.n}${given.includes(v) && isShown(given, v.n) ? vi(' <mark>thi công đang xem</mark>') : v.issuedUtc ? vi(' <mark class="old">đã phát hành</mark>') : ''}</b><small class="storeys">${esc(storeys(v))}</small><small>xuất ${esc(time(v.builtUtc))} · ${esc(v.by)} đăng</small><small>${esc(count(v.beams) || vi('chưa có dầm'))}</small></span>${v.issuedUtc ? vi`<button type="button" class="side" data-m="recall" data-n="${v.n}">Thu hồi</button>` : bySite(v) ? vi`<button type="button" class="side" data-m="issue" data-n="${v.n}">Phát hành</button>` : ''}${v.issuedUtc || versions.length === 1 ? '' : vi`<button type="button" class="side" data-m="dropVersion" data-n="${v.n}" aria-label="Xóa bản ${v.n}">Xóa</button>`}</div>`).join('') || vi('<p class="dim">Chưa có bản nào.</p>');
    const names = [...now.of.keys()].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })), of = (at, name) => at.of.get(name) ?? at.whole, seen = names.filter((name) => of(site, name)).length;
    host.querySelector('.storeys-now').innerHTML = versions.length > 1 && names.length && now.whole == null ? vi`<details><summary>${names.length} tầng, thi công thấy ${seen}</summary><table><tr><th>Tầng</th><th>Mới nhất</th><th>Thi công</th></tr>${names.map((name) => vi`<tr><td>${esc(name)}</td><td>bản ${now.of.get(name)}</td><td>${of(site, name) ? vi('bản ') + of(site, name) : '—'}</td></tr>`).join('')}</table></details>` : '';
  }
  const offFor = (role) => team.hidden?.[role] || [];
  /** The versions a role loses whole while a kind is off for it: published before packages were cut by kinds. */
  const uncut = (r) => (offFor(r.id).length ? versions.filter((v) => !v.cut && (v.issuedUtc || !r.issuedOnly)) : []);
  function drawViews() {
    const lost = team.roles.filter((r) => uncut(r).length), kinds = team.kinds || [];
    host.querySelector('.views').innerHTML = vi`<table><tr><th>Vai trò</th>${kinds.map((k) => `<th>${esc(k.name)}</th>`).join('')}</tr>${team.roles.map((r) => `<tr><td>${esc(r.name)}</td>${kinds.map((k) => `<td><label><input type="checkbox" data-role="${esc(r.id)}" data-kind="${esc(k.id)}" aria-label="${esc(vi`${r.name} xem ${k.name.toLowerCase()}`)}"${offFor(r.id).includes(k.id) ? '' : ' checked'}></label></td>`).join('')}</tr>`).join('')}</table>`
      + (lost.length ? vi`<p class="dim">Bản ${uncut(lost[0]).concat(...lost.slice(1).map(uncut)).map((v) => v.n).filter((n, i, all) => all.indexOf(n) === i).join(', ')} đăng trước khi có bảng này, chưa tách được: ${esc(lost.map((r) => r.name).join(', '))} không thấy cả bản. Đăng lại tệp đó để họ xem.</p>` : '');
  }
  function drawPeople(link = null) {
    host.querySelector('.people').innerHTML = team.people.map((m, i) => { const name = esc(m.name || m.email);
      return `<div class="row person"><span><b>${name}</b><small>${esc(m.email)}${m.pending ? vi(' · chưa nhận lời mời') : ''}</small></span>${m.lead ? `<em>${LEAD}</em>`
        : vi`<select data-person="${i}" aria-label="Vai trò của ${name}">${options(m.role)}</select>${m.canInvite ? vi`<button type="button" class="side" data-m="invite" data-i="${i}" aria-label="Đường dẫn mời mới cho ${name}">Mời lại</button>` : ''}<button type="button" class="side" data-m="drop" data-i="${i}" aria-label="Bỏ ${name} khỏi dự án">Bỏ</button>`}</div>`
        + (link?.email === m.email ? linkBox(m.email, link.code) : ''); }).join('');
  }
  /** Packages of other projects are not published from here: the reader is told which, and shown the way to the list of projects. */
  function drawOthers(rest) {
    const e = host.querySelector('.apart'), names = [...new Set(rest.map(nameOf))].map(esc).join(', ');
    e.innerHTML = rest.length ? vi`<p class="dim">Chưa đăng ${rest.length > 1 ? rest.length + vi(' gói') : vi('gói')} của dự án khác: <b>${names}</b>. Đăng ở trang Dự án.</p><a class="go" href="${PROJECTS}">Tới trang Dự án</a>` : '';
    if (rest.length) e.scrollIntoView({ block: 'nearest' });
  }
  const linkOf = (email, answer) => (answer.invite ? { email, code: answer.invite } : null);

  host.addEventListener('change', async (e) => {
    if (!shown()) return; const t = e.target;
    if (t.id === 'addRole') { const r = team.roles.find((x) => x.id === t.value); host.querySelector('.sees').textContent = r ? vi`Xem được: ${r.sees.join('; ')}. ${r.issuedOnly ? vi('Chỉ thấy bản đã phát hành.') : vi('Thấy bản đăng mới nhất.')}${offFor(r.id).length ? vi` Không thấy ${team.kinds.filter((k) => offFor(r.id).includes(k.id)).map((k) => k.name.toLowerCase()).join(', ')}.` : ''}` : ''; return; }
    if (t.id === 'newVersion') {
      const files = [...t.files], mine = p; t.value = ''; if (!files.length) return; const done = gate.busy(host.querySelector('[data-m=pick]'), vi('Đang đăng…')); say(''); drawOthers([]);
      try {
        const read = await readPacks(files), own = read.packs.filter((x) => !p.source || !x.about.source || x.about.source === p.source), rest = read.packs.filter((x) => !own.includes(x));
        const r = await publishAsked(own.map((x) => ({ ...x, to: mine })), [], (odd) => askFirst(host.querySelector('.apart'), odd)); r.failed.unshift(...read.failed); if (p !== mine || !shown()) return;
        if (r.added.length) { versions = (await versionsOf(p.id)).versions; drawVersions(); drawViews(); } drawOthers(rest);
        say([toldOf({ ...r, failed: [] }), r.added.length && vi('Đơn vị thi công chưa thấy cho tới khi phát hành.'), toldOf({ made: [], added: [], failed: r.failed })].filter(Boolean).join(' '), !r.failed.length);
      } catch (x) { failed(x); } return done();
    }
    if (t.dataset.kind) {
      const on = t.checked, role = team.roles.find((r) => r.id === t.dataset.role), kind = team.kinds.find((k) => k.id === t.dataset.kind); t.disabled = true; say('');
      try { team = await setView(p.id, { role: role.id, kind: kind.id, on }); drawViews(); drawVersions(); say(`${role.name} ${on ? vi('xem được') : vi('không còn thấy')} ${kind.name.toLowerCase()}.`, true); } catch (x) { failed(x, drawViews); }
      return host.querySelector(`[data-role="${role.id}"][data-kind="${kind.id}"]`)?.focus({ preventScroll: true });
    }
    const m = team.people[t.dataset.person]; if (!m) return; t.disabled = true; say('');
    try { team = await setPerson(p.id, m.email, { role: t.value }); drawPeople(); say(vi`Đã đổi vai trò của ${m.name || m.email}.`, true); } catch (x) { failed(x, drawPeople); }
  });
  /** The first press says what the second one does; any other button in between takes it back. near: the warning stands beside the button instead of on top. */
  let armed = null; const near = (text) => { const e = host.querySelector('.beside'); if (e) { e.textContent = text; e.hidden = !text; if (text) e.nextElementSibling.scrollIntoView({ block: 'nearest' }); } };
  const calm = () => { if (armed) { armed.b.classList.remove('sure'); armed.b.textContent = armed.was; armed = null; near(''); } };
  const sure = (b, label, warning, tell = say) => { if (armed?.b === b) return true; armed = { b, was: b.textContent }; b.classList.add('sure'); b.textContent = label; if (warning) tell(warning); return false; };
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-m]'); if (!b || !shown()) return; const what = b.dataset.m, n = Number(b.dataset.n), m = team.people[b.dataset.i]; if (armed && armed.b !== b) { calm(); say(''); }
    if (what === 'pick') return host.querySelector('#newVersion').click();
    try {
      if (what === 'issue') {
        const v = versions.find((x) => x.n === n), left = count(v.beams, STATE.slice(1)), then = floorsOf(versions.filter((x) => x.issuedUtc || x === v)), names = (v.floors || []).filter(([, beams]) => beams > 0).map(([name]) => name), shown = names.filter((name) => then.of.get(name) === n), kept = names.filter((name) => !shown.includes(name));
        if (!sure(b, vi('Phát hành?'), vi`Phát hành bản ${n}${shown.length ? ` (${inShort(shown)})` : ''} cho đơn vị thi công?${kept.length ? vi` ${inShort(kept)} vẫn ở bản mới hơn.` : ''}${left ? vi` Bản này còn ${left}.` : ''} Bấm lần nữa để phát hành.`)) return;
        b.disabled = true; versions = (await issueVersion(p.id, n, true)).versions; drawVersions(); say(vi`Đã phát hành bản ${n}. Đơn vị thi công thấy ${shown.length ? inShort(shown) : vi('bản này')}.`, true);
      } else if (what === 'recall') {
        const issued = versions.filter((v) => v.issuedUtc), before = Math.max(0, ...issued.filter((v) => v.n !== n).map((v) => v.n)), moves = movesOf(without(issued, n)), known = versions.find((v) => v.n === n).floors;
        if (!sure(b, vi('Thu hồi?'), vi`Thu hồi bản ${n}? ${!before ? vi('Đơn vị thi công sẽ không còn bản nào để xem') : moves ? vi('Với đơn vị thi công: ') + moves : known || before > n ? vi('Đơn vị thi công không thấy gì thay đổi') : vi`Đơn vị thi công sẽ quay về bản ${before}`}. Bấm lần nữa để thu hồi.`)) return;
        b.disabled = true; versions = (await issueVersion(p.id, n, false)).versions; drawVersions(); say(vi`Đã thu hồi bản ${n}.`, true);
      } else if (what === 'dropVersion') {
        const next = Math.max(0, ...versions.filter((v) => v.n !== n).map((v) => v.n)), moves = movesOf(without(versions, n));
        if (!sure(b, vi('Xóa?'), vi`Xóa hẳn bản ${n}?${moves ? vi` Với người xem bản mới nhất: ${moves}.` : n > next ? vi` Người xem bản mới nhất sẽ quay về bản ${next}.` : ''} Không lấy lại được. Bấm lần nữa để xóa.`)) return;
        b.disabled = true; versions = (await removeVersion(p.id, n)).versions; drawVersions(); say(vi`Đã xóa bản ${n}.`, true);
      } else if (what === 'dropProject') {
        const others = team.people.filter((x) => !x.lead).length;
        if (!sure(b, vi('Bấm lần nữa để xóa hẳn'), vi`Xóa hẳn dự án ${p.name}, ${versions.length} bản đã đăng${others ? vi` và quyền xem của ${others} người` : ''}? Không lấy lại được.${others ? vi(' Tài khoản của họ vẫn còn.') : ''}`, (text) => { say(''); near(text); })) return;
        b.disabled = true; await removeProject(p.id); await gate.gone(p);
      } else if (what === 'invite') { b.disabled = true; say(''); const r = await inviteAgain(p.id, m.email); team = r; drawPeople(linkOf(m.email, r)); }
      else if (what === 'drop') { if (!sure(b, vi('Bỏ hẳn?'))) return; b.disabled = true; say(''); team = await removePerson(p.id, m.email); drawPeople(); say(vi`Đã bỏ ${m.name || m.email} khỏi dự án.`, true); }
    } catch (x) { calm(); b.disabled = false; failed(x, () => { drawVersions(); drawPeople(); }); }
    if (/^(issue|recall|dropVersion)$/.test(what) && shown()) drawViews();
  });
  async function add(f) {
    const mail = f.email.value.trim().toLowerCase(), role = f.role.value; say('');
    if (!mail || !f.email.checkValidity()) { say(vi('Nhập email, ví dụ ten@congty.vn.')); return f.email.focus(); }
    if (team.people.some((m) => m.email === mail)) { say(vi('Người này đã có trong dự án. Đổi vai trò ở danh sách phía trên.')); return f.email.focus(); }
    if (!role) { say(vi('Chọn vai trò.')); return f.role.focus(); }
    const done = gate.busy(f.querySelector('.go'), vi('Đang thêm…'));
    try { const r = await setPerson(p.id, mail, { role }); team = r; drawPeople(linkOf(mail, r)); f.reset(); host.querySelector('.sees').textContent = ''; say(r.invite ? vi`Đã thêm ${mail}. Người này chưa có tài khoản: gửi cho họ đường dẫn mời bên dưới.` : vi`Đã thêm ${mail}.`, true); } catch (x) { failed(x); }
    done();
  }
  return { open, add, get isOpen() { return shown(); } };
}
