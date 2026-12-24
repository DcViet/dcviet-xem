// The manager's screen of one project: the versions published to the server, which of them is issued for construction, and who sees the project. Drawing and typing only.
import { account, versionsOf, publishVersion, issueVersion, peopleOf, setPerson, removePerson, inviteAgain } from './account.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const time = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const STATE = [['passed', 'đạt'], ['failed', 'không đạt'], ['stale', 'cần tính lại'], ['incomplete', 'thiếu dữ liệu'], ['notcalculated', 'chưa tính']];
const count = (beams, kinds = STATE) => kinds.filter(([k]) => beams?.[k]).map(([k, t]) => `${beams[k]} ${t}`).join(', ');
const MANAGER = 'thiet-ke+quan-ly';

/** gate: { host, frame(html), say(text, good), busy(button, text), expired(), back() } */
export function createManage(gate) {
  const { host, say } = gate; let p = null, versions = [], team = { people: [], roles: [] };
  const roles = () => [...team.roles.flatMap((r) => (r.id === 'thiet-ke' ? [r, { ...r, id: MANAGER, name: r.name + ' · quản lý' }] : [r]))];
  const valueOf = (m) => (m.manages ? MANAGER : m.role), rightOf = (value) => (value === MANAGER ? { role: 'thiet-ke', manages: true } : { role: value });
  const options = (now) => roles().map((r) => `<option value="${esc(r.id)}"${r.id === now ? ' selected' : ''}>${esc(r.name)}</option>`).join('');
  const failed = (x, redraw) => { if (gate.expired()) return; redraw?.(); say(x.message); };

  async function open(project) {
    p = project; versions = []; team = { people: [], roles: [] };
    gate.frame(`<h1 id="gateTitle">Quản lý</h1><p class="dim">${esc(p.name)}</p><p class="gate-say" role="alert" hidden></p>
      <h2>Bản đã đăng</h2><div class="gate-list versions" aria-live="polite"><p class="dim">Đang đọc…</p></div><button type="button" class="side wide" data-m="pick">Đăng bản mới từ tệp .dcvview</button><input type="file" id="newVersion" hidden>
      <h2>Người xem</h2><div class="gate-list people" aria-live="polite"></div>
      <form novalidate data-form="add"><label for="addMail">Thêm người bằng email</label><input id="addMail" name="email" type="email" autocomplete="off" autocapitalize="none" spellcheck="false">
        <label for="addRole">Vai trò</label><select id="addRole" name="role"></select><p class="dim sees"></p><button class="go" type="submit">Thêm vào dự án</button></form>
      <button type="button" class="quiet" data-act="list">Quay lại danh sách dự án</button>`);
    const mine = p;
    try { const [v, t] = await Promise.all([versionsOf(p.id), peopleOf(p.id)]); if (p !== mine || !shown()) return; versions = v.versions; team = t; drawVersions(); drawPeople(); host.querySelector('#addRole').innerHTML = '<option value="">Chọn vai trò</option>' + options(null); }
    catch (e) { if (!gate.expired()) { host.querySelector('.versions').innerHTML = ''; say(e.message); } }
  }
  const shown = () => !!host.querySelector('.versions');
  function drawVersions() {
    const newest = Math.max(0, ...versions.filter((v) => v.issuedUtc).map((v) => v.n)); // what construction sees now
    host.querySelector('.versions').innerHTML = versions.map((v) => `<div class="row person"><span><b>Bản ${v.n}${v.n === newest ? ' <mark>thi công đang xem</mark>' : v.issuedUtc ? ' <mark class="old">đã phát hành</mark>' : ''}</b><small>xuất ${esc(time(v.builtUtc))} · ${esc(v.by)} đăng</small><small>${esc(count(v.beams) || 'chưa có dầm')}</small></span>${v.issuedUtc ? `<button type="button" class="side" data-m="recall" data-n="${v.n}">Thu hồi</button>` : v.n > newest ? `<button type="button" class="side" data-m="issue" data-n="${v.n}">Phát hành</button>` : ''}</div>`).join('') || '<p class="dim">Chưa có bản nào.</p>';
  }
  function drawPeople(link = null) {
    host.querySelector('.people').innerHTML = team.people.map((m, i) => { const me = m.email === account.user?.email, name = esc(m.name || m.email);
      return `<div class="row person"><span><b>${name}</b><small>${esc(m.email)}${m.pending ? ' · chưa nhận lời mời' : ''}</small></span>${me ? `<em>${esc(roles().find((r) => r.id === valueOf(m))?.name)}</em>`
        : `<select data-person="${i}" aria-label="Vai trò của ${name}">${options(valueOf(m))}</select>${m.canInvite ? `<button type="button" class="side" data-m="invite" data-i="${i}" aria-label="Đường dẫn mời mới cho ${name}">Mời lại</button>` : ''}<button type="button" class="side" data-m="drop" data-i="${i}" aria-label="Bỏ ${name} khỏi dự án">Bỏ</button>`}</div>`
        + (link?.email === m.email ? `<div class="invite"><label for="inviteLink">Gửi đường dẫn này cho ${esc(m.email)}. Dùng một lần, hết hạn sau 7 ngày; ai mở trước thì người đó đặt mật khẩu.</label><span class="pass"><input id="inviteLink" readonly value="${esc(link.url)}"><button type="button" data-m="copy">Chép</button></span></div>` : ''); }).join('');
  }
  const linkOf = (email, answer) => (answer.invite ? { email, url: `${location.origin}/#moi=${answer.invite}` } : null);

  host.addEventListener('change', async (e) => {
    if (!shown()) return; const t = e.target;
    if (t.id === 'addRole') { const r = roles().find((x) => x.id === t.value); host.querySelector('.sees').textContent = r ? `Xem được: ${r.sees.join('; ')}. ${r.issuedOnly ? 'Chỉ thấy bản đã phát hành.' : 'Thấy bản đăng mới nhất.'}${r.id === MANAGER ? ' Được đăng bản, phát hành, thêm bớt người.' : ''}` : ''; return; }
    if (t.id === 'newVersion') {
      const f = t.files[0]; t.value = ''; if (!f) return; const done = gate.busy(host.querySelector('[data-m=pick]'), 'Đang đăng…'); say('');
      try { versions = (await publishVersion(p.id, f)).versions; drawVersions(); say(`Đã đăng bản ${versions[0].n}. Đơn vị thi công chưa thấy bản này cho tới khi phát hành.`, true); } catch (x) { failed(x); } return done();
    }
    const m = team.people[t.dataset.person]; if (!m) return; t.disabled = true; say('');
    try { team = await setPerson(p.id, m.email, rightOf(t.value)); drawPeople(); say(`Đã đổi vai trò của ${m.name || m.email}.`, true); } catch (x) { failed(x, drawPeople); }
  });
  /** The first press says what the second one does. */
  const sure = (b, label, warning) => { if (b.classList.contains('sure')) return true; b.classList.add('sure'); b.textContent = label; if (warning) say(warning); return false; };
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-m]'); if (!b || !shown()) return; const what = b.dataset.m, n = Number(b.dataset.n), m = team.people[b.dataset.i];
    if (what === 'pick') return host.querySelector('#newVersion').click();
    if (what === 'copy') { const i = host.querySelector('#inviteLink'); i.select(); try { await navigator.clipboard.writeText(i.value); b.textContent = 'Đã chép'; } catch { say('Trình duyệt không cho chép. Chọn đường dẫn rồi chép bằng tay.'); } return; }
    try {
      if (what === 'issue') {
        const v = versions.find((x) => x.n === n), left = count(v.beams, STATE.slice(1));
        if (!sure(b, 'Phát hành?', `Phát hành bản ${n} cho đơn vị thi công?${left ? ` Bản này còn ${left}.` : ''} Bấm lần nữa để phát hành.`)) return;
        b.disabled = true; versions = (await issueVersion(p.id, n, true)).versions; drawVersions(); say(`Đã phát hành bản ${n}. Đơn vị thi công thấy bản này.`, true);
      } else if (what === 'recall') {
        const before = Math.max(0, ...versions.filter((v) => v.issuedUtc && v.n !== n).map((v) => v.n));
        if (!sure(b, 'Thu hồi?', `Thu hồi bản ${n}? Đơn vị thi công ${before > n ? `vẫn thấy bản ${before}` : before ? `sẽ quay về bản ${before}` : 'sẽ không còn bản nào để xem'}. Bấm lần nữa để thu hồi.`)) return;
        b.disabled = true; versions = (await issueVersion(p.id, n, false)).versions; drawVersions(); say(`Đã thu hồi bản ${n}.`, true);
      } else if (what === 'invite') { b.disabled = true; say(''); const r = await inviteAgain(p.id, m.email); team = r; drawPeople(linkOf(m.email, r)); }
      else if (what === 'drop') { if (!sure(b, 'Bỏ hẳn?')) return; b.disabled = true; say(''); team = await removePerson(p.id, m.email); drawPeople(); say(`Đã bỏ ${m.name || m.email} khỏi dự án.`, true); }
    } catch (x) { failed(x, () => { drawVersions(); drawPeople(); }); }
  });
  async function add(f) {
    const mail = f.email.value.trim().toLowerCase(), role = f.role.value; say('');
    if (!mail || !f.email.checkValidity()) { say('Nhập email, ví dụ ten@congty.vn.'); return f.email.focus(); }
    if (team.people.some((m) => m.email === mail)) { say('Người này đã có trong dự án. Đổi vai trò ở danh sách phía trên.'); return f.email.focus(); }
    if (!role) { say('Chọn vai trò.'); return f.role.focus(); }
    const done = gate.busy(f.querySelector('.go'), 'Đang thêm…');
    try { const r = await setPerson(p.id, mail, rightOf(role)); team = r; drawPeople(linkOf(mail, r)); f.reset(); host.querySelector('.sees').textContent = ''; say(r.invite ? `Đã thêm ${mail}. Người này chưa có tài khoản: gửi cho họ đường dẫn mời bên dưới.` : `Đã thêm ${mail}.`, true); } catch (x) { failed(x); }
    done();
  }
  return { open, add, get isOpen() { return shown(); } };
}
