// The language of the pages (spec docs/specs/english-version.md). Every text stands in the code in Vietnamese, as it always has, marked with vi: vi('Dầm') or vi`Có ${n} dầm`. In Vietnamese vi gives back
// the very same text. In English each piece of it is looked up in en.js; a piece that is not there stays Vietnamese. What a package or a person wrote (names, remarks, notes) never goes through vi.
// The two apps take this file and en.js with them (dcviet.Mobile/mang-theo.txt) and say the language themselves: DCFRAME_APP.lang.
export const LANGS = { vi: 'Tiếng Việt', en: 'English' };
const known = (x) => (Object.hasOwn(LANGS, String(x)) ? String(x) : '');
function chosen() {
  const app = globalThis.DCFRAME_APP; if (app) return known(app.lang) || 'vi';
  if (typeof document === 'undefined' || typeof location === 'undefined') return 'vi';
  const asked = known(new URLSearchParams(location.search).get('lang'));
  try { if (asked) localStorage.setItem('dcframe-lang', asked); return asked || known(localStorage.getItem('dcframe-lang')) || 'vi'; } catch { return asked || 'vi'; }
}
export const LANG = chosen();
/** Said under the privacy policy and the terms of use, in every language but Vietnamese. */
export const TRANSLATED = LANG === 'en' ? ' This is a translation. If the two differ, the Vietnamese text applies.' : '';
/** How numbers and dates are written. */
export const LOCALE = LANG === 'en' ? 'en-GB' : 'vi-VN', POINT = LANG === 'en' ? '.' : ',';
const words = LANG === 'en' ? (await import('./en.js')).default : null;
if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = LANG;

/** The kinds of elements as the name of a whole group: in English more than one. */
export const GROUP = LANG === 'en' ? { beam: 'Beams', slab: 'Slabs' } : { beam: 'Dầm', slab: 'Sàn' };

const HOLE = /\uE000(\d+)\uE001/g, TAG = /(<\/?[a-zA-Z](?:"[^"]*"|'[^']*'|[^<>"'])*>)/, SPOKEN = /((?:title|aria-label|placeholder|alt)=")([^"]*)(")/g;
/** The pieces a text is looked up by: what stands between two tags, between two " · ", and the spoken attributes of a tag. each(piece, holes) gives the piece to put in its place. */
export function pieces(text, each) {
  const one = (s) => { const [, a, b, c] = /^([\s·]*)([^]*?)([\s·]*)$/.exec(s), holes = []; if (!b) return s; const key = b.replace(/\s+/g, ' ').replace(HOLE, (h) => `{${holes.push(h) - 1}}`); return /\p{L}/u.test(key.replace(/\{\d+\}/g, '')) ? a + (each(key, holes) ?? b) + c : s; };
  const run = (s) => s.split(/(\s+·\s+)/).map((x, i) => (i % 2 ? x : one(x))).join('');
  return text.split(TAG).map((x, i) => (i % 2 ? x.replace(SPOKEN, (_, a, s, c) => a + run(s) + c) : run(x))).join('');
}
// In en.js: {0} is the first thing put into the piece, {0|beam|beams} one of two words by how many it says.
const done = new Map();
const english = (text) => { let out = done.get(text); if (out === undefined) done.set(text, out = pieces(text, (key, holes) => (Object.hasOwn(words, key) ? words[key].replace(/\{(\d+)((?:\|[^|}]*){2})?\}/g, (_, i, two = '') => holes[i].slice(0, -1) + two + '\uE001') : null))); return out; };
const plain = (v) => String(v).replace(/<[^>]*>/g, '').trim();
/** A text of the page, in the language chosen: vi('…') or vi`… ${…}`. */
export function vi(text, ...put) {
  if (!words) return typeof text === 'string' ? text : text.reduce((a, s, i) => a + put[i - 1] + s);
  return english(typeof text === 'string' ? text : text.reduce((a, s, i) => `${a}\uE000${i - 1}\uE001${s}`)).replace(/\uE000(\d+)(?:\|([^|\uE001]*)\|([^\uE001]*))?\uE001/g, (_, i, a, b) => (a === undefined ? put[i] : plain(put[i]) === '1' ? a : b));
}
/** Sentences that come ready in Vietnamese: what the server answers, and the closed phrases DCFrame itself writes into a package (FROM_DCFRAME). Looked up as they are, else by the sentences that have something put into them; one that is not known stays as it came. */
export const FROM_DCFRAME = ['tâm lệch {0} mm', 'Dự án không giữ xoắn theo trạm của dầm này (dầm ghép, hoặc nội lực trích từ bản cũ).', 'Chưa khai triển được chuỗi nhịp.', 'Không tìm thấy dầm trong chuỗi nhịp.', 'Dầm chưa có dữ liệu khai triển thép.', 'Dầm chưa có thanh thép nào để vẽ.', 'Đỉnh', 'Nút', 'Đầu vách', 'Chưa đặt vị trí', 'Chưa đọc bên kia'];
let forms = null;
export function said(text) {
  if (!words || !text) return text; if (Object.hasOwn(words, text)) return words[text];
  forms ??= Object.keys(words).filter((k) => /\{\d+\}/.test(k) && (/\p{L}{2}[^]*[.?]$/u.test(k) || FROM_DCFRAME.includes(k))).sort((a, b) => b.length - a.length).map((k) => [new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d+\}/g, '([^]+?)') + '$'), words[k]]);
  for (const [at, to] of forms) { const m = at.exec(text); if (m) return to.replace(/\{(\d+)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, i, a, b) => (a === undefined ? (Object.hasOwn(words, m[+i + 1]) ? words[m[+i + 1]] : m[+i + 1]) : m[+i + 1].trim() === '1' ? a : b)); }
  return text.includes('; ') ? text.split('; ').map(said).join('; ') : text;
}
/** The name of a reported element, kept as "Dầm B12" for every reader: its kind in the language of this page. */
export const shownName = (name) => String(name ?? '').replace(/^(Dầm|Sàn|Vách|Cột)(?= )/, (k) => vi(k));
/** The texts that stand in the page itself (index.html), before anything else is written into it. */
export function readPage(root = document.body) {
  if (!words) return; const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walk.currentNode; n; n = walk.nextNode()) { if (n.nodeType === 3) { if (/\p{L}/u.test(n.data) && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.data = vi(n.data); } else for (const a of ['title', 'aria-label', 'placeholder', 'alt']) if (n.hasAttribute(a)) n.setAttribute(a, vi(n.getAttribute(a))); }
}
/** Chooses the language for this device; the page is read again from the start, at the same address. */
export function speak(lang) { try { localStorage.setItem('dcframe-lang', known(lang) || 'vi'); } catch { /* not kept: the address says it */ } const at = new URL(location.href); at.searchParams.delete('lang'); try { if (localStorage.getItem('dcframe-lang') !== lang) at.searchParams.set('lang', lang); } catch { at.searchParams.set('lang', lang); } if (at.href === location.href) location.reload(); else location.replace(at.href); }
