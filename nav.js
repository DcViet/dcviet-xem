// What joins the pages (spec docs/specs/web-sign-in.md, WSI-R30...R34): their addresses, the row of links on top of each, the choice of the role to see them as. Words only; app.js goes to an address.
//   #/  the opening page · #/dang-nhap · #/du-an  the projects · #/du-an/<id>  the project itself · #/du-an/<id>/quan-ly · #/mat-khau · #/mat-khau/xoa  one's own account, to delete it · #/xem  a package or the sample, without an account · #/du-an-mau (before: #/nha-mau)  the made-up building, always · #/gioi-thieu, #/huong-dan, #/tai-ve, #/lien-he, #/quyen-rieng-tu, #/xoa-tai-khoan  about dcviet (site.js)
import { LEAD, account } from './account.js';
/** The word that the page goes on below; pressed, it goes there. what: the attribute the page listens for. */
export const cue = (what) => `<button type="button" class="cue" ${what}><svg viewBox="0 0 16 24" width="18" height="27" aria-hidden="true"><rect x=".75" y=".75" width="14.5" height="22.5" rx="7.25"/><path d="M8 5.5v4"/></svg>cuộn xuống</button>`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const HOME = '#/', SIGN_IN = '#/dang-nhap', PROJECTS = '#/du-an', PASSWORD = '#/mat-khau', LEAVE = '#/mat-khau/xoa', VIEW = '#/xem', SAMPLE = '#/du-an-mau', ABOUT = '#/gioi-thieu', GUIDE = '#/huong-dan', GET = '#/tai-ve', CONTACT = '#/lien-he', PRIVACY = '#/quyen-rieng-tu', REMOVE = '#/xoa-tai-khoan';
export const projectAt = (id) => `${PROJECTS}/${id}`, manageAt = (id) => projectAt(id) + '/quan-ly';
/** The parts of an address: { page, id }. No address at all is '', an address nobody knows is 'lost'. */
export function readAddress(hash) {
  const [, id, manage] = /^#\/du-an\/([a-f0-9]{16})(\/quan-ly)?$/.exec(hash) || []; if (id) return { page: manage ? 'manage' : 'project', id };
  return { page: { [HOME]: 'home', [SIGN_IN]: 'signIn', '#dang-nhap': 'signIn', [PROJECTS]: 'projects', [PASSWORD]: 'password', [LEAVE]: 'leave', [VIEW]: 'view', [SAMPLE]: 'sample', '#/nha-mau': 'sample', [ABOUT]: 'about', [GUIDE]: 'guide', [GET]: 'get', [CONTACT]: 'contact', [PRIVACY]: 'privacy', [REMOVE]: 'remove' }[hash] || (/^#\/./.test(hash) ? 'lost' : '') };
}
/** For those who run the projects: the pages as another role has them. The server filters what is sent; this only asks. */
export const roleChooser = () => (!account.user?.lead ? '' : `<label class="as${account.as ? ' other' : ''}"><span>Xem như</span><select data-as aria-label="Xem trang như vai trò">${[{ id: '', name: LEAD }, ...account.user.roles].map((r) => `<option value="${esc(r.id)}"${r.id === account.as ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>`);
/** The logo of dcviet, one drawing for every size: a square plate with the letter D cut out and its upper right corner set apart (../logo-net.svg; spec WST-R53). The colours can be set by --logo-pen and --logo-mark. index.html holds the same drawing. */
export const MARK = '<svg class="logo" aria-hidden="true" viewBox="0 0 200 200"><path d="M0 0H121L200 79V200H46L0 154ZM32 32H82A68 68 0 0 1 82 168H32Z" fill="var(--logo-pen,#1b3c86)" fill-rule="evenodd"/><path d="M138 0H200V62Z" fill="var(--logo-mark,#c8420c)"/></svg>';
/** Light or dark, on every page: app.js (and the admin's page) listens for data-tone. */
export const TONE = '<button type="button" class="tone" data-tone title="Chế độ sáng / tối" aria-label="Chế độ sáng / tối"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button>';
/** back: something of the reader's own (a package, the running program) is on the screen behind the pages, without an account: the row of links leads back to it. */
const behind = { back: false };
export function setBehind(back) { behind.back = !!back; document.querySelectorAll('.pages .back').forEach((e) => { e.hidden = !back; }); }
/** The row of links on top of every page but the console; here: the page in front; open: the project on the screen behind, { id, name }; role: with the choice of the role. On a narrow screen: the name, the page in front and a button that opens the rest. */
export function pageLinks(here, open, role = true) {
  const link = (to, text, on, kind = '', more = '') => `<a href="${to}"${on ? ' aria-current="page"' : ''}${kind ? ` class="${kind}"` : ''}${more}>${esc(text)}</a>`, signed = account.state === 'in';
  const site = link(ABOUT, 'Giới thiệu', here === 'about') + link(GUIDE, 'Hướng dẫn', here === 'guide') + link(GET, 'Tải về', here === 'get') + link(CONTACT, 'Liên hệ', here === 'contact');
  const work = signed ? link(PROJECTS, 'Dự án', here === 'projects' || here === 'manage') + (open ? link(projectAt(open.id), open.name, false, 'open') : '') : '';
  return `<nav class="pages" aria-label="Các trang"><div><a href="${HOME}" class="home" aria-label="DCFrame, trang chủ">${MARK}DCFrame</a>${work || link(HOME, 'Trang chủ', here === 'home') + site}<i></i>${work ? site : link(VIEW, 'Đang xem', false, 'back', behind.back ? '' : ' hidden') + link(SAMPLE, 'Dự án mẫu') + link(SIGN_IN, 'Đăng nhập', here === 'signIn', 'enter')}${TONE}<button type="button" class="more" data-nav aria-expanded="false">Menu</button></div>${role ? roleChooser() : ''}</nav>`;
}
/** Opens and shuts the row of links on a narrow screen; a press elsewhere or Esc shuts it. */
export function navMenu() {
  const shut = () => document.querySelectorAll('.pages.open').forEach((n) => { n.classList.remove('open'); const b = n.querySelector('[data-nav]'); b.setAttribute('aria-expanded', 'false'); b.textContent = 'Menu'; });
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-nav]'), n = b?.closest('.pages'), open = n && !n.classList.contains('open'); if (!b && e.target.closest?.('.pages.open') && !e.target.closest('a')) return; shut(); if (open) { n.classList.add('open'); b.setAttribute('aria-expanded', 'true'); b.textContent = 'Đóng'; } });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const b = document.querySelector('.pages.open [data-nav]'); if (b) { e.stopPropagation(); shut(); b.focus(); } }, true);
}
/** The foot of the public pages: every page once more, and what dcviet is, as the title block of a drawing. */
export function siteFoot() {
  const col = (name, list) => `<div><small>${name}</small>${list.map(([to, text]) => `<a href="${to}">${text}</a>`).join('')}</div>`;
  return `<footer class="foot"><div class="cols"><div class="brand-of">${MARK}<b>DCFrame</b><small>by dcviet</small><span>Môi trường thiết kế kết cấu<br>cho kỹ sư và AI.</span></div>${col('Phần mềm', [[HOME, 'Trang chủ'], [ABOUT, 'Giới thiệu'], [GUIDE, 'Hướng dẫn']])}${col('Bắt đầu', [[GET, 'Tải về'], [SAMPLE, 'Dự án mẫu'], account.state === 'in' ? [PROJECTS, 'Dự án của bạn'] : [SIGN_IN, 'Đăng nhập']])}${col('Thông tin', [[CONTACT, 'Liên hệ'], [PRIVACY, 'Quyền riêng tư']])}</div>
    <p><span>© 2026 dcviet Engineering</span><span>TCVN 5574:2018</span><span>ETABS · Revit · SAFE 22</span></p></footer>`;
}
/** The menu of the person signed in, in the project itself: the way to every other page. */
export const personMenu = (open) => `<header><b>${esc(account.user?.name || account.user?.email)}</b><small>${esc([account.user?.name && account.user.email, account.user?.lead && LEAD].filter(Boolean).join(' · '))}</small></header>${[[PROJECTS, 'Dự án'], open?.manages && [manageAt(open.id), 'Quản lý dự án này'], [PASSWORD, 'Đổi mật khẩu'], [HOME, 'Trang chủ'], [GUIDE, 'Hướng dẫn']].filter(Boolean).map(([to, text]) => `<a href="${to}">${esc(text)}</a>`).join('')}<button type="button" data-out>Đăng xuất</button>`;
/** A one-time link to hand on. */
export const linkBox = (email, code, what = 'Dùng một lần, hết hạn sau 7 ngày; ai mở trước thì người đó đặt mật khẩu.') => `<div class="invite"><label for="inviteLink">Gửi đường dẫn này cho ${esc(email)}. ${esc(what)}</label><span class="pass"><input id="inviteLink" readonly value="${esc(`${location.origin}/#moi=${code}`)}"><button type="button" data-act="copy">Sao chép</button></span></div>`;

/** The fields of a new password, typed twice: six to eight characters, or a long one. No maxlength: it would cut a longer one short without a word. */
export const newPassword = (long = false) => { const more = ' autocapitalize="none" spellcheck="false"' + (long ? '' : ' class="brief-pass"'); return `<label for="newPass">${long ? 'Mật khẩu mới (từ 10 ký tự)' : 'Mật khẩu mới (6 đến 8 ký tự)'}</label><span class="pass"><input id="newPass" name="password" type="password" autocomplete="new-password"${more}><button type="button" data-act="eye" aria-pressed="false" aria-controls="newPass">Hiện</button></span><label for="newPass2">Nhập lại</label><input id="newPass2" name="again" type="password" autocomplete="new-password"${more}>`; };
/** Whether those fields are filled in as asked; else a word to the reader and the cursor in the field. The server checks again. */
export function passwordTyped(f, say) { const p = f.password.value, n = [...p.normalize('NFKC')].length, short = f.password.classList.contains('brief-pass'); if (short ? n < 6 || n > 8 : p.length < 10) { say(short ? 'Mật khẩu từ 6 đến 8 ký tự.' : 'Mật khẩu cần từ 10 ký tự.'); f.password.focus(); return false; } if (p !== f.again.value) { say('Hai lần nhập không giống nhau.'); f.again.focus(); return false; } return true; }
/** The button beside a password field that shows what is typed. */
export const showTyped = (b, host) => { const i = host.querySelector('#' + b.getAttribute('aria-controls')), show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Ẩn' : 'Hiện'; b.setAttribute('aria-pressed', show); i.focus(); };
