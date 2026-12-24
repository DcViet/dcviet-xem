// The screen in front of the page: sign in, then choose a project. Drawing and typing only; the server is in account.js.
import { account, signIn, signOut, projects } from './account.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GLYPH = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="round"><path d="M4 5h16M4 19h16M12 5v14"/><path d="M7 9l-3 3 3 3M17 9l3 3-3 3"/></svg>';

/** A continuous beam with its bars and the shape of its moment: an ornament, not data. */
function picture() {
  const spans = [[40, 330], [330, 700]], y0 = 150, y1 = 214; let ties = '', curve = 'M40 150';
  for (const [a, b] of spans) {
    const l = b - a, step = (t) => (t < 0.25 || t > 0.75 ? 9 : 18);
    for (let x = a + 12; x < b - 8; x += step((x - a) / l)) ties += `M${x.toFixed(1)} ${y0 + 6}V${y1 - 6}`;
  }
  curve = 'M40 182C90 262 200 300 262 214S318 70 330 62C342 70 372 130 420 214S600 300 700 182';
  return `<svg class="gate-pic" viewBox="0 0 740 340" fill="none" aria-hidden="true"><path class="p-sup" d="M28 ${y1}h24v60h-24zM318 ${y1}h24v60h-24zM688 ${y1}h24v60h-24z"/><path class="p-con" d="M28 ${y0}H712V${y1}H28z"/>
    <path class="p-tie" d="${ties}"/><path class="p-top draw" pathLength="1" d="M36 ${y0 + 34}V${y0 + 8}H704V${y0 + 34}"/><path class="p-top draw" pathLength="1" d="M236 ${y0 + 15}H432"/><path class="p-bot draw" pathLength="1" d="M36 ${y1 - 8}H704"/><path class="p-bot draw" pathLength="1" d="M92 ${y1 - 15}H262M420 ${y1 - 15}H628"/>
    <path class="p-m draw" pathLength="1" d="${curve}"/></svg>`;
}

/** on: { project(id, name), file(), theme(), left() }; project answers when the project is on the screen, or throws with a message for the reader. */
export function createGate(host, on) {
  let closable = false;
  const lock = (yes) => { host.hidden = !yes; document.body.classList.toggle('gated', yes); };
  const frame = (inner) => {
    host.innerHTML = `<div class="gate-art">${picture()}</div><section class="gate-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="gateTitle"><header><span class="brand">${GLYPH}<b>dcviet</b></span><button type="button" class="tone" data-act="theme" title="Chế độ sáng / tối" aria-label="Chế độ sáng / tối"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button></header>${inner}</section>`;
    lock(true); host.querySelector('.gate-card').focus({ preventScroll: true }); // the keys (Esc, Tab) work from here, and a screen reader reads the title
  };
  const say = (text) => { const e = host.querySelector('.gate-say'); if (e) { e.textContent = text || ''; e.hidden = !text; } };
  const busy = (button, text) => { const was = button.textContent; button.textContent = text; button.disabled = true; return () => { button.textContent = was; button.disabled = false; }; };

  function signInFace(message = '', canClose = false) {
    const off = account.state === 'none'; closable = off || canClose; // without a server the fields stay shut: nobody should type a password that goes nowhere
    frame(`<h1 id="gateTitle">Đăng nhập</h1>
      ${off ? '<p class="gate-off">Trang này chưa nối máy chủ đăng nhập. Hiện xem dự án bằng gói .dcvview.</p>' : '<p class="dim">Xem mặt bằng, kết quả và thép của các dự án được chia sẻ cho bạn.</p>'}
      <form novalidate><fieldset ${off ? 'disabled' : ''}>
        <label for="gateMail">Email</label><input id="gateMail" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        <label for="gatePass">Mật khẩu</label><span class="pass"><input id="gatePass" name="password" type="password" autocomplete="current-password" required><button type="button" data-act="eye" aria-pressed="false" aria-controls="gatePass">Hiện</button></span>
        <p class="gate-say" role="alert" hidden></p>
        <button class="go" type="submit">Đăng nhập</button></fieldset></form>
      <button type="button" class="quiet" data-act="file">Mở gói .dcvview từ máy này</button>${closable ? '<button type="button" class="quiet" data-act="back">Quay lại trang xem</button>' : ''}`);
    say(message); if (!off) host.querySelector('#gateMail').focus({ preventScroll: true });
  }

  let list = [];
  async function projectsFace(canClose = false) {
    closable = canClose;
    frame(`<h1 id="gateTitle">Dự án</h1><p class="gate-say" role="alert" hidden></p><div class="gate-list" aria-live="polite"><p class="dim">Đang đọc danh sách…</p></div>
      <footer><span><b>${esc(account.user?.name || account.user?.email)}</b>${account.user?.name ? `<small>${esc(account.user.email)}</small>` : ''}</span><button type="button" data-act="out">Đăng xuất</button></footer>${canClose ? '<button type="button" class="quiet" data-act="back">Quay lại dự án đang xem</button>' : ''}`);
    const box = host.querySelector('.gate-list');
    try { list = await projects(); } catch (e) { if (account.state === 'out') return signInFace('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'); box.innerHTML = '<button type="button" class="quiet" data-act="again">Đọc lại danh sách</button>'; return say(e.message); }
    const day = (t) => { const d = new Date(t); return Number.isNaN(d.getTime()) ? '' : 'đăng ' + d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
    if (box.isConnected) box.innerHTML = list.length ? list.map((p, i) => `<button type="button" class="proj" data-act="open" data-i="${i}"><b>${esc(p.name)}</b><span>${esc([p.number, day(p.builtUtc)].filter(Boolean).join(' · '))}</span></button>`).join('') : '<p class="dim">Chưa có dự án nào được chia sẻ cho bạn. Hỏi kỹ sư phụ trách để được thêm vào.</p>';
  }

  host.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, mail = f.email.value.trim(), pass = f.password.value; say('');
    if (!mail || !f.email.checkValidity()) { say('Nhập email, ví dụ ten@congty.vn.'); return f.email.focus(); }
    if (!pass) { say('Nhập mật khẩu.'); return f.password.focus(); }
    const done = busy(f.querySelector('.go'), 'Đang đăng nhập…');
    try { await signIn(mail, pass); f.reset(); await projectsFace(); }
    catch (x) { done(); say(x.message); if (x.status === 401) { f.password.value = ''; f.password.focus(); } }
  });
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
    if (act === 'eye') { const i = host.querySelector('#gatePass'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Ẩn' : 'Hiện'; b.setAttribute('aria-pressed', show); i.focus(); }
    else if (act === 'theme') on.theme();
    else if (act === 'file') on.file();
    else if (act === 'back') close();
    else if (act === 'again') projectsFace(closable);
    else if (act === 'open') {
      const p = list[b.dataset.i]; say(''); b.classList.add('wait'); host.querySelectorAll('.proj').forEach((x) => { x.disabled = true; });
      try { await on.project(p.id, p.name); close(); }
      catch (x) { if (account.state === 'out') return signInFace('Phiên đăng nhập đã hết. Đăng nhập lại để xem tiếp.'); b.classList.remove('wait'); host.querySelectorAll('.proj').forEach((y) => { y.disabled = false; }); say(x.message); }
    } else if (act === 'out') {
      const done = busy(b, 'Đang đăng xuất…');
      try { await signOut(); on.left(); } catch (x) { done(); say(x.message); } // still signed in: say so rather than look signed out
    }
  });
  addEventListener('keydown', (e) => {
    if (host.hidden) return;
    if (e.key === 'Escape' && closable) { e.stopPropagation(); return close(); }
    if (e.key !== 'Tab') return; // the page behind is out of reach while this screen is up
    const all = [...host.querySelectorAll('button,input')].filter((x) => !x.matches(':disabled') && x.offsetParent), first = all[0], last = all[all.length - 1];
    if (!host.contains(document.activeElement)) { e.preventDefault(); first.focus(); } else if (e.shiftKey && (document.activeElement === first || document.activeElement.matches('.gate-card'))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  function close() { lock(false); host.innerHTML = ''; }
  return { signIn: signInFace, projects: projectsFace, close, get isOpen() { return !host.hidden; } };
}
