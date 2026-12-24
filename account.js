// The page's side of the sign-in server (spec docs/specs/web-sign-in.md, WSI). The only file that talks to it: the server, and later the live updates, can be made and changed
// without touching the rest of the page. The session is a cookie the page cannot read; no password and no token is ever kept here.
export const account = { state: 'none', user: null }; // none: no sign-in server behind this page · out: not signed in · in: signed in

const failure = (message, status) => Object.assign(new Error(message), { status });
async function call(method, path, body) {
  let r;
  try { r = await fetch('/api/' + path, { method, cache: 'no-store', credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }); }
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
  if (r?.status === 200 && isJson(r)) { const j = await r.json().catch(() => null); if (j?.user) { account.state = 'in'; account.user = j.user; } } else if (r?.status === 401 && isJson(r)) account.state = 'out';
  return account.state;
}
export async function signIn(email, password) {
  try { account.user = (await (await call('POST', 'session', { email, password })).json()).user; account.state = 'in'; }
  catch (e) { throw e.status === 401 ? failure('Email hoặc mật khẩu không đúng.', 401) : e.status === 429 ? failure('Thử sai nhiều lần. Đợi một phút rồi thử lại.', 429) : e; }
}
export async function signOut() { await call('DELETE', 'session'); account.state = 'out'; account.user = null; }
/** The projects this person may see: [{ id, name, number, builtUtc, role, manages }]; role is a name to show, manages: may change who sees it. */
export const projects = async () => (await (await call('GET', 'projects')).json()).projects || [];
/** The view package last published for a project, holding only what this person's role may see (the server filters it). */
export const projectPackage = async (id) => (await call('GET', `projects/${encodeURIComponent(id)}/package`)).blob();
/** Who sees a project, for its manager: { people: [{ email, name, role, manages }], roles: [{ id, name, sees }] }. The changes answer with the new list. */
const peoplePath = (id, email) => `projects/${encodeURIComponent(id)}/people` + (email ? '/' + encodeURIComponent(email) : '');
export const peopleOf = async (id) => (await call('GET', peoplePath(id))).json();
export const setPerson = async (id, email, role) => (await call('PUT', peoplePath(id, email), { role })).json();
export const removePerson = async (id, email) => (await call('DELETE', peoplePath(id, email))).json();
