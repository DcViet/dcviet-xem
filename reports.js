// Reports about elements (spec docs/specs/web-reports.md, WBL): the button in the card of an element, the form, the list, the bell. Drawing and typing only; the server is in account.js.
// Words of other people are only ever put on the page as text.
import { LOCALE, shownName, vi } from './lang.js';
import { LEAD, account, dropReport, photoOf, readReport, reportsOf, sendReport } from './account.js';
import { PHOTOS_MOST, PHOTO_LETTERS, PHOTO_SIDE, TEXT_MOST, cleanText } from './report-rules.js';
import { esc } from './nav.js';

const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
const time = (t) => new Date(t).toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const placeOf = (r) => `${shownName(r.name)} · ${r.story}`;
/** A picture as it is sent: its long side cut down, a JPEG again, so that where and with what it was taken stays behind. Answers base64. */
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode(); const w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) throw new Error(vi('trống'));
    for (let side = PHOTO_SIDE, quality = 0.82; side > 300; quality > 0.6 ? (quality -= 0.12) : (side = Math.round(side * 0.75))) {
      const k = Math.min(1, side / Math.max(w, h)), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      const text = c.toDataURL('image/jpeg', quality).split(',')[1] || ''; if (text.startsWith('/9j/') && text.length <= PHOTO_LETTERS) return text;
    }
    throw new Error(vi('quá lớn'));
  } catch { throw new Error(vi`Không đọc được ảnh ${file.name || ''}. Chọn ảnh JPEG hoặc PNG.`.replace(' .', '.')); } finally { URL.revokeObjectURL(url); }
}

/** on: { project() → { id, manages, as } or null, picked() → { kind, story, key, name, version } or null, show(report): brings the element up, changed(): the card, the plan and the bell are to be drawn again, say(text) }. */
export function createReports(host, bell, on) {
  let list = null, mark = null, asking = false, face = '', at = '', target = null, busy = false, note = ''; // face: '' shut · list · one (at: its id) · new (target: the element)
  const drafts = new Map(), pictures = new Map(), mine = () => on.project(), lead = () => !!mine()?.manages, reads = () => !!mine()?.as; // reads: seen as another role, nothing can be sent
  const draftOf = () => { const key = face === 'one' ? at : `${target.kind}|${target.story}|${target.key}`; if (!drafts.has(key)) drafts.set(key, { id: newId(), text: '', photos: [] }); return drafts.get(key); }, endDraft = () => drafts.delete(face === 'one' ? at : `${target.kind}|${target.story}|${target.key}`);
  const news = () => (reads() ? [] : (list || []).filter((r) => r.unread)), about = (e) => (list || []).filter((r) => r.kind === e.kind && r.story === e.story && r.key === e.key);

  function drawBell() {
    const n = news().length; bell.hidden = !mine() || !list; bell.querySelector('b').textContent = n || ''; bell.classList.toggle('new', n > 0); bell.setAttribute('aria-label', n ? vi`Báo lỗi, ${n} tin chưa đọc` : vi('Báo lỗi')); bell.title = bell.getAttribute('aria-label');
  }
  function take(answer) { list = answer.reports; drawBell(); on.changed(); }
  /** What the server says with every look at the project: the list is read again only when something in it changed; then a word about what is new (not on the first look, the bell says that). */
  async function told(state) {
    if (!state || state.mark === mark || asking) return; const p = mine(), had = list; asking = true;
    try { const answer = await reportsOf(p.id); if (mine() !== p) return; const first = mark === null; mark = state.mark; take(answer); if (face) refresh(); if (!first) announce(had || []); } catch { /* asked again at the next look */ } finally { asking = false; }
  }
  function announce(had) {
    const fresh = news().filter((r) => r.notes.length > (had.find((x) => x.id === r.id)?.notes.length || 0) && !(face === 'one' && at === r.id)); if (!fresh.length) return;
    const [r] = fresh, last = r.notes[r.notes.length - 1]; on.say(fresh.length > 1 ? vi`Có ${fresh.length} tin báo lỗi mới.` : `${r.notes.length === 1 ? vi('Báo lỗi mới') : last.solved === true ? vi('Đã giải quyết') : last.solved === false ? vi('Mở lại báo lỗi') : vi('Trả lời báo lỗi')}: ${placeOf(r)}.`);
  }
  function reset() { list = null; mark = null; pictures.clear(); drafts.clear(); close(); drawBell(); }

  // ---- in the card of the picked element ----
  const state = (r) => `<i class="${r.solved ? 'done' : 'wait'}">${r.solved ? vi('Đã giải quyết') : vi('Chờ xử lý')}</i>`;
  function card() {
    const e = on.picked(); if (!e || !list || !mine()) return ''; const some = about(e), can = !lead() && !reads(); if (!some.length && !can) return '';
    return `<div class="rep-card">${some.map((r) => `<button type="button" class="rep-line${r.unread && !reads() ? ' new' : ''}" data-rep="${r.id}"><span>${esc(r.notes[0].text)}</span>${state(r)}</button>`).join('')}${can ? vi('<button type="button" class="rep-new" data-rep-new>Báo lỗi</button>') : ''}</div>`;
  }
  /** The elements of a story with a report that waits: Set of "kind|key". */
  const flags = (story) => new Set((list || []).filter((r) => !r.solved && r.story === story).map((r) => r.kind + '|' + r.key));

  // ---- the sheet ----
  const row = (r) => vi`<li><button type="button" class="open${r.unread && !reads() ? ' new' : ''}" data-r="one" data-id="${r.id}"><b>${esc(placeOf(r))}</b><span>${esc(r.notes[0].text)}</span><small>Số ${r.n} · ${esc(r.role)} · ${esc(time(r.notes[r.notes.length - 1].atUtc))}${r.notes.length > 1 ? vi` · ${r.notes.length} câu` : ''}</small></button></li>`;
  const head = (title, back) => vi`<header>${back ? vi('<button type="button" data-r="list" aria-label="Về danh sách">‹</button>') : ''}<b>${esc(title)}</b><button type="button" data-r="close" aria-label="Đóng">×</button></header>`;
  function listFace() {
    const wait = list.filter((r) => !r.solved), done = list.filter((r) => r.solved);
    return head(vi('Báo lỗi')) + (list.length ? '' : vi`<p class="dim">Chưa có báo lỗi nào.${lead() || reads() ? '' : vi(' Chọn một cấu kiện rồi bấm Báo lỗi ở thẻ của nó.')}</p>`) + (wait.length ? vi`<h4>Chờ xử lý · ${wait.length}</h4><ul>${wait.map(row).join('')}</ul>` : '') + (done.length ? vi`<details${wait.length && !done.some((r) => r.unread) ? '' : ' open'}><summary>Đã giải quyết · ${done.length}</summary><ul>${done.map(row).join('')}</ul></details>` : '');
  }
  const typing = (label, buttons) => { const d = draftOf(); return `<form novalidate><label for="repText">${label}</label><textarea id="repText" rows="4" maxlength="${TEXT_MOST}">${esc(d.text)}</textarea><p class="rep-count"><span>${d.text.length}/${TEXT_MOST}</span></p><div class="rep-shots">${d.photos.map((p, i) => vi`<span><img alt="Ảnh ${i + 1}" src="data:image/jpeg;base64,${p}"><button type="button" data-r="unpick" data-i="${i}" aria-label="Bỏ ảnh ${i + 1}">×</button></span>`).join('')}${d.photos.length < PHOTOS_MOST ? vi('<button type="button" class="add" data-r="pick">Thêm ảnh</button>') : ''}</div><input type="file" accept="image/*" multiple hidden><p class="rep-say" role="alert"${note ? '' : ' hidden'}>${esc(note)}</p><div class="rep-do">${buttons}</div></form>`; };
  const oneOf = () => list.find((r) => r.id === at);
  function oneFace() {
    const r = oneOf(), said = (n) => (n.solved === true ? vi('Đã giải quyết') : n.solved === false ? vi('Mở lại') : '');
    const notes = r.notes.map((n, k) => `<li${n.mine ? ' class="mine"' : ''}><p><b>${esc(n.by)}</b>${n.by === n.side ? '' : ` · ${esc(n.side)}`}<time>${esc(time(n.atUtc))}</time></p>${said(n) ? `<p class="${n.solved ? 'done' : 'wait'}">${said(n)}</p>` : ''}${n.text ? `<p class="text">${esc(n.text)}</p>` : ''}${n.photos ? `<div class="rep-shots">${Array.from({ length: n.photos }, (_, i) => vi`<button type="button" data-r="zoom" data-photo="${r.id}/photos/${k}/${i}" aria-label="Xem ảnh ${i + 1}"></button>`).join('')}</div>` : ''}</li>`).join('');
    const buttons = r.solved ? vi('<button type="button" data-r="reopen">Mở lại</button>') + (lead() ? vi('<button type="button" class="quiet" data-r="drop">Xóa</button>') : '') : lead() ? vi('<button type="button" class="main" data-r="solve">Đã giải quyết</button><button type="button" data-r="reply">Gửi trả lời</button>') : vi('<button type="button" data-r="reply">Gửi thêm</button>');
    return head(placeOf(r), true) + vi`<p class="rep-about">${state(r)}<span>Số ${r.n} · ${esc(r.role)} · bản ${r.version}</span><button type="button" data-r="show">Xem cấu kiện</button></p><ol class="rep-notes">${notes}</ol>` + (reads() || !r.maySpeak ? '' : typing(r.solved ? vi('Vì sao mở lại') : vi('Trả lời'), buttons));
  }
  const newFace = () => head(placeOf(target)) + typing(vi('Bạn thấy lỗi gì, hoặc ý kiến gì?'), vi`<button type="button" class="main" data-r="send">Gửi</button><small>Gửi tới ${LEAD} · bản ${target.version}</small>`);
  function draw(top = true) {
    const box = host.querySelector('.rep'), y = box?.scrollTop || 0; host.innerHTML = `<div class="rep" tabindex="-1">${face === 'list' ? listFace() : face === 'one' ? oneFace() : newFace()}</div>`; if (!top) host.querySelector('.rep').scrollTop = y; if (!host.open) host.showModal(); if (busy) lock(true);
    for (const b of host.querySelectorAll('[data-photo]')) showPhoto(b);
  }
  /** New notes came in while the sheet is open: drawn again around what is being typed. */
  function refresh() {
    if (face === 'one' && !oneOf()) { face = 'list'; on.say(vi('Báo lỗi này vừa bị xóa.')); } if (face === 'new') return;
    const t = host.querySelector('#repText'), spot = t === document.activeElement ? [t.selectionStart, t.selectionEnd] : null; draw(false); const now = host.querySelector('#repText'); if (spot && now) { now.focus({ preventScroll: true }); now.setSelectionRange(...spot); } if (face === 'one') haveRead();
  }
  async function haveRead() { const r = oneOf(); if (!r?.unread || reads()) return; try { take(await readReport(mine().id, r.id, r.notes.length)); } catch { /* it stays unread */ } }
  async function showPhoto(b) {
    const path = b.dataset.photo, p = mine(); if (!pictures.has(path)) pictures.set(path, photoOf(p.id, path).catch((e) => { pictures.delete(path); throw e; }));
    try { const text = await pictures.get(path), img = new Image(); img.alt = ''; img.src = 'data:image/jpeg;base64,' + text; if (b.isConnected) b.replaceChildren(img); } catch { b.textContent = vi('Chưa tải được ảnh'); }
  }
  function zoom(b) { const src = b.querySelector('img')?.src; if (!src) return; const f = document.createElement('div'), img = new Image(); f.className = 'rep-zoom'; f.innerHTML = vi('<button type="button" data-r="unzoom" aria-label="Đóng ảnh">×</button>'); img.src = src; img.alt = vi('Ảnh kèm báo lỗi'); img.addEventListener('click', () => f.classList.toggle('full')); f.append(img); host.append(f); f.querySelector('button').focus(); }
  const unzoom = () => { const f = host.querySelector('.rep-zoom'); f?.remove(); return !!f; };

  function openList() { if (!list) return; face = 'list'; note = ''; draw(); }
  function openOne(id) { if (!list?.some((r) => r.id === id)) return; face = 'one'; at = id; note = ''; draw(); haveRead(); }
  function openNew() { target = on.picked(); if (!target || !list) return; face = 'new'; note = ''; draw(); host.querySelector('#repText').focus({ preventScroll: true }); }
  function close() { face = ''; if (host.open) host.close(); host.innerHTML = ''; }

  const tell = (text) => { note = text; const e = host.querySelector('.rep-say'); if (e) { e.textContent = text; e.hidden = !text; if (text) e.scrollIntoView({ block: 'nearest' }); } };
  const lock = (yes) => { busy = yes; host.querySelectorAll('form button,form textarea').forEach((b) => { b.disabled = yes; }); };
  async function addPhotos(files) {
    if (!files.length || busy || !host.querySelector('form')) return; const d = draftOf(), room = PHOTOS_MOST - d.photos.length; tell(''); const said = files.length > room ? vi`Mỗi lần gửi tối đa ${PHOTOS_MOST} ảnh.` : ''; let failed = ''; lock(true);
    for (const f of files.slice(0, room)) try { d.photos.push(await shrink(f)); } catch (e) { failed = e.message; } busy = false; note = failed || said; if (face && face !== 'list') draw(false);
  }
  /** more: { solved } for a decision, {} for words alone. */
  async function send(button, more = {}) {
    const d = draftOf(), p = mine(), to = face === 'one' ? at : '', about = target, text = cleanText(d.text); if (!text && !more.solved) { tell(more.solved === false ? vi('Viết lý do mở lại.') : vi('Viết nội dung trước khi gửi.')); return host.querySelector('#repText').focus(); }
    const was = button.textContent; tell(''); lock(true); button.textContent = vi('Đang gửi…');
    try {
      const answer = await sendReport(p.id, to, { id: d.id, text, ...more, ...(!to && { kind: about.kind, story: about.story, key: about.key, name: about.name, version: about.version }) }, d.photos); busy = false; if (mine() !== p) return; endDraft(); note = '';
      if (!to) close(); take(answer); if (!to) on.say(vi`Đã gửi tới ${LEAD}.`); else if (face === 'one' && at === to) { draw(false); host.querySelector('.rep-notes li:last-child')?.scrollIntoView({ block: 'nearest' }); }
    } catch (e) { // what was typed stays; the same words sent again count once
      lock(false); button.textContent = was; const out = account.state === 'out' ? vi('Phiên đăng nhập đã hết. Chép nội dung lại, đăng nhập rồi gửi.') : e.message; tell(out); if (e.status === 409 && to) { try { take(await reportsOf(p.id)); note = out; if (oneOf()) draw(false); else refresh(); } catch { /* told already */ } }
    }
  }
  host.addEventListener('click', async (e) => {
    if (e.target === host) return close(); const b = e.target.closest('[data-r]'); if (!b) return; const what = b.dataset.r;
    if (what === 'close') close(); else if (what === 'list') openList(); else if (what === 'one') openOne(b.dataset.id); else if (what === 'zoom') zoom(b); else if (what === 'unzoom') unzoom();
    else if (what === 'show') { const r = oneOf(); close(); on.show(r); }
    else if (what === 'pick') host.querySelector('input[type=file]').click(); else if (what === 'unpick') { draftOf().photos.splice(Number(b.dataset.i), 1); note = ''; draw(false); }
    else if (what === 'send' || what === 'reply') send(b); else if (what === 'solve') send(b, { solved: true }); else if (what === 'reopen') send(b, { solved: false });
    else if (what === 'drop') {
      if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = vi('Xóa hẳn?'); return; } b.disabled = true; // the second press deletes, the photos too
      try { const n = oneOf().n, answer = await dropReport(mine().id, at); drafts.delete(at); face = 'list'; note = ''; take(answer); draw(); on.say(vi`Đã xóa báo lỗi số ${n}.`); } catch (x) { b.disabled = false; tell(x.message); }
    }
  });
  host.addEventListener('submit', (e) => e.preventDefault());
  host.addEventListener('input', (e) => { if (e.target.id !== 'repText') return; draftOf().text = e.target.value; const c = host.querySelector('.rep-count span'); c.textContent = `${e.target.value.length}/${TEXT_MOST}`; c.classList.toggle('full', e.target.value.length >= TEXT_MOST); });
  host.addEventListener('change', (e) => { if (e.target.type === 'file') { const files = [...e.target.files]; e.target.value = ''; addPhotos(files); } });
  const pasted = (data) => [...(data?.files || [])].filter((f) => f.type.startsWith('image/'));
  host.addEventListener('paste', (e) => { const files = pasted(e.clipboardData); if (files.length) { e.preventDefault(); addPhotos(files); } });
  for (const kind of ['dragover', 'dragleave', 'drop']) host.addEventListener(kind, (e) => { if (!e.dataTransfer?.types?.includes('Files')) return; e.preventDefault(); e.stopPropagation(); if (kind === 'drop') addPhotos(pasted(e.dataTransfer)); }); // not a package dropped on the page
  host.addEventListener('cancel', (e) => { e.preventDefault(); if (!unzoom()) close(); });
  bell.addEventListener('click', openList);
  return { back() { if (!unzoom()) { if (face === 'one') openList(); else close(); } }, told, reset, card, flags, openOne, openNew, drawBell, get isOpen() { return host.open; } };
}
