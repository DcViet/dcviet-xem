// The page of the admin: every account and what it reaches, and who did what. Drawing and typing only; the server decides (spec docs/specs/web-sign-in.md, WSI-R25...R29).
import { accounts, setAccount, accountLink, accountLog } from './account.js';
import { esc, linkBox, manageAt } from './nav.js';
const time = (t) => { const d = new Date(t); return !t || Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };

/** gate: { host, frame(html, options), say(text, good), busy(button, text), expired() } */
export function createAdmin(gate) {
  const { host, say } = gate; let people = [], roles = [], tab = 'accounts', link = null;
  const shown = () => !!host.querySelector('.admin'), roleName = (id) => roles.find((r) => r.id === id)?.name || id;
  const failed = (x, redraw) => { if (gate.expired()) return; redraw?.(); say(x.message); };

  async function open() {
    link = null;
    gate.frame(`<h1 id="gateTitle">Quản trị</h1><div class="two" role="tablist">${[['accounts', 'Tài khoản'], ['log', 'Nhật ký']].map(([k, t]) => `<button type="button" role="tab" data-a="tab" data-tab="${k}" aria-selected="${k === tab}">${t}</button>`).join('')}</div><p class="gate-say" role="alert" hidden></p><div class="admin" aria-live="polite"><p class="dim">Đang đọc…</p></div>`, { wide: true, here: 'admin', note: 'admin' });
    await (tab === 'log' ? openLog() : openAccounts());
  }
  async function openAccounts() {
    try { const r = await accounts(); if (!shown() || tab !== 'accounts') return; people = r.people; roles = r.roles; } catch (e) { return failed(e, () => { host.querySelector('.admin').innerHTML = ''; }); }
    host.querySelector('.admin').innerHTML = `<div class="gate-list accounts"></div><form novalidate data-form="account"><h2>Thêm tài khoản</h2><label for="accMail">Email</label><input id="accMail" name="email" type="email" autocomplete="off" autocapitalize="none" spellcheck="false"><label for="accName">Họ tên</label><input id="accName" name="who" autocomplete="off"><label class="check"><input type="checkbox" name="publisher"><span>Được đăng dự án mới</span></label><button class="go" type="submit">Tạo đường dẫn mời</button><p class="dim">Vai trò trong từng dự án đặt ở trang quản lý của dự án đó.</p></form>`;
    draw();
  }
  function draw() {
    host.querySelector('.accounts').innerHTML = people.map((p, i) => { const name = esc(p.name || p.email);
      return `<div class="row acc${p.locked ? ' locked' : ''}"><span class="id"><b>${name}${p.locked ? ' <mark class="old">đang khóa</mark>' : p.pending ? ' <mark class="old">chưa nhận lời mời</mark>' : ''}</b><small>${esc(p.email)}</small><small>${p.lastUtc ? 'đăng nhập ' + esc(time(p.lastUtc)) : p.pending ? 'đường dẫn hết hạn ' + esc(time(p.until)) : 'chưa đăng nhập gần đây'}</small></span>
        <span class="reach">${p.admin ? 'Mọi dự án, mọi quyền' : p.projects.map((x) => `<a href="${manageAt(x.id)}">${esc(x.name)}</a> · ${esc(roleName(x.role))}${x.manages ? ', quản lý' : ''}`).join('<br>') || '<span class="dim">Chưa ở dự án nào</span>'}</span>
        <span class="do">${p.admin ? '<em>admin</em>' : (p.pending ? '' : `<label class="check"><input type="checkbox" data-pub="${i}"${p.publisher ? ' checked' : ''}${p.locked ? ' disabled' : ''}><span>Đăng dự án mới</span></label>`)
          + (p.locked ? '' : `<button type="button" class="side" data-a="link" data-i="${i}" aria-label="${p.pending ? 'Đường dẫn mời mới' : 'Đường dẫn đặt lại mật khẩu'} cho ${name}">${p.pending ? 'Mời lại' : 'Đặt lại mật khẩu'}</button>`)
          + (p.pending ? '' : `<button type="button" class="side" data-a="${p.locked ? 'unlock' : 'lock'}" data-i="${i}" aria-label="${p.locked ? 'Mở khóa' : 'Khóa'} tài khoản ${name}">${p.locked ? 'Mở khóa' : 'Khóa'}</button>`)}</span></div>`
        + (link?.email === p.email ? linkBox(p.email, link.code, p.pending ? undefined : 'Dùng một lần, hết hạn sau 7 ngày. Mật khẩu cũ còn dùng được cho tới khi đặt mật khẩu mới.') : ''); }).join('');
    host.querySelector('#inviteLink')?.scrollIntoView({ block: 'nearest' });
  }
  async function openLog() {
    let r; try { r = await accountLog(); } catch (e) { return failed(e, () => { host.querySelector('.admin').innerHTML = ''; }); } if (!shown() || tab !== 'log') return; roles = r.roles;
    const detail = (e) => [e.project, e.version && 'bản ' + e.version, e.email, e.role && (e.as ? 'xem như ' : '') + roleName(e.role)].filter(Boolean).join(' · ');
    host.querySelector('.admin').innerHTML = `<div class="gate-list log">${r.log.map((e) => `<div class="row"><time>${esc(time(e.at))}</time><span><b>${esc(e.what)}</b>${e.by ? ' · ' + esc(e.by) : ''}<small>${esc(detail(e))}</small></span></div>`).join('') || '<p class="dim">Chưa có gì.</p>'}</div>`;
  }

  host.addEventListener('change', async (e) => {
    const p = people[e.target.dataset.pub]; if (!p || !shown()) return; const yes = e.target.checked; e.target.disabled = true; say('');
    try { people = (await setAccount(p.email, { publisher: yes })).people; draw(); say(`${p.name || p.email} ${yes ? 'được' : 'không còn được'} đăng dự án mới.`, true); } catch (x) { failed(x, draw); }
  });
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'); if (!b || !shown()) return; const what = b.dataset.a, p = people[b.dataset.i], name = p?.name || p?.email;
    if (what === 'tab') { tab = b.dataset.tab; return open(); }
    if (what === 'lock' && !b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Khóa?'; return say(`Khóa ${name}? Người này ra khỏi trang ngay và không đăng nhập lại được cho tới khi mở khóa. Bấm lần nữa để khóa.`); }
    b.disabled = true; say('');
    try {
      if (what === 'link') { const r = await accountLink(p.email, {}); people = r.people; link = { email: p.email, code: r.invite }; draw(); }
      else { people = (await setAccount(p.email, { locked: what === 'lock' })).people; link = null; draw(); say(what === 'lock' ? `Đã khóa ${name}.` : `Đã mở khóa ${name}.`, true); }
    } catch (x) { failed(x, draw); }
  });
  async function add(f) {
    const email = f.email.value.trim().toLowerCase(); say('');
    if (!email || !f.email.checkValidity()) { say('Nhập email, ví dụ ten@congty.vn.'); return f.email.focus(); }
    if (people.some((p) => p.email === email)) { say('Email này đã có trong danh sách.'); return f.email.focus(); }
    const done = gate.busy(f.querySelector('.go'), 'Đang tạo…');
    try { const r = await accountLink(email, { name: f.who.value.trim(), publisher: f.publisher.checked }); people = r.people; link = { email, code: r.invite }; f.reset(); draw(); say(`Gửi cho ${email} đường dẫn trong danh sách để họ đặt mật khẩu.`, true); } catch (x) { failed(x); }
    done();
  }
  return { open, add };
}
