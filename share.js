// A view package made ready for sharing, in the browser of the person who publishes it: one package for each role, holding only what the table of rights (quyen.json, kept by the server) lets that role see.
// A list of what may go, not of what is held back: a field or a tool nobody classified goes to nobody (spec docs/specs/web-sign-in.md, WSI-R10, R39).
import { vi } from './lang.js';
import { floorsIn } from './floors.js';

/** Keeps the allowed paths ("Beams.Width") of an answer; lists are walked item by item. */
function keep(value, paths, at = '') {
  if (Array.isArray(value)) return value.map((v) => keep(v, paths, at));
  if (value === null || typeof value !== 'object') return undefined;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    const path = at + k;
    if (paths.includes('*') || paths.includes(path)) out[k] = v;
    else if (v && typeof v === 'object' && paths.some((p) => p.startsWith(path + '.'))) out[k] = keep(v, paths, path + '.');
  }
  return out;
}
/** The answers of a package with only the paths that are allowed; pathsOf(tool) → [path]. A tool without any is left out. */
function cut(root, pathsOf) {
  const answers = (set) => Object.fromEntries(Object.entries(set || {}).map(([tool, a]) => [tool, pathsOf(tool), a]).filter(([, paths]) => paths.length).map(([tool, paths, a]) => [tool, keep(a, paths)]));
  return { project: answers(root.project), stories: Object.fromEntries(Object.entries(root.stories || {}).map(([name, set]) => [name, answers(set)])) };
}
const listed = (o, tool) => (Object.hasOwn(o, tool) ? o[tool] : []);
/** The content of a package as one role may see it, with a note of that role for the page. table: { phan, vaiTro } of quyen.json. */
export function contentFor(table, root, role) {
  if (typeof role !== 'string' || !Object.hasOwn(table.vaiTro, role)) throw new Error(vi('Vai trò không có trong bảng quyền: ') + role);
  const r = table.vaiTro[role];
  return { format: root.format, version: root.version, builtUtc: root.builtUtc, app: root.app, projectId: root.projectId, access: { role, name: r.ten, note: r.luuY || '', parts: r.xem },
    ...cut(root, (tool) => r.xem.flatMap((p) => listed(table.phan[p].truong, tool))) };
}
/** The same content in pieces, one for each kind of element (loai of quyen.json) after the one they share: the server hands out those switched on for the role, without opening them (WSI-R44). [[kind, content]] */
export const piecesOf = (table, content) => Object.entries(table.loai).filter(([, k]) => k.truong).map(([kind, k]) => { const { project, stories, ...head } = content; return [kind, { ...(kind === 'chung' && head), ...cut(content, (tool) => listed(k.truong, tool)) }]; });
/** Pieces as one content again, the shared one first. */
export function whole([first, ...rest]) {
  const lay = (on, set) => { for (const [tool, a] of Object.entries(set || {})) on[tool] = { ...(Object.hasOwn(on, tool) ? on[tool] : null), ...a }; }; if (!rest.length) return first;
  const out = { ...first, project: { ...first?.project }, stories: Object.fromEntries(Object.entries(first?.stories || {}).map(([name, set]) => [name, { ...set }])) };
  for (const p of rest) { lay(out.project, p?.project); for (const [name, set] of Object.entries(p?.stories || {})) if (Object.hasOwn(out.stories, name)) lay(out.stories[name], set); } return out;
}

const STATES = ['notcalculated', 'incomplete', 'passed', 'failed', 'stale'];
/** What the list of versions shows of a package; throws, with a message for the reader, for what is not one. The counts are of the check states dcviet wrote, not a judgement made here. */
export function aboutOf(root) {
  if (root?.format !== 'dcviet-view' || !root.project?.workspace__state || typeof root.stories !== 'object') throw new Error(vi('Đây không phải gói xem .dcvview của DCFrame.'));
  if (root.version !== 1) throw new Error(vi('Gói này do bản DCFrame mới hơn trang này xuất ra. Tải lại trang rồi đăng lại.'));
  const beams = {}; for (const story of Object.values(root.stories)) for (const b of story?.beam__table?.Beams || []) { const s = typeof b.Overall === 'number' ? STATES[b.Overall] : String(b.Overall || 'notcalculated').toLowerCase(), k = STATES.includes(s) ? s : 'notcalculated'; beams[k] = (beams[k] || 0) + 1; }
  const ws = root.project.workspace__state; return { source: String(root.projectId || ''), name: String(ws.ProjectName || ''), file: String(ws.File || ''), number: String(ws.ProjectNumber || ''), builtUtc: String(root.builtUtc || ''), beams, floors: floorsIn(root).sort((a, b) => (a.z == null) - (b.z == null) || a.z - b.z).map((f) => [f.name, f.beams]) };
}

const through = async (blob, stream) => new Response(blob.stream().pipeThrough(stream)).arrayBuffer();
const toText = (buffer) => { const b = new Uint8Array(buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
/** A packed text as it comes from the server, as a file again. */
export const fromText = (text) => { const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Blob([b]); };
/** The content of a package file, or of the pieces of one. */
export async function contentOf(file) { if (Array.isArray(file)) return whole(await Promise.all(file.map(contentOf))); try { return JSON.parse(new TextDecoder().decode(await through(file, new DecompressionStream('gzip')))); } catch { throw new Error(vi('Đây không phải gói xem .dcvview, hoặc gói bị hỏng.')); } }
/** What is sent for a file: a first line that tells what it is, then a line "<role>/<kind> <piece as base64>" for every role and every kind of element. seen(root): the content, for who wants to look at it too. */
export async function prepare(file, table, fallback = '', seen = () => {}) {
  const root = await contentOf(file), about = aboutOf(root); about.name ||= fallback; seen(root); about.sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const lines = [JSON.stringify(about)]; for (const role of Object.keys(table.vaiTro)) for (const [kind, piece] of piecesOf(table, contentFor(table, root, role))) lines.push(`${role}/${kind} ` + toText(await through(new Blob([JSON.stringify(piece)]), new CompressionStream('gzip')))); return lines.join('\n');
}
