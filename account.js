// The page's side of the sign-in server (spec docs/specs/web-sign-in.md, WSI). The only file that talks to it: the server, and later the live updates, can be made and changed
// without touching the rest of the page. The session is a cookie the page cannot read; no password and no token is ever kept here.
export const account = { state: 'none', user: null, as: '' }; // none: no sign-in server behind this page · out: not signed in · in: signed in; as: the role the admin sees the pages as ('': as the admin)
/** Whether the person is the admin and sees the pages as such. */
export const isAdmin = () => !!account.user?.admin && !account.as;
/** The admin asks to see the pages as a role; '' goes back. Kept for this tab only. */
export function seeAs(role) { account.as = account.user?.admin && account.user.roles.some((r) => r.id === role) ? role : ''; try { sessionStorage.setItem('dcviet-as', account.as); } catch { /* asked again after a reload */ } }
const asked = () => (account.as ? '?as=' + encodeURIComponent(account.as) : '');

const failure = (message, status) => Object.assign(new Error(message), { status });
async function call(method, path, body, headers = {}) {
  let r; const file = body instanceof Blob;
  try { r = await fetch('/api/' + path, { method, cache: 'no-store', credentials: 'same-origin', headers: { ...(body && { 'Content-Type': file ? 'application/octet-stream' : 'application/json' }), ...headers }, body: body && (file ? body : JSON.stringify(body)) }); }
  catch { throw failure('Không nối được máy chủ. Kiểm tra mạng rồi thử lại.', 0); }
  if (r.ok) return r;
  const told = await r.json().then((j) => (typeof j?.error === 'string' ? j.error : ''), () => '');
  if (r.status === 401 && path !== 'session') { account.state = 'out'; account.user = null; }
  throw failure(told || (r.status >= 500 ? 'Máy chủ đang bận. Thử lại sau ít phút.' : 'Máy chủ từ chối yêu cầu (' + r.status + ').'), r.status);
}
const isJson = (r) => /json/.test(r?.headers.get('Content-Type') || '');

/** Asks once, at the start, whether a sign-in server stands behind this page and who is signed in. A relay of dcviet and a plain web host answer 404 or a page of text: none. */
export async function askAccount() {
  const r = await fetch('/api/session', { cache: 'no-store', credentials: 'same-origin' }).catch(() => null);
  if (r?.status === 200 && isJson(r)) { const j = await r.json().catch(() => null); if (j?.user) { account.state = 'in'; account.user = j.user; let as = ''; try { as = sessionStorage.getItem('dcviet-as') || ''; } catch { /* as the admin */ } if (as) seeAs(as); } } else if (r?.status === 401 && isJson(r)) account.state = 'out';
  return account.state;
}
export async function signIn(email, password) {
  try { account.user = (await (await call('POST', 'session', { email, password })).json()).user; account.state = 'in'; }
  catch (e) { throw e.status === 401 ? failure('Email hoặc mật khẩu không đúng.', 401) : e.status === 429 ? failure('Thử sai nhiều lần. Đợi một phút rồi thử lại.', 429) : e; }
}
export async function signOut() { await call('DELETE', 'session'); seeAs(''); account.state = 'out'; account.user = null; }
/** The projects this person may see: [{ id, name, number, role, manages, version, builtUtc, issuedUtc }]; role is a name to show; version: the one this person is given, null when none is issued for them yet. */
export const projects = async () => (await (await call('GET', 'projects' + asked())).json()).projects || [];
/** The view package of a project for this person (the last published, or for construction the last issued), holding only what this person's role may see (the server filters it). */
export const projectPackage = async (id) => (await call('GET', `projects/${encodeURIComponent(id)}/package${asked()}`)).blob();
/** Who sees a project, for its manager: { people: [{ email, name, role, manages, pending, canInvite }], roles: [{ id, name, sees, issuedOnly }] }. The changes answer with the new list, and with the code of a one-time
 *  link (invite) when the person has no account yet: it is told once and kept nowhere. right: { role, manages }. */
const peoplePath = (id, email) => `projects/${encodeURIComponent(id)}/people` + (email ? '/' + encodeURIComponent(email) : '');
export const peopleOf = async (id) => (await call('GET', peoplePath(id))).json();
export const setPerson = async (id, email, right) => (await call('PUT', peoplePath(id, email), right)).json();
export const inviteAgain = async (id, email) => (await call('POST', peoplePath(id, email) + '/invite', {})).json();
export const removePerson = async (id, email) => (await call('DELETE', peoplePath(id, email))).json();
/** An invitation by its one-time code: { email, name, known }; known: the account exists and only gets a new password. */
export const invitation = async (token) => (await call('POST', 'invite', { token })).json();
export async function acceptInvitation(token, name, password) { account.user = (await (await call('POST', 'invite', { token, name, password })).json()).user; account.state = 'in'; }
export const changePassword = (old, password) => call('POST', 'password', { old, password });
/** The versions of a project for its manager, newest first: [{ n, builtUtc, uploadedUtc, by, beams: { passed, failed ... }, issuedUtc, issuedBy }]. */
const versionPath = (id) => `projects/${encodeURIComponent(id)}/versions`;
export const versionsOf = async (id) => (await call('GET', versionPath(id))).json();
export const publishVersion = async (id, file) => (await call('POST', versionPath(id), file)).json();
export const issueVersion = async (id, n, yes) => (await call(yes ? 'PUT' : 'DELETE', `${versionPath(id)}/${n}/issue`)).json();
export const createProject = async (file, name) => (await call('POST', 'projects', file, { 'X-File-Name': encodeURIComponent(name) })).json();

/** For the admin: every account and open invitation, { people: [{ email, name, admin, publisher, locked, pending, lastUtc, until, projects: [{ id, name, role, manages }] }], roles }; the changes answer with the new list. */
const accountPath = (email) => 'admin/accounts' + (email ? '/' + encodeURIComponent(email) : '');
export const accounts = async () => (await call('GET', accountPath())).json();
export const setAccount = async (email, right) => (await call('PUT', accountPath(email), right)).json(); // right: { publisher, locked }
export const accountLink = async (email, about) => (await call('POST', accountPath(email) + '/link', about)).json(); // { people, invite }: a one-time link, for a new account or a new password
export const accountLog = async () => (await call('GET', 'admin/log')).json(); // { log: [{ at, by, what, project, version, email, role, as }], roles }

let ear = null;
/** Keeps an ear on the server for the open project: told({ role, version }) at once and at every change of what this person is given (role null: no longer shared; version null: none issued).
 *  lost() when the session has ended. Another project, or null, ends the last one. */
export function watchProject(id, told, lost) {
  ear?.close(); ear = null; if (!id) return;
  const e = ear = new EventSource(`/api/projects/${encodeURIComponent(id)}/events${asked()}`);
  e.onmessage = (m) => { if (ear === e) told(JSON.parse(m.data)); };
  e.onerror = async () => { if (e.readyState !== EventSource.CLOSED || ear !== e) return; ear = null; account.state = 'none'; if (await askAccount() === 'out') lost(); else told({ role: null, version: null }); }; // a server that is only away is tried again by the browser itself
}
