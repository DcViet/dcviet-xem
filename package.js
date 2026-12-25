// A view package (.dcvview): the answers of dcviet taken at one moment, in one gzip file of JSON (spec docs/specs/view-package.md). Read here in place of the relay;
// the page draws the same objects either way. A file can come from anywhere, so it is checked before it is used, and the page allows no script but its own (CSP in index.html).
export const FORMAT = 'dcviet-view', VERSION = 1, EXTENSION = '.dcvview';

async function textOf(blob) {
  const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x1f || head[1] !== 0x8b) throw new Error(`Đây không phải gói xem ${EXTENSION} của dcviet.`);
  if (typeof DecompressionStream === 'undefined') throw new Error('Trình duyệt này cũ, chưa mở được gói xem. Hãy cập nhật trình duyệt.');
  try { return await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
  catch { throw new Error('Gói xem bị hỏng hoặc tải chưa hết.'); }
}

// The page writes numbers into its pictures as they are, and a file can hold text where a number is expected: the three characters that could turn text into markup are
// replaced by look-alikes, in every text of the file. The CSP stops scripts even without this.
const LOOKALIKE = { '<': '‹', '>': '›', '"': '″' };
const plain = (text) => text.replace(/[<>"]/g, (c) => LOOKALIKE[c]);

/** Opens a package; the message of an error is for the reader. */
export async function openPackage(blob, name, access = null) {
  const text = await textOf(blob);
  let root; try { root = JSON.parse(text, (key, value) => (typeof value === 'string' ? plain(value) : value)); } catch { throw new Error('Gói xem bị hỏng hoặc tải chưa hết.'); }
  if (root?.format !== FORMAT) throw new Error(`Đây không phải gói xem ${EXTENSION} của dcviet.`);
  if (!(root.version <= VERSION)) throw new Error('Gói xem này do bản dcviet mới hơn trang web xuất ra. Hãy cập nhật trang web.');
  if (access && root.access) Object.assign(root.access, access); // which version it is and whether it is issued: only the server knows
  const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : null), project = root.project, stories = Object.fromEntries(Object.entries(root.stories || {}).map(([k, v]) => [plain(k), v]));
  if (!own(project, 'workspace__state') ) throw new Error('Gói xem thiếu dữ liệu.');
  const copy = (o) => structuredClone(o); // the page writes on what it is given (the check state of a beam): the package stays as read
  return {
    name, builtAt: new Date(root.builtUtc), app: root.app || '', projectId: root.projectId,
    access: root.access && Array.isArray(root.access.parts) ? { role: String(root.access.role || ''), name: String(root.access.name || ''), version: Number(root.access.version) || null, issued: root.access.issuedUtc ? new Date(root.access.issuedUtc) : null, note: String(root.access.note || ''), parts: root.access.parts.map(String) } : null, // the part of the project a sign-in server gave to this role; null: everything
    /** Answers like the relay: the same tool names, arguments and objects. */
    answer(tool, args = {}) {
      const whole = own(project, tool); if (whole) return copy(whole);
      const story = own(stories, args.Story); if (!story) throw new Error(`Gói xem không có tầng ${args.Story}.`);
      const found = own(story, tool);
      if (!found) return { Story: args.Story, Beams: [], Axes: [], Members: [] };
      if (!args.Beams) return copy(found);
      const wanted = new Set(args.Beams); return copy({ ...found, Beams: found.Beams.filter((b) => wanted.has(b.Code)) });
    },
  };
}
