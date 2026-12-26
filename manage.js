// The manager's screen of one project: the versions published to the server, which of them is issued for construction, and who sees the project. Drawing and typing only.
import { LEAD, versionsOf, publishVersion, issueVersion, removeVersion, removeProject, peopleOf, setPerson, removePerson, inviteAgain } from './account.js';
import { esc, linkBox, projectAt } from './nav.js';
const time = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const STATE = [['passed', 'đạt'], ['failed', 'không đạt'], ['stale', 'cần tính lại'], ['incomplete', 'thiếu dữ liệu'], ['notcalculated', 'chưa tính']];
const count = (beams, kinds = STATE) => kinds.filter(([k]) => beams?.[k]).map(([k, t]) => `${beams[k]} ${t}`).join(', ');

/** gate: { host, frame(html), say(text, good), busy(button, text), expired(), gone(project) } */
export function createManage(gate) {
  const { host, say } = gate; let p = null, versions = [], team = { people: [], roles: [] };
  const options = (now) => team.roles.map((r) => `<option value="${esc(r.id)}"${r.id === now ? ' selected' : ''}>${esc(r.name)}</option>`).join('');
  const failed = (x, redraw) => { if (gate.expired()) return; redraw?.(); say(x.message); };

  async function open(project) {
    p = project; versions = []; team = { people: [], roles: [] };
    gate.frame(`<h1 id="gateTitle">Quản lý</h1><p class="dim of"><span>${esc(p.name)}</span><a href="${projectAt(p.id)}">Mở dự án</a></p><p class="gate-say" role="alert" hidden></p>
      <h2>Bản đã đăng</h2><div class="gate-list versions" aria-live="polite"><p class="dim">Đang đọc…</p></div><button type="button" class="side wide" data-m="pick">Đăng bản mới từ tệp .dcvview</button><input type="file" id="newVersion" hidden>
      <h2>Người xem</h2><div class="gate-list people" aria-live="polite"></div>
      <form novalidate data-form="add"><label for="addMail">Thêm người bằng email</label><input id="addMail" name="email" type="email" autocomplete="off" autocapitalize="none" spellcheck="false">
        <label for="addRole">Vai trò</label><select id="addRole" name="role"></select><p class="dim sees"></p><button class="go" type="submit">Thêm vào dự án</button></form>
      <p class="gate-say beside" role="alert" hidden></p><button type="button" class="side wide drop" data-m="dropProject">Xóa dự án này</button>
`, { here: 'manage', note: LEAD });
    const mine = p;
    try { const [v, t] = await Promise.all([versionsOf(p.id), peopleOf(p.id)]); if (p !== mine || !shown()) return; versions = v.versions; team = t; drawVersions(); drawPeople(); host.querySelector('#addRole').innerHTML = '<option value="">Chọn vai trò</option>' + options(null); }
    catch (e) { if (!gate.expired()) { host.querySelector('.versions').innerHTML = ''; say(e.message); } }
  }
  const shown = () => !!host.querySelector('.versions');
  function drawVersions() {
    const newest = Math.max(0, ...versions.filter((v) => v.issuedUtc).map((v) => v.n)); // what construction sees now
    host.querySelector('.versions').innerHTML = versions.map((v) => `<div class="row person"><span><b>Bản ${v.n}${v.n === newest ? ' <mark>thi công đang xem</mark>' : v.issuedUtc ? ' <mark class="old">đã phát hành</mark>' : ''}</b><small>xuất ${esc(time(v.builtUtc))} · ${esc(v.by)} đăng</small><small>${esc(count(v.beams) || 'chưa có dầm')}</small></span>${v.issuedUtc ? `<button type="button" class="side" data-m="recall" data-n="${v.n}">Thu hồi</button>` : v.n > newest ? `<button type="button" class="side" data-m="issue" data-n="${v.n}">Phát hành</button>` : ''}${v.issuedUtc || versions.length === 1 ? '' : `<button type="button" class="side" data-m="dropVersion" data-n="${v.n}" aria-label="Xóa bản ${v.n}">Xóa</button>`}</div>`).join('') || '<p class="dim">Chưa có bản nào.</p>';
  }
  function drawPeople(link = null) {
    host.querySelector('.people').innerHTML = team.people.map((m, i) => { const name = esc(m.name || m.email);
      return `<div class="row person"><span><b>${name}</b><small>${esc(m.email)}${m.pending ? ' · chưa nhận lời mời' : ''}</small></span>${m.lead ? `<em>${LEAD}</em>`
        : `<select data-person="${i}" aria-label="Vai trò của ${name}">${options(m.role)}</select>${m.canInvite ? `<button type="button" class="side" data-m="invite" data-i="${i}" aria-label="Đường dẫn mời mới cho ${name}">Mời lại</button>` : ''}<button type="button" class="side" data-m="drop" data-i="${i}" aria-label="Bỏ ${name} khỏi dự án">Bỏ</button>`}</div>`
        + (link?.email === m.email ? linkBox(m.email, link.code) : ''); }).join('');
  }
  const linkOf = (email, answer) => (answer.invite ? { email, code: answer.invite } : null);

  host.addEventListener('change', async (e) => {
    if (!shown()) return; const t = e.target;
    if (t.id === 'addRole') { const r = team.roles.find((x) => x.id === t.value); host.querySelector('.sees').textContent = r ? `Xem được: ${r.sees.join('; ')}. ${r.issuedOnly ? 'Chỉ thấy bản đã phát hành.' : 'Thấy bản đăng mới nhất.'}` : ''; return; }
    if (t.id === 'newVersion') {
      const f = t.files[0]; t.value = ''; if (!f) return; const done = gate.busy(host.querySelector('[data-m=pick]'), 'Đang đăng…'); say('');
      try { versions = (await publishVersion(p.id, f)).versions; drawVersions(); say(`Đã đăng bản ${versions[0].n}. Đơn vị thi công chưa thấy bản này cho tới khi phát hành.`, true); } catch (x) { failed(x); } return done();
    }
    const m = team.people[t.dataset.person]; if (!m) return; t.disabled = true; say('');
    try { team = await setPerson(p.id, m.email, { role: t.value }); drawPeople(); say(`Đã đổi vai trò của ${m.name || m.email}.`, true); } catch (x) { failed(x, drawPeople); }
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
        const v = versions.find((x) => x.n === n), left = count(v.beams, STATE.slice(1));
        if (!sure(b, 'Phát hành?', `Phát hành bản ${n} cho đơn vị thi công?${left ? ` Bản này còn ${left}.` : ''} Bấm lần nữa để phát hành.`)) return;
        b.disabled = true; versions = (await issueVersion(p.id, n, true)).versions; drawVersions(); say(`Đã phát hành bản ${n}. Đơn vị thi công thấy bản này.`, true);
      } else if (what === 'recall') {
        const before = Math.max(0, ...versions.filter((v) => v.issuedUtc && v.n !== n).map((v) => v.n));
        if (!sure(b, 'Thu hồi?', `Thu hồi bản ${n}? Đơn vị thi công ${before > n ? `vẫn thấy bản ${before}` : before ? `sẽ quay về bản ${before}` : 'sẽ không còn bản nào để xem'}. Bấm lần nữa để thu hồi.`)) return;
        b.disabled = true; versions = (await issueVersion(p.id, n, false)).versions; drawVersions(); say(`Đã thu hồi bản ${n}.`, true);
      } else if (what === 'dropVersion') {
        const next = Math.max(0, ...versions.filter((v) => v.n !== n).map((v) => v.n));
        if (!sure(b, 'Xóa?', `Xóa hẳn bản ${n}?${n > next ? ` Người xem bản mới nhất sẽ quay về bản ${next}.` : ''} Không lấy lại được. Bấm lần nữa để xóa.`)) return;
        b.disabled = true; versions = (await removeVersion(p.id, n)).versions; drawVersions(); say(`Đã xóa bản ${n}.`, true);
      } else if (what === 'dropProject') {
        const others = team.people.filter((x) => !x.lead).length;
        if (!sure(b, 'Bấm lần nữa để xóa hẳn', `Xóa hẳn dự án ${p.name}, ${versions.length} bản đã đăng${others ? ` và quyền xem của ${others} người` : ''}? Không lấy lại được.${others ? ' Tài khoản của họ vẫn còn.' : ''}`, (text) => { say(''); near(text); })) return;
        b.disabled = true; await removeProject(p.id); await gate.gone(p);
      } else if (what === 'invite') { b.disabled = true; say(''); const r = await inviteAgain(p.id, m.email); team = r; drawPeople(linkOf(m.email, r)); }
      else if (what === 'drop') { if (!sure(b, 'Bỏ hẳn?')) return; b.disabled = true; say(''); team = await removePerson(p.id, m.email); drawPeople(); say(`Đã bỏ ${m.name || m.email} khỏi dự án.`, true); }
    } catch (x) { calm(); b.disabled = false; failed(x, () => { drawVersions(); drawPeople(); }); }
  });
  async function add(f) {
    const mail = f.email.value.trim().toLowerCase(), role = f.role.value; say('');
    if (!mail || !f.email.checkValidity()) { say('Nhập email, ví dụ ten@congty.vn.'); return f.email.focus(); }
    if (team.people.some((m) => m.email === mail)) { say('Người này đã có trong dự án. Đổi vai trò ở danh sách phía trên.'); return f.email.focus(); }
    if (!role) { say('Chọn vai trò.'); return f.role.focus(); }
    const done = gate.busy(f.querySelector('.go'), 'Đang thêm…');
    try { const r = await setPerson(p.id, mail, { role }); team = r; drawPeople(linkOf(mail, r)); f.reset(); host.querySelector('.sees').textContent = ''; say(r.invite ? `Đã thêm ${mail}. Người này chưa có tài khoản: gửi cho họ đường dẫn mời bên dưới.` : `Đã thêm ${mail}.`, true); } catch (x) { failed(x); }
    done();
  }
  return { open, add, get isOpen() { return shown(); } };
}
