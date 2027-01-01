// The page's side of the sign-in server (spec docs/specs/web-sign-in.md, WSI). The only file that talks to it: the server, and later the live updates, can be made and changed
// without touching the rest of the page. The session is a cookie the page cannot read; no password and no token is ever kept here.
import { said, vi } from './lang.js';
import { contentOf, fromText, prepare } from './share.js';
import { doubts, floorsOf, outline } from './floors.js';
import { inApp } from './in-app.js';
export const account = { state: 'none', user: null, as: '' }; // none: no sign-in server behind this page · out: not signed in · in: signed in; as: the role somebody who runs the projects sees the pages as ('': as themselves)
/** The name of the right to run the projects, which is given on the server and is no role of a project. */
export const LEAD = vi('Quản lý thiết kế');
/** Whether the person runs the projects and sees the pages as such. */
export const isLead = () => !!account.user?.lead && !account.as;
/** Somebody who runs the projects asks to see the pages as a role; '' goes back. Kept for this tab only. */
export function seeAs(role) { account.as = account.user?.lead && account.user.roles.some((r) => r.id === role) ? role : ''; try { sessionStorage.setItem('dcviet-as', account.as); } catch { /* asked again after a reload */ } }
const asked = () => (account.as ? '?as=' + encodeURIComponent(account.as) : '');

const failure = (message, status) => Object.assign(new Error(message), { status });
/** One request to the server. */
export async function call(method, path, body, headers = {}) {
  let r; const file = body instanceof Blob;
  try { r = await fetch('/api/' + path, { method, cache: 'no-store', credentials: 'same-origin', headers: { ...(body && { 'Content-Type': file ? 'application/octet-stream' : 'application/json' }), ...headers }, body: body && (file ? (inApp ? await body.arrayBuffer() : body) : JSON.stringify(body)) }); } // the app is handed the bytes: a Blob would reach it empty
  catch { throw failure(vi('Không nối được máy chủ. Kiểm tra mạng rồi thử lại.'), 0); }
  if (r.ok) return r;
  const told = await r.json().then((j) => (typeof j?.error === 'string' ? j.error : ''), () => '');
  if (r.status === 401 && path !== 'session') { account.state = 'out'; account.user = null; }
  throw failure(said(told) || (r.status >= 500 ? vi('Máy chủ đang bận. Thử lại sau ít phút.') : vi('Máy chủ từ chối yêu cầu (') + r.status + ').'), r.status);
}
/** An answer of the server with the names of its table of rights (roles, kinds, what a role sees) in the language of the page. What people wrote (projects, persons, notes) is not touched. */
export function named(j) {
  for (const r of [...(j?.roles || []), ...(j?.user?.roles || [])]) { r.name = said(r.name); if (r.sees) r.sees = r.sees.map(said); }
  for (const k of j?.kinds || []) if (k.name) k.name = said(k.name);
  for (const p of j?.projects || []) p.role = said(p.role);
  for (const r of j?.reports || []) { if (r.role) r.role = said(r.role); for (const n of r.notes || []) { if (n.by === n.side || n.by === 'Tài khoản đã xóa') n.by = said(n.by); n.side = said(n.side); } }
  return j;
}
const isJson = (r) => /json/.test(r?.headers.get('Content-Type') || '');

/** Asks once, at the start, whether a sign-in server stands behind this page and who is signed in. A relay of dcviet and a plain web host answer 404 or a page of text: none. */
export async function askAccount() {
  const r = await fetch('/api/session', { cache: 'no-store', credentials: 'same-origin' }).catch(() => null);
  if (r?.status === 200 && isJson(r)) { const j = named(await r.json().catch(() => null)); if (j?.user) { account.state = 'in'; account.user = j.user; let as = ''; try { as = sessionStorage.getItem('dcviet-as') || ''; } catch { /* as themselves */ } if (as) seeAs(as); } } else if (r?.status === 401 && isJson(r)) account.state = 'out';
  return account.state;
}
export async function signIn(email, password) { account.user = named(await (await call('POST', 'session', { email, password })).json()).user; account.state = 'in'; }
export async function signOut() { await call('DELETE', 'session'); forgetPackages(); seeAs(''); account.state = 'out'; account.user = null; }
/** The projects this person may see: [{ id, name, number, role, manages, source, version, builtUtc, issuedUtc, news }]; role is a name to show; news: reports with something not read yet; source: the identity dcviet gave the project, told only to who runs the projects; version: the one this person is given, null when none is issued for them yet. */
export const projects = async () => named(await (await call('GET', 'projects' + asked())).json()).projects || [];
/** The packages that together show every storey of a project to this person, each the one made for this person's role (web-floors.md, WFL-R07): { version, name, kinds, parts: [{ n, issuedUtc, stands, blob }] }, newest first; kinds: of elements this person is given; blob: the pieces of the package. A version never changes, so one
 *  already read for the same project and role is not asked for again. */
let held = { of: '', packs: new Map() };
async function packOf(id, n, kinds = []) { const of = [id + asked(), account.user?.email, ...kinds].join(); if (held.of !== of) held = { of, packs: new Map() }; const kept = held.packs; if (!kept.has(n)) kept.set(n, (await (await call('GET', `projects/${encodeURIComponent(id)}/parts/${n}${asked()}`)).text()).split('\n').map(fromText)); return kept.get(n); }
export async function projectPackages(id, again = true) {
  const { parts, ...told } = await (await call('GET', `projects/${encodeURIComponent(id)}/parts${asked()}`)).json();
  try { const read = await Promise.all(parts.map(async (p) => ({ ...p, blob: await packOf(id, p.n, told.kinds) }))); for (const n of held.packs.keys()) if (!parts.some((p) => p.n === n)) held.packs.delete(n); return { ...told, parts: read }; }
  catch (e) { if (e.status === 404 && again) return projectPackages(id, false); throw e; } // called back while it was being read
}
/** What was read of the projects is let go: at signing out, and when a right may have changed. */
export function forgetPackages() { held = { of: '', packs: new Map() }; }
/** Who sees a project, for its manager: { people: [{ email, name, role, lead, pending, canInvite }], roles: [{ id, name, sees, issuedOnly }], kinds: [{ id, name }], hidden: { role: [kind] } }; lead: runs the projects, not to be changed here. The changes answer with the new list, and with the code of a one-time
 *  link (invite) when the person has no account yet: it is told once and kept nowhere. right: { role }. */
const peoplePath = (id, email) => `projects/${encodeURIComponent(id)}/people` + (email ? '/' + encodeURIComponent(email) : '');
export const peopleOf = async (id) => named(await (await call('GET', peoplePath(id))).json());
export const setPerson = async (id, email, right) => named(await (await call('PUT', peoplePath(id, email), right)).json());
export const inviteAgain = async (id, email) => named(await (await call('POST', peoplePath(id, email) + '/invite', {})).json());
/** Shows a kind of element (kinds of peopleOf) to a role, or no longer. Answers like the changes above. */
export const setView = async (id, view) => named(await (await call('PUT', `projects/${encodeURIComponent(id)}/views`, view)).json());
export const removePerson = async (id, email) => named(await (await call('DELETE', peoplePath(id, email))).json());
/** An invitation by its one-time code: { email, name, known }; known: the account exists and only gets a new password. */
export const invitation = async (token) => (await call('POST', 'invite', { token })).json();
export async function acceptInvitation(token, name, password) { account.user = named(await (await call('POST', 'invite', { token, name, password })).json()).user; account.state = 'in'; }
export const changePassword = (old, password) => call('POST', 'password', { old, password });
/** Deletes the account of the person signed in, for good (ios-app.md, IOS-R30). */
export async function deleteAccount(password) { await call('DELETE', 'account', { password }); forgetPackages(); seeAs(''); account.state = 'out'; account.user = null; }
/** The versions of a project for its manager, newest first: [{ n, builtUtc, uploadedUtc, by, beams: { passed, failed ... }, issuedUtc, issuedBy, file, floors: [[storey, beams]] or null }]. */
const versionPath = (id) => `projects/${encodeURIComponent(id)}/versions`;
export const versionsOf = async (id) => (await call('GET', versionPath(id))).json();
/** The files somebody picked, made ready for sharing (share.js; the rights come from the server, the work is done here): { packs: [{ file, about, rest, outline }], failed: [{ file, why }] }, the oldest package first, so that the newest ends as the last version. */
export async function readPacks(files) {
  const rights = await (await call('GET', 'rights')).json(), packs = [], failed = [], when = (p) => Date.parse(p.about.builtUtc) || 0;
  for (const f of files) try { let look; const text = await prepare(f, rights, '', (root) => { look = outline(root); }), end = text.indexOf('\n'); packs.push({ file: f.name, about: JSON.parse(text.slice(0, end)), rest: text.slice(end), outline: look }); } catch (e) { failed.push({ file: f.name, why: e.message }); }
  return { packs: packs.sort((a, b) => when(a) - when(b)), failed };
}
/** The project of the list a package belongs to, by the identity dcviet gave it; undefined: it is a new one. */
export const homeOf = (pack, list) => (pack.about.source ? list.find((p) => p.source === pack.about.source) : undefined);
export const nameOf = (pack) => pack.about.name || (pack.about.file || pack.file).replace(/\.[^.]+$/, '');
/** What to ask before packages go over those already published (WFL-R10): Map pack → sentences. The packages now shown are read here, in the publisher's browser; one picked together with others is compared with those before it too. */
export async function doubtsOf(packs, list) {
  const now = new Map(), out = new Map();
  for (const pack of packs) {
    const home = pack.to || homeOf(pack, list), key = home?.id || pack.about.source; if (!key) continue;
    if (!now.has(key)) now.set(key, home ? await Promise.all(floorsOf((await versionsOf(home.id)).versions).used.map(async (n) => outline(await contentOf(await packOf(home.id, n))))) : []);
    const told = doubts(pack.outline, now.get(key)); if (told.length) out.set(pack, told); now.get(key).unshift(pack.outline);
  }
  return out;
}
/** publishPacks, with the questions first: ask([{ file, told }]) answers whether those packages go too. passed: the files left out. */
export async function publishAsked(packs, list, ask, told) {
  const odd = await doubtsOf(packs, list), all = !odd.size || await ask([...odd].map(([p, lines]) => ({ file: p.file, told: lines }))), go = all ? packs : packs.filter((p) => !odd.has(p));
  return { ...await publishPacks(go, list, told), passed: packs.filter((p) => !go.includes(p)).map((p) => p.file) };
}
/** Publishes every package where it belongs: a new version of the project it is of, or a new project; pack.to: the project is already settled. One that is refused does not stop the others. told(i, count) before each. Answers { made: [{ id, name }], added: [{ id, name, n }], failed: [{ file, why }] }. */
export async function publishPacks(packs, list, told = () => {}) {
  const known = [...list], done = { made: [], added: [], failed: [] };
  for (const [i, pack] of packs.entries()) {
    told(i + 1, packs.length); const home = pack.to || homeOf(pack, known);
    try {
      if (home) { const { versions } = await (await call('POST', versionPath(home.id), new Blob([JSON.stringify(pack.about), pack.rest]))).json(); done.added.push({ id: home.id, name: home.name, n: versions[0].n }); }
      else { const p = await (await call('POST', 'projects', new Blob([JSON.stringify({ ...pack.about, name: nameOf(pack) }), pack.rest]))).json(); known.push({ ...p, source: pack.about.source }); done.made.push(p); }
    } catch (e) { if (account.state === 'out') throw e; done.failed.push({ file: pack.file, why: e.message }); }
  }
  return done;
}
/** What came of it, for the reader. */
export function toldOf({ made, added, failed, passed = [] }) {
  const homes = new Map(); for (const a of added) homes.set(a.id, { name: a.name, ns: [...(homes.get(a.id)?.ns || []), a.n] }); // several versions of one project are told together
  return [made.length && vi`Đã đăng dự án mới: ${made.map((p) => p.name).join(', ')}. Vào Quản lý để thêm người xem.`, homes.size && vi`Đã đăng ${[...homes.values()].map((a) => vi`bản ${a.ns.join(', ')} của ${a.name}`).join(', ')}.`, passed.length && vi`Không đăng ${passed.join(', ')}.`, ...failed.map((f) => vi`Chưa đăng được ${f.file}: ${f.why}`)].filter(Boolean).join(' ');
}
export const issueVersion = async (id, n, yes) => (await call(yes ? 'PUT' : 'DELETE', `${versionPath(id)}/${n}/issue`)).json();
export const removeVersion = async (id, n) => (await call('DELETE', `${versionPath(id)}/${n}`)).json();
export const removeProject = (id) => call('DELETE', 'projects/' + encodeURIComponent(id));

/** The reports about elements this person may read (web-reports.md): { reports: [{ id, n, kind, story, key, name, version, role, solved, unread, notes: [{ by, side, mine, atUtc, text, photos, solved }] }] }, the last touched first; every change answers with the list as it then is. */
const reportPath = (id, more = '') => `projects/${encodeURIComponent(id)}/reports${more && '/' + more}`;
export const reportsOf = async (id) => named(await (await call('GET', reportPath(id) + asked())).json());
/** Sends a new report (to: ''), or a note to one. photos: base64 of JPEGs. The id in note is made by the page, so that one sent twice counts once. */
export const sendReport = async (id, to, note, photos) => named(await (await call('POST', reportPath(id, to), new Blob([[JSON.stringify(note), ...photos].join('\n')]))).json());
export const readReport = async (id, report, notes) => named(await (await call('PUT', reportPath(id, report + '/seen'), { notes })).json());
export const dropReport = async (id, report) => named(await (await call('DELETE', reportPath(id, report))).json());
/** A photo as base64; path: "<report>/photos/<note>/<photo>". */
export const photoOf = async (id, path) => (await call('GET', reportPath(id, path) + asked())).text();

let ear = null;
/** The same ear in the app, which passes on one question and one answer at a time: asked again every half minute while the page is in sight. */
function askEvery(id, told, lost) {
  let timer = 0; const e = { close() { clearTimeout(timer); ear = null; } };
  const turn = async () => {
    if (!document.hidden) try { const now = JSON.parse(/^data: (.*)$/m.exec(await (await call('GET', `projects/${encodeURIComponent(id)}/events${asked()}`)).text())[1]); if (ear !== e) return; told(now); }
    catch (x) { if (ear !== e) return; if (x.status === 401 || x.status === 404) { ear = null; return x.status === 401 ? lost() : told({ role: null, version: null }); } } // anything else: the network is away for a moment
    if (ear === e) timer = setTimeout(turn, 30000);
  };
  timer = setTimeout(turn, 0); return e;
}
/** Keeps an ear on the server for the open project: told({ role, version, parts, kinds, reports: { news, mark } }) at once and at every change of what this person is given (role null: no longer shared; version null: none issued; parts: the versions their storeys are shown from).
 *  lost() when the session has ended. Another project, or null, ends the last one. */
export function watchProject(id, told, lost) {
  ear?.close(); ear = null; if (!id) return; if (inApp) { ear = askEvery(id, told, lost); return; }
  const e = ear = new EventSource(`/api/projects/${encodeURIComponent(id)}/events${asked()}`);
  e.onmessage = (m) => { if (ear === e) told(JSON.parse(m.data)); };
  e.onerror = async () => { if (e.readyState !== EventSource.CLOSED || ear !== e) return; ear = null; account.state = 'none'; if (await askAccount() === 'out') lost(); else told({ role: null, version: null }); }; // a server that is only away is tried again by the browser itself
}
