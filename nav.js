// What joins the pages (spec docs/specs/web-sign-in.md, WSI-R30...R34): their addresses, the row of links on top of each, the choice of the role to see them as. Words only; app.js goes to an address.
//   #/  the opening page · #/dang-nhap · #/du-an  the projects · #/du-an/<id>  the project itself · #/du-an/<id>/quan-ly · #/quan-tri  the admin · #/mat-khau · #/xem  a package or the sample, without an account · #/du-an-mau (before: #/nha-mau)  the made-up building, always · #/gioi-thieu, #/huong-dan, #/tai-ve, #/lien-he, #/quyen-rieng-tu  about dcviet (site.js)
import { account, isAdmin } from './account.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const HOME = '#/', SIGN_IN = '#/dang-nhap', PROJECTS = '#/du-an', ADMIN = '#/quan-tri', PASSWORD = '#/mat-khau', VIEW = '#/xem', SAMPLE = '#/du-an-mau', ABOUT = '#/gioi-thieu', GUIDE = '#/huong-dan', GET = '#/tai-ve', CONTACT = '#/lien-he', PRIVACY = '#/quyen-rieng-tu';
export const projectAt = (id) => `${PROJECTS}/${id}`, manageAt = (id) => projectAt(id) + '/quan-ly';
/** The parts of an address: { page, id }. No address at all is '', an address nobody knows is 'lost'. */
export function readAddress(hash) {
  const [, id, manage] = /^#\/du-an\/([a-f0-9]{16})(\/quan-ly)?$/.exec(hash) || []; if (id) return { page: manage ? 'manage' : 'project', id };
  return { page: { [HOME]: 'home', [SIGN_IN]: 'signIn', '#dang-nhap': 'signIn', [PROJECTS]: 'projects', [ADMIN]: 'admin', [PASSWORD]: 'password', [VIEW]: 'view', [SAMPLE]: 'sample', '#/nha-mau': 'sample', [ABOUT]: 'about', [GUIDE]: 'guide', [GET]: 'get', [CONTACT]: 'contact', [PRIVACY]: 'privacy' }[hash] || (/^#\/./.test(hash) ? 'lost' : '') };
}
/** For the admin alone: the pages as another role has them. The server filters what is sent; this only asks. */
export const roleChooser = () => (!account.user?.admin ? '' : `<label class="as${account.as ? ' other' : ''}"><span>Xem như</span><select data-as aria-label="Xem trang như vai trò">${[{ id: '', name: 'Admin' }, ...account.user.roles].map((r) => `<option value="${esc(r.id)}"${r.id === account.as ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>`);
/** back: something of the reader's own (a package, the running program) is on the screen behind the pages, without an account: the row of links leads back to it. */
const behind = { back: false };
export function setBehind(back) { behind.back = !!back; document.querySelectorAll('.pages .back').forEach((e) => { e.hidden = !back; }); }
/** The row of links on top of every page but the console; here: the page in front; open: the project on the screen behind, { id, name }; role: with the choice of the role. On a narrow screen: the name, the page in front and a button that opens the rest. */
export function pageLinks(here, open, role = true) {
  const link = (to, text, on, kind = '', more = '') => `<a href="${to}"${on ? ' aria-current="page"' : ''}${kind ? ` class="${kind}"` : ''}${more}>${esc(text)}</a>`, signed = account.state === 'in';
  const site = link(ABOUT, 'Giới thiệu', here === 'about') + link(GUIDE, 'Hướng dẫn', here === 'guide') + link(GET, 'Tải về', here === 'get') + link(CONTACT, 'Liên hệ', here === 'contact');
  const work = signed ? link(PROJECTS, 'Dự án', here === 'projects' || here === 'manage') + (isAdmin() ? link(ADMIN, 'Quản trị', here === 'admin') : '') + (open ? link(projectAt(open.id), open.name, false, 'open') : '') : '';
  return `<nav class="pages" aria-label="Các trang"><div>${link(HOME, 'dcviet', false, 'home', ' aria-label="dcviet, trang chủ"')}${work || link(HOME, 'Trang chủ', here === 'home') + site}<i></i>${work ? site : link(VIEW, 'Đang xem', false, 'back', behind.back ? '' : ' hidden') + link(SAMPLE, 'Dự án mẫu') + link(SIGN_IN, 'Đăng nhập', here === 'signIn', 'enter')}<button type="button" class="more" data-nav aria-expanded="false">Menu</button></div>${role ? roleChooser() : ''}</nav>`;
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
  return `<footer class="foot"><div class="cols"><div class="brand-of"><b>dcviet</b><span>Kỹ sư thế hệ mới,<br>cùng sức mạnh AI.</span></div>${col('Phần mềm', [[HOME, 'Trang chủ'], [ABOUT, 'Giới thiệu'], [GUIDE, 'Hướng dẫn']])}${col('Dùng thử', [[GET, 'Tải về'], [SAMPLE, 'Dự án mẫu'], account.state === 'in' ? [PROJECTS, 'Dự án của bạn'] : [SIGN_IN, 'Đăng nhập']])}${col('Thông tin', [[CONTACT, 'Liên hệ'], [PRIVACY, 'Quyền riêng tư']])}</div>
    <p><span>© 2026 dcviet Engineering</span><span>TCVN 5574:2018</span><span>ETABS · Revit · SAFE 22</span></p></footer>`;
}
/** The menu of the person signed in, in the project itself: the way to every other page. */
export const personMenu = (open) => `<header><b>${esc(account.user?.name || account.user?.email)}</b><small>${esc([account.user?.name && account.user.email, account.user?.admin && 'admin'].filter(Boolean).join(' · '))}</small></header>${[[PROJECTS, 'Dự án'], open?.manages && [manageAt(open.id), 'Quản lý dự án này'], isAdmin() && [ADMIN, 'Quản trị'], [PASSWORD, 'Đổi mật khẩu'], [HOME, 'Trang chủ'], [GUIDE, 'Hướng dẫn']].filter(Boolean).map(([to, text]) => `<a href="${to}">${esc(text)}</a>`).join('')}<button type="button" data-out>Đăng xuất</button>`;
/** A one-time link to hand on. */
export const linkBox = (email, code, what = 'Dùng một lần, hết hạn sau 7 ngày; ai mở trước thì người đó đặt mật khẩu.') => `<div class="invite"><label for="inviteLink">Gửi đường dẫn này cho ${esc(email)}. ${esc(what)}</label><span class="pass"><input id="inviteLink" readonly value="${esc(`${location.origin}/#moi=${code}`)}"><button type="button" data-act="copy">Chép</button></span></div>`;
