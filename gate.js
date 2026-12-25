// The screen in front of the page: sign in, take up an invitation, choose a project; the manager's screen of a project is manage.js. Drawing and typing only; the server is in account.js.
import { account, isAdmin, signIn, signOut, projects, invitation, acceptInvitation, changePassword, createProject } from './account.js';
import { CONTACT, PASSWORD, PRIVACY, PROJECTS, SAMPLE, VIEW, esc, manageAt, pageLinks, projectAt } from './nav.js';
import { createAdmin } from './admin.js';
import { createManage } from './manage.js';
import { SIGN_IN_AT } from './site-info.js';
import { onPaper } from './theme.js';
/** A beam over two spans as dcviet notes it on a drawing: bars, stirrups, marks, sizes. An ornament, not data. */
function picture() {
  const y0 = 120, y1 = 200, ends = [[52, 330], [354, 700]]; let ties = '';
  for (const [a, b] of ends) for (let x = a + 8; x < b - 4; x += (x - a) / (b - a) < 0.25 || (x - a) / (b - a) > 0.74 ? 9 : 18) ties += `M${x.toFixed(1)} ${y0 + 7}V${y1 - 7}`;
  const note = (n, kind, x, y, to, text) => `<path class="p-dim" d="M${to} ${kind === 'bot' ? y1 - 9 : kind === 'top' ? y0 + 9 : 160}V${y}H${x - 13}M${to - 4} ${(kind === 'bot' ? y1 - 9 : kind === 'top' ? y0 + 9 : 160) + 4}l8 -8"/><circle class="b-${kind}" cx="${x}" cy="${y}" r="13"/><text class="mid" x="${x}" y="${y}">${n}</text><text class="t-${kind}" x="${x + 20}" y="${y}">${text}</text>`;
  const size = (a, b, text) => `<path class="p-dim" d="M${a - 8} 316H${b + 8}M${a} 286V324M${b} 286V324M${a - 5} 321l10 -10M${b - 5} 321l10 -10"/><text class="mid" x="${(a + b) / 2}" y="304">${text}</text>`;
  return `<svg class="gate-pic" viewBox="0 0 752 340" fill="none" aria-hidden="true"><path class="p-sup" d="M28 ${y1}h24v64h-24zM330 ${y1}h24v64h-24zM700 ${y1}h24v64h-24z"/><path class="p-con" d="M28 ${y0}H724V${y1}H28z"/>
    <path class="p-tie" d="${ties}"/><path class="p-top draw" pathLength="1" d="M36 ${y0 + 38}V${y0 + 9}H716V${y0 + 38}"/><path class="p-top draw" pathLength="1" d="M236 ${y0 + 17}H456"/><path class="p-bot draw" pathLength="1" d="M36 ${y1 - 9}H716"/><path class="p-bot draw" pathLength="1" d="M100 ${y1 - 17}H272M424 ${y1 - 17}H628"/>
    ${note(1, 'top', 118, 74, 92, '2Ø20')}${note(2, 'top', 306, 74, 280, '3Ø20')}${note(5, 'tie', 552, 74, 526, 'Ø8a200')}${note(3, 'bot', 176, 240, 150, '3Ø22')}${note(4, 'bot', 520, 240, 494, '2Ø20')}${size(40, 342, '6 000')}${size(342, 712, '7 200')}</svg>`;
}

/** on: { project(id), open(), file(), signedIn(), left() }; project answers when the project is on the screen, or throws with a message for the reader; open tells the project behind this screen, { id, name }, if any; signedIn goes to the page asked for. */
export function createGate(host, on) {
  let closable = false, face = ''; // face: the page in front, as its link is called
  const lock = (yes) => { host.hidden = !yes; document.body.classList.toggle('gated', yes); onPaper(); };
  const frame = (inner, { wide = false, here = '', note = 'chỉ xem' } = {}) => {
    host.classList.toggle('wide', wide); face = here; host.scrollTop = 0;
    host.innerHTML = `<div class="sheet-frame"></div>${pageLinks(here, on.open())}<div class="gate-art">${picture()}</div><section class="gate-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="gateTitle"><header><b>Hồ sơ kết cấu</b><span>${esc(note)}</span></header>${inner}</section>`;
    lock(true); host.querySelector('.gate-card').focus({ preventScroll: true }); // the keys (Esc, Tab) work from here, and a screen reader reads the title
  };
  const say = (text, good = false) => { const e = host.querySelector('.gate-say'); if (e) { e.textContent = text || ''; e.hidden = !text; e.classList.toggle('good', good); if (text) e.scrollIntoView({ block: 'nearest' }); } };
  const busy = (button, text) => { const was = button.textContent; button.textContent = text; button.disabled = true; return () => { button.textContent = was; button.disabled = false; }; };

  function signInFace(message = '', canClose = false) {
    const off = account.state === 'none'; closable = off || canClose; // without a server the fields stay shut: nobody should type a password that goes nowhere
    frame(`<h1 id="gateTitle">Đăng nhập</h1>
      ${off ? (/^https:\/\//.test(SIGN_IN_AT) ? `<p class="gate-off">Đăng nhập ở máy chủ dự án.</p><a class="go" href="${esc(SIGN_IN_AT)}">Tới trang đăng nhập</a>` : `<p class="gate-off">Cổng đăng nhập chưa mở trên trang này. Xem trước <a href="${SAMPLE}">dự án mẫu</a>, hoặc mở gói .dcvview bạn được gửi.</p>`) : '<p class="dim">Xem mặt bằng, kết quả và thép của các dự án được chia sẻ cho bạn.</p>'}
      <form novalidate${off && SIGN_IN_AT ? ' hidden' : ''}><fieldset ${off ? 'disabled' : ''}>
        <label for="gateMail">Email</label><input id="gateMail" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        <label for="gatePass">Mật khẩu</label><span class="pass"><input id="gatePass" name="password" type="password" autocomplete="current-password" required><button type="button" data-act="eye" aria-pressed="false" aria-controls="gatePass">Hiện</button></span>
        <p class="gate-say" role="alert" hidden></p>
        <button class="go" type="submit">Đăng nhập</button></fieldset></form>
      <button type="button" class="quiet" data-act="file">Mở gói .dcvview từ máy này</button>${closable ? '<button type="button" class="quiet" data-act="back">Quay lại trang xem</button>'  : ''}
      <dl class="gate-help"><dt>Chưa có tài khoản</dt><dd>Người quản lý dự án gửi lời mời. Chưa có dự án thì <a href="${CONTACT}">liên hệ</a>.</dd><dt>Quên mật khẩu</dt><dd>Nhờ người quản trị gửi đường dẫn đặt lại.</dd><dt>Dữ liệu của bạn</dt><dd><a href="${PRIVACY}">Trang này giữ gì</a></dd></dl>`, { here: 'signIn' });
    say(message); if (!off) host.querySelector('#gateMail').focus({ preventScroll: true });
  }

  let list = [];
  async function projectsFace(canClose = false, why = '') {
    closable = canClose;
    frame(`<h1 id="gateTitle">Dự án</h1><p class="gate-say" role="alert" hidden></p><div class="gate-list" aria-live="polite"><p class="dim">Đang đọc danh sách…</p></div><div class="new" hidden><button type="button" class="side wide" data-act="newProject">Đăng dự án mới từ tệp .dcvview</button><input type="file" id="newProject" hidden></div>
      <footer><span><b>${esc(account.user?.name || account.user?.email)}</b>${account.user?.name ? `<small>${esc(account.user.email)}</small>` : ''}</span><span class="acts"><a href="${PASSWORD}">Đổi mật khẩu</a><button type="button" data-act="out">Đăng xuất</button></span></footer>`, { here: 'projects', note: isAdmin() ? 'admin' : undefined });
    const box = host.querySelector('.gate-list');
    try { list = await projects(); } catch (e) { if (account.state === 'out') return signInFace('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'); box.innerHTML = '<button type="button" class="quiet" data-act="again">Đọc lại danh sách</button>'; return say(e.message); }
    const day = (t) => { const d = new Date(t); return !t || Number.isNaN(d.getTime()) ? '' : 'xuất ' + d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
    if (box.isConnected) box.innerHTML = list.length ? list.map((p, i) => `<div class="row"><button type="button" class="proj" data-act="open" data-i="${i}"${p.version ? '' : ' disabled'}><b>${esc(p.name)}</b><span>${esc([p.role, p.number, p.version ? 'bản ' + p.version : 'chưa có bản phát hành', day(p.builtUtc)].filter(Boolean).join(' · '))}</span></button>${p.manages ? `<a class="side" href="${manageAt(p.id)}" aria-label="Quản lý dự án ${esc(p.name)}">Quản lý</a>` : ''}</div>`).join('') : `<p class="dim">${account.user?.admin ? 'Trên máy chủ chưa có dự án nào.' : 'Chưa có dự án nào được chia sẻ cho bạn. Hỏi kỹ sư phụ trách để được thêm vào.'}</p>`;
    if (!box.isConnected) return; host.querySelector('.new').hidden = !account.user?.publisher || !!account.as; if (why) say(why);
  }

  const expired = () => (account.state === 'out' ? (signInFace('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'), true) : false);
  const manage = createManage({ host, frame, say, busy, expired }), admin = createAdmin({ host, frame, say, busy, expired });
  /** The manager's page of a project, by its id; the list of projects, with the reason, for somebody who does not manage it: false. */
  async function manageFace(id) { let p; try { p = (await projects()).find((x) => x.id === id); } catch (e) { if (!expired()) await projectsFace(!!on.open(), e.message); return false; } if (p?.manages) { closable = false; await manage.open(p); return true; } await projectsFace(!!on.open(), p ? 'Chỉ người quản lý dự án mới mở được trang đó.' : 'Dự án không còn được chia sẻ cho bạn.'); return false; }

  // ---- The one-time link of an invitation (or of a new password) ----
  let token = '';
  async function inviteFace(code) {
    token = code; closable = false; frame('<h1 id="gateTitle">Tạo tài khoản</h1><p class="gate-say" role="alert" hidden></p><p class="dim wait">Đang đọc lời mời…</p>');
    let i; try { i = await invitation(token); } catch (e) { signInFace(e.message); return; }
    frame(`<h1 id="gateTitle">${i.known ? 'Đặt mật khẩu mới' : 'Tạo tài khoản'}</h1><p class="dim">${esc(i.email)}</p><form novalidate data-form="invite"><input type="hidden" name="email" autocomplete="username" value="${esc(i.email)}">
      ${i.known ? '' : `<label for="myName">Họ tên</label><input id="myName" name="name" autocomplete="name" value="${esc(i.name)}">`}${newPassword}<p class="gate-say" role="alert" hidden></p><button class="go" type="submit">${i.known ? 'Lưu mật khẩu' : 'Tạo tài khoản'}</button></form>`);
    host.querySelector(i.known ? '#newPass' : '#myName').focus({ preventScroll: true });
  }
  const newPassword = '<label for="newPass">Mật khẩu mới (từ 10 ký tự)</label><span class="pass"><input id="newPass" name="password" type="password" autocomplete="new-password"><button type="button" data-act="eye" aria-pressed="false" aria-controls="newPass">Hiện</button></span><label for="newPass2">Nhập lại mật khẩu</label><input id="newPass2" name="again" type="password" autocomplete="new-password">';
  function passwordFace() {
    closable = false;
    frame(`<h1 id="gateTitle">Đổi mật khẩu</h1><form novalidate data-form="password"><input type="hidden" name="email" autocomplete="username" value="${esc(account.user?.email)}"><label for="oldPass">Mật khẩu hiện tại</label><input id="oldPass" name="old" type="password" autocomplete="current-password">${newPassword}<p class="gate-say" role="alert" hidden></p><button class="go" type="submit">Đổi mật khẩu</button></form>`, { here: 'password' });
    host.querySelector('#oldPass').focus({ preventScroll: true });
  }
  async function saveNew(f) {
    const invited = f.dataset.form === 'invite', pass = f.password.value; say('');
    if (f.elements.name && !f.elements.name.value.trim()) { say('Nhập họ tên.'); return f.elements.name.focus(); }
    if (!invited && !f.old.value) { say('Nhập mật khẩu hiện tại.'); return f.old.focus(); }
    if (pass.length < 10) { say('Mật khẩu cần từ 10 ký tự.'); return f.password.focus(); }
    if (pass !== f.again.value) { say('Hai lần nhập mật khẩu không giống nhau.'); return f.again.focus(); }
    const done = busy(f.querySelector('.go'), 'Đang lưu…');
    try { if (invited) await acceptInvitation(token, f.elements.name?.value.trim(), pass); else await changePassword(f.old.value, pass); token = ''; f.reset(); await projectsFace(!invited && !!on.open()); on.at(PROJECTS); say(invited ? 'Tài khoản đã sẵn sàng.' : 'Đã đổi mật khẩu. Các máy khác phải đăng nhập lại.', true); }
    catch (x) { if (!expired()) { done(); say(x.message); } }
  }

  host.addEventListener('submit', async (e) => {
    e.preventDefault(); if (e.target.dataset.form === 'add') return manage.add(e.target); if (e.target.dataset.form === 'account') return admin.add(e.target); if (e.target.dataset.form) return saveNew(e.target); const f = e.target, mail = f.email.value.trim(), pass = f.password.value; say('');
    if (!mail || !f.email.checkValidity()) { say('Nhập email, ví dụ ten@congty.vn.'); return f.email.focus(); }
    if (!pass) { say('Nhập mật khẩu.'); return f.password.focus(); }
    const done = busy(f.querySelector('.go'), 'Đang đăng nhập…');
    try { await signIn(mail, pass); f.reset(); await on.signedIn(); }
    catch (x) { done(); say(x.message); if (x.status === 401) { f.password.value = ''; f.password.focus(); } }
  });
  host.addEventListener('change', async (e) => {
    if (e.target.id !== 'newProject') return; const f = e.target.files[0]; e.target.value = ''; if (!f) return; const done = busy(host.querySelector('[data-act=newProject]'), 'Đang đăng…'); say('');
    try { const made = await createProject(f, f.name); await projectsFace(closable); say(`Đã đăng dự án ${made.name}. Vào Quản lý để thêm người xem.`, true); } catch (x) { if (!expired()) { done(); say(x.message); } }
  });
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
    if (act === 'eye') { const i = host.querySelector('#' + b.getAttribute('aria-controls')), show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Ẩn' : 'Hiện'; b.setAttribute('aria-pressed', show); i.focus(); }
    else if (act === 'file') on.file();
    else if (act === 'back') location.hash = VIEW;
    else if (act === 'copy') { const i = host.querySelector('#inviteLink'); i.select(); try { await navigator.clipboard.writeText(i.value); b.textContent = 'Đã chép'; } catch { say('Trình duyệt không cho chép. Chọn đường dẫn rồi chép bằng tay.'); } }
    else if (act === 'again') projectsFace(closable);
    else if (act === 'newProject') host.querySelector('#newProject').click();
    else if (act === 'open') {
      const p = list[b.dataset.i]; say(''); b.classList.add('wait'); host.querySelectorAll('.row button').forEach((x) => { x.disabled = true; });
      try { await on.project(p.id); close(); on.at(projectAt(p.id)); }
      catch (x) { if (account.state === 'out') return signInFace('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'); b.classList.remove('wait'); host.querySelectorAll('.row button').forEach((y) => { y.disabled = y.dataset.act === 'open' && !list[y.dataset.i].version; }); say(x.message); }
    } else if (act === 'out') {
      const done = busy(b, 'Đang đăng xuất…');
      try { await signOut(); on.left(); } catch (x) { done(); say(x.message); } // still signed in: say so rather than look signed out
    }
  });
  addEventListener('keydown', (e) => {
    if (host.hidden) return;
    if (e.key === 'Escape' && ['manage', 'password', 'admin'].includes(face)) { location.hash = PROJECTS; return; }
    if (e.key === 'Escape' && closable) { e.stopPropagation(); if (face === 'projects' && on.open()) location.hash = projectAt(on.open().id); else close(); return; }
    if (e.key !== 'Tab') return; // the page behind is out of reach while this screen is up
    const all = [...host.querySelectorAll('a[href],button,input,select')].filter((x) => !x.matches(':disabled') && x.offsetParent), first = all[0], last = all[all.length - 1];
    if (!host.contains(document.activeElement)) { e.preventDefault(); first.focus(); } else if (e.shiftKey && (document.activeElement === first || document.activeElement.matches('.gate-card'))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  function close() { lock(false); host.innerHTML = ''; }
  return { get title() { return `${host.querySelector('#gateTitle')?.textContent || 'Đăng nhập'} · dcviet`; }, signIn: signInFace, invite: inviteFace, projects: projectsFace, password: passwordFace, manage: manageFace, admin: () => { closable = false; return admin.open(); }, close, get isOpen() { return !host.hidden; } };
}
