// The screen in front of the page: sign in, take up an invitation, choose a project; the manager's screen of a project is manage.js. Drawing and typing only; the server is in account.js.
import { LEAD, account, isLead, signIn, signOut, projects, invitation, acceptInvitation, changePassword, deleteAccount, readPacks, publishAsked, toldOf } from './account.js';
import { CONTACT, LEAVE, PASSWORD, PRIVACY, PROJECTS, SAMPLE, VIEW, esc, manageAt, newPassword, pageLinks, passwordTyped, projectAt, showTyped } from './nav.js';
import { askFirst, createManage } from './manage.js';
import { SIGN_IN_AT } from './site-info.js';
import { onPaper } from './theme.js';
/** on: { project(id), open(), file(), signedIn(), left(why) }; project answers when the project is on the screen, or throws with a message for the reader; open tells the project behind this screen, { id, name }, if any; signedIn goes to the page asked for. */
export function createGate(host, on) {
  let art = null, closable = false, face = ''; // face: the page in front, as its link is called
  const lock = (yes) => { host.hidden = !yes; document.body.classList.toggle('gated', yes); onPaper(); };
  const frame = (inner, { wide = false, here = '', note = 'chỉ xem' } = {}) => {
    host.classList.toggle('wide', wide); face = here; host.scrollTop = 0;
    host.innerHTML = `<div class="sheet-frame"></div>${pageLinks(here, on.open())}<div class="gate-art"></div><section class="gate-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="gateTitle"><header><b>Hồ sơ kết cấu</b>${note ? `<span>${esc(note)}</span>` : ''}</header>${inner}</section>`;
    art ||= picture(); host.querySelector('.gate-art').replaceWith(art.el); lock(true); host.querySelector('.gate-card').focus({ preventScroll: true }); // the keys (Esc, Tab) work from here, and a screen reader reads the title
  };
  /** One floor of the made-up house, turning (floor-turn.js); it stays the same one while the screens in front change. */
  function picture() {
    const el = document.createElement('div'); let stop = null, gone = false; el.className = 'gate-art'; el.innerHTML = '<img src="./anh-mat-bang.webp" width="1440" height="900" alt="Mặt bằng minh họa" decoding="async">';
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) import('./floor-turn.js').then((m) => { if (!gone) stop = m.turnFloor(el, host); }, () => {}); // without it the still picture stays
    return { el, stop() { gone = true; stop?.(); } };
  }
  const say = (text, good = false) => { const e = host.querySelector('.gate-say'); if (e) { e.textContent = text || ''; e.hidden = !text; e.classList.toggle('good', good); if (text) e.scrollIntoView({ block: 'nearest' }); } };
  const busy = (button, text) => { const was = button.textContent; button.textContent = text; button.disabled = true; return () => { button.textContent = was; button.disabled = false; }; };

  const LEFT = 'Đã xóa tài khoản.';
  function signInFace(message = '', canClose = false, aim = 'Xem các dự án được chia sẻ với bạn.') {
    const off = account.state === 'none'; closable = canClose; // without a server the fields stay shut: nobody should type a password that goes nowhere
    frame(`<h1 id="gateTitle">Đăng nhập</h1>
      ${off ? (/^https:\/\//.test(SIGN_IN_AT) ? `<p class="dim">Dự án được chia sẻ nằm ở một trang riêng.</p><a class="go" href="${esc(SIGN_IN_AT)}">Tới trang đăng nhập</a>` : `<p class="gate-off">Cổng đăng nhập chưa mở trên trang này. Xem trước <a href="${SAMPLE}">dự án mẫu</a>, hoặc mở tệp .dcvview bạn được gửi.</p>`) : `<p class="dim">${esc(aim)}</p>`}
      <form novalidate${off && SIGN_IN_AT ? ' hidden' : ''}><fieldset ${off ? 'disabled' : ''}>
        <label for="gateMail">Email</label><input id="gateMail" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        <label for="gatePass">Mật khẩu</label><span class="pass"><input id="gatePass" name="password" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required><button type="button" data-act="eye" aria-pressed="false" aria-controls="gatePass">Hiện</button></span>
        <p class="gate-say" role="alert" hidden></p>
        <button class="go" type="submit">Đăng nhập</button></fieldset></form>
      <button type="button" class="quiet" data-act="file">Mở tệp .dcvview, không cần tài khoản</button>${closable ? '<button type="button" class="quiet" data-act="back">Quay lại phần đang xem</button>'  : ''}
      <dl class="gate-help"><dt>Chưa có tài khoản</dt><dd>Liên hệ người quản lý dự án để nhận lời mời.</dd><dt>Quên mật khẩu</dt><dd><a href="${CONTACT}">Liên hệ</a> để nhận đường dẫn đặt lại.</dd><dt>Quyền riêng tư</dt><dd><a href="${PRIVACY}">Trang này lưu gì</a></dd></dl>`, { here: 'signIn', note: '' });
    say(message, message === LEFT); if (!off) host.querySelector('#gateMail').focus({ preventScroll: true });
  }

  let list = [];
  async function projectsFace(canClose = false, why = '') {
    closable = canClose;
    frame(`<h1 id="gateTitle">Dự án</h1><p class="gate-say" role="alert" hidden></p><div class="gate-list" aria-live="polite"><p class="dim">Đang đọc danh sách…</p></div><div class="new" hidden><button type="button" class="side wide" data-act="newProject">Đăng các tệp .dcvview</button><input type="file" id="newProject" multiple hidden><div class="apart" aria-live="polite"></div></div>
      <footer><span><b>${esc(account.user?.name || account.user?.email)}</b>${account.user?.name ? `<small>${esc(account.user.email)}</small>` : ''}</span><span class="acts"><a href="${PASSWORD}">Đổi mật khẩu</a><button type="button" data-act="out">Đăng xuất</button></span></footer>`, { here: 'projects', note: isLead() ? LEAD : undefined });
    const box = host.querySelector('.gate-list');
    try { list = await projects(); } catch (e) { if (account.state === 'out') return signInFace('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'); box.innerHTML = '<button type="button" class="quiet" data-act="again">Đọc lại danh sách</button>'; return say(e.message); }
    const day = (t) => { const d = new Date(t); return !t || Number.isNaN(d.getTime()) ? '' : 'xuất ' + d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
    if (box.isConnected) box.innerHTML = list.length ? list.map((p, i) => `<div class="row"><button type="button" class="proj" data-act="open" data-i="${i}"${p.version ? '' : ' disabled'}><b>${esc(p.name)}${p.news ? ` <mark>${p.news} tin báo lỗi</mark>` : ''}</b><span>${esc([p.role, p.number, p.version ? 'bản ' + p.version : 'chưa có bản phát hành', day(p.builtUtc)].filter(Boolean).join(' · '))}</span></button>${p.manages ? `<a class="side" href="${manageAt(p.id)}" aria-label="Quản lý dự án ${esc(p.name)}">Quản lý</a>` : ''}</div>`).join('') : `<p class="dim">${isLead() ? 'Chưa có dự án nào.' : 'Chưa có dự án nào được chia sẻ cho bạn. Hỏi kỹ sư phụ trách để được thêm vào.'}</p>`;
    if (!box.isConnected) return; host.querySelector('.new').hidden = !isLead(); if (why) say(why);
  }

  const expired = () => (account.state === 'out' ? (signInFace('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'), true) : false);
  const manage = createManage({ host, frame, say, busy, expired, gone: async (p) => { const told = `Đã xóa dự án ${p.name}.`; if (on.open()?.id === p.id) return on.left(told); await projectsFace(!!on.open()); on.at(PROJECTS); say(told, true); } });
  /** The manager's page of a project, by its id; the list of projects, with the reason, for somebody who does not manage it: false. */
  async function manageFace(id) { let p; try { p = (await projects()).find((x) => x.id === id); } catch (e) { if (!expired()) await projectsFace(!!on.open(), e.message); return false; } if (p?.manages) { closable = false; await manage.open(p); return true; } await projectsFace(!!on.open(), p ? `Chỉ ${LEAD} mới mở được trang đó.` : 'Dự án không còn được chia sẻ cho bạn.'); return false; }

  // ---- The one-time link of an invitation (or of a new password) ----
  let token = '';
  async function inviteFace(code) {
    token = code; closable = false; frame('<h1 id="gateTitle">Tạo tài khoản</h1><p class="gate-say" role="alert" hidden></p><p class="dim wait">Đang đọc lời mời…</p>');
    let i; try { i = await invitation(token); } catch (e) { signInFace(e.message); return; }
    frame(`<h1 id="gateTitle">${i.known ? 'Đặt mật khẩu mới' : 'Tạo tài khoản'}</h1><p class="dim">${esc(i.email)}</p><form novalidate data-form="invite"><input type="hidden" name="email" autocomplete="username" value="${esc(i.email)}">
      ${i.known ? '' : `<label for="myName">Họ tên</label><input id="myName" name="name" autocomplete="name" value="${esc(i.name)}">`}${newPassword()}<p class="gate-say" role="alert" hidden></p><button class="go" type="submit">${i.known ? 'Lưu mật khẩu' : 'Tạo tài khoản'}</button></form>`);
    host.querySelector(i.known ? '#newPass' : '#myName').focus({ preventScroll: true });
  }
  function passwordFace() {
    closable = false;
    frame(`<h1 id="gateTitle">Đổi mật khẩu</h1><form novalidate data-form="password"><input type="hidden" name="email" autocomplete="username" value="${esc(account.user?.email)}"><label for="oldPass">Mật khẩu hiện tại</label><input id="oldPass" name="old" type="password" autocomplete="current-password">${newPassword()}<p class="gate-say" role="alert" hidden></p><button class="go" type="submit">Đổi mật khẩu</button></form><button type="button" class="quiet" data-act="leave">Xóa tài khoản này</button>`, { here: 'password' });
    host.querySelector('#oldPass').focus({ preventScroll: true });
  }
  function leaveFace() {
    frame(`<h1 id="gateTitle">Xóa tài khoản</h1><p class="dim">${esc(account.user?.email)}</p><p>${isLead() ? 'Các dự án vẫn ở lại máy chủ; quản trị viên cấp quyền cho người khác.' : 'Bạn sẽ ra khỏi mọi dự án.'} Mọi báo lỗi, ý kiến và ảnh bạn đã gửi cũng bị xóa. Không lấy lại được.</p><form novalidate data-form="leave"><input type="hidden" name="email" autocomplete="username" value="${esc(account.user?.email)}"><label for="oldPass">Mật khẩu</label><input id="oldPass" name="old" type="password" autocomplete="current-password"><p class="gate-say" role="alert" hidden></p><button class="go" type="submit">Xóa tài khoản</button></form><button type="button" class="quiet" data-act="stay">Không xóa</button>`, { here: 'password' });
    host.querySelector('#oldPass').focus({ preventScroll: true });
  }
  async function leaveForGood(f) {
    if (!f.old.value) { say('Nhập mật khẩu.'); return f.old.focus(); } const done = busy(f.querySelector('.go'), 'Đang xóa…');
    try { await deleteAccount(f.old.value); on.left(LEFT); } catch (x) { if (!expired()) { done(); say(x.message); } }
  }
  async function saveNew(f) {
    const invited = f.dataset.form === 'invite', pass = f.password.value; say('');
    if (f.elements.name && !f.elements.name.value.trim()) { say('Nhập họ tên.'); return f.elements.name.focus(); }
    if (!invited && !f.old.value) { say('Nhập mật khẩu hiện tại.'); return f.old.focus(); }
    if (!passwordTyped(f, say)) return;
    const done = busy(f.querySelector('.go'), 'Đang lưu…');
    try { if (invited) await acceptInvitation(token, f.elements.name?.value.trim(), pass); else await changePassword(f.old.value, pass); token = ''; f.reset(); await projectsFace(!invited && !!on.open()); on.at(PROJECTS); say(invited ? 'Tài khoản đã sẵn sàng.' : 'Đã đổi mật khẩu. Các máy khác phải đăng nhập lại.', true); }
    catch (x) { if (invited || !expired()) { done(); say(x.message); } } // somebody invited has no session yet that could have ended
  }

  host.addEventListener('submit', async (e) => {
    e.preventDefault(); if (e.target.dataset.form === 'add') return manage.add(e.target); if (e.target.dataset.form === 'leave') return leaveForGood(e.target); if (e.target.dataset.form) return saveNew(e.target); const f = e.target, mail = f.email.value.trim(), pass = f.password.value; say('');
    if (!mail || !f.email.checkValidity()) { say('Nhập email, ví dụ ten@congty.vn.'); return f.email.focus(); }
    if (!pass) { say('Nhập mật khẩu.'); return f.password.focus(); }
    const done = busy(f.querySelector('.go'), 'Đang đăng nhập…');
    try { await signIn(mail, pass); f.reset(); await on.signedIn(); }
    catch (x) { done(); say(x.message); if (x.status === 401) { f.password.value = ''; f.password.focus(); } }
  });
  host.addEventListener('change', async (e) => {
    if (e.target.id !== 'newProject') return; const files = [...e.target.files], b = host.querySelector('[data-act=newProject]'); e.target.value = ''; if (!files.length) return; const done = busy(b, 'Đang đọc tệp…'); say('');
    try { // every file goes to the project it is of, whichever that is
      const read = await readPacks(files), r = await publishAsked(read.packs, await projects(), (odd) => askFirst(host.querySelector('.apart'), odd), (i, n) => { b.textContent = n > 1 ? `Đang đăng ${i}/${n}…` : 'Đang đăng…'; }); r.failed.unshift(...read.failed);
      if (r.made.length || r.added.length) await projectsFace(closable); else done(); say(toldOf(r), !r.failed.length);
    } catch (x) { if (!expired()) { done(); say(x.message); } }
  });
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
    if (act === 'eye') showTyped(b, host);
    else if (act === 'file') on.file(); else if (act === 'leave') location.hash = LEAVE; else if (act === 'stay') location.hash = PASSWORD;
    else if (act === 'back') location.hash = VIEW;
    else if (act === 'copy') { const i = host.querySelector('#inviteLink'); i.select(); try { await navigator.clipboard.writeText(i.value); b.textContent = 'Đã sao chép'; } catch { say('Trình duyệt không cho chép. Chọn đường dẫn rồi chép bằng tay.'); } }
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
    if (e.key === 'Escape' && ['manage', 'password'].includes(face)) { location.hash = PROJECTS; return; }
    if (e.key === 'Escape' && closable) { e.stopPropagation(); if (face === 'projects' && on.open()) location.hash = projectAt(on.open().id); else close(); return; }
    if (e.key !== 'Tab') return; // the page behind is out of reach while this screen is up
    const all = [...host.querySelectorAll('a[href],button,input,select')].filter((x) => !x.matches(':disabled') && x.offsetParent), first = all[0], last = all[all.length - 1];
    if (!host.contains(document.activeElement)) { e.preventDefault(); first.focus(); } else if (e.shiftKey && (document.activeElement === first || document.activeElement.matches('.gate-card'))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  function close() { art?.stop(); art = null; lock(false); host.innerHTML = ''; }
  /** Light to dark and back: the floor is drawn again. */
  function repaint() { if (!art) return; art.stop(); const was = art.el; art = picture(); was.replaceWith(art.el); }
  return { repaint, get title() { return `${host.querySelector('#gateTitle')?.textContent || 'Đăng nhập'} · DCFrame`; }, signIn: signInFace, invite: inviteFace, projects: projectsFace, password: passwordFace, leave: leaveFace, manage: manageFace, close, get isOpen() { return !host.hidden; } };
}
