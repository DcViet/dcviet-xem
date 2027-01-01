// A view package (.dcvview): the answers of dcviet taken at one moment, in one gzip file of JSON (spec docs/specs/view-package.md). Read here in place of the relay;
// the page draws the same objects either way. A file can come from anywhere, so it is checked before it is used, and the page allows no script but its own (CSP in index.html).
import { said, vi } from './lang.js';
import { floorsIn } from './floors.js';
import { whole } from './share.js';
export const FORMAT = 'dcviet-view', VERSION = 1, EXTENSION = '.dcvview';

async function textOf(blob) {
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x1f || head[1] !== 0x8b) throw new Error(vi`Đây không phải gói xem ${EXTENSION} của DCFrame.`);
  if (typeof DecompressionStream === 'undefined') throw new Error(vi('Trình duyệt này cũ, chưa mở được gói xem. Hãy cập nhật trình duyệt.'));
  try { return await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
  catch { throw new Error(vi('Gói xem bị hỏng hoặc tải chưa hết.')); }
}

// The page writes numbers into its pictures as they are, and a file can hold text where a number is expected: the three characters that could turn text into markup are
// replaced by look-alikes, in every text of the file. The CSP stops scripts even without this.
const LOOKALIKE = { '<': '‹', '>': '›', '"': '″' };
const plain = (text) => text.replace(/[<>"]/g, (c) => LOOKALIKE[c]);

/** Opens a package, or the pieces of one as a sign-in server gives them (share.js); the message of an error is for the reader. reword: only for the sample project, which is ours to put into another language; the words of a real file are shown as they are. */
export async function openPackage(blob, name, access = null, reword = (text) => text) {
  const texts = await Promise.all([blob].flat().map(textOf));
  let root; try { root = whole(texts.map((text) => JSON.parse(reword(text), (key, value) => (typeof value === 'string' ? plain(value) : value)))); } catch { throw new Error(vi('Gói xem bị hỏng hoặc tải chưa hết.')); }
  if (root?.format !== FORMAT) throw new Error(vi`Đây không phải gói xem ${EXTENSION} của DCFrame.`);
  if (!(root.version <= VERSION)) throw new Error(vi('Gói xem này do bản DCFrame mới hơn trang web xuất ra. Hãy cập nhật trang web.'));
  if (access && root.access) Object.assign(root.access, access); // which version it is and whether it is issued: only the server knows
  const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : null), project = root.project, stories = Object.fromEntries(Object.entries(root.stories || {}).map(([k, v]) => [plain(k), v]));
  if (!own(project, 'workspace__state') ) throw new Error(vi('Gói xem thiếu dữ liệu.'));
  const copy = (o) => structuredClone(o); // the page writes on what it is given (the check state of a beam): the package stays as read
  return {
    name, builtAt: new Date(root.builtUtc), app: root.app || '', projectId: root.projectId,
    access: root.access && Array.isArray(root.access.parts) ? { role: String(root.access.role || ''), name: said(String(root.access.name || '')), version: Number(root.access.version) || null, issued: root.access.issuedUtc ? new Date(root.access.issuedUtc) : null, note: said(String(root.access.note || '')), parts: root.access.parts.map(String), kinds: Array.isArray(root.access.kinds) ? root.access.kinds.map(String) : null } : null, // kinds: of elements (dam, cot-vach, san), null: all; the part of the project a sign-in server gave to this role; null: everything
    floors: floorsIn({ stories }), // the storeys and their beams, for joining several packages (floors.js)
    /** Answers like the relay: the same tool names, arguments and objects. */
    answer(tool, args = {}) {
      const whole = own(project, tool); if (whole) return copy(whole);
      const story = own(stories, args.Story); if (!story) throw new Error(vi`Gói xem không có tầng ${args.Story}.`);
      const found = own(story, tool);
      if (!found) return { Story: args.Story, Beams: [], Axes: [], Members: [] };
      if (!args.Beams) return copy(found);
      const wanted = new Set(args.Beams); return copy({ ...found, Beams: found.Beams.filter((b) => wanted.has(b.Code)) });
    },
  };
}
