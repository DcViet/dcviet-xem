// A building published a few storeys at a time (spec docs/specs/web-floors.md): which version each storey is taken from, how packages are put together, and what to ask before a package is published.
// One place for all of it: the server (kho.mjs) decides by the names of the storeys alone, the page by the packages themselves. Nothing is calculated and no value is changed.
import { LOCALE, vi } from './lang.js';

/** The version every storey is shown from. versions: [{ n, floors: [[name, beams]] }]; floors null: published before storeys were told, so it stands for the whole building (WFL-R06).
 *  A storey with beams goes before one without, whichever is newer (WFL-R02, R03). Answers { of: Map name → n, whole: n of such an old version or null, used: [n], newest first }. */
export function floorsOf(versions) {
  const list = [...versions].sort((a, b) => b.n - a.n), of = new Map(), bare = new Map(); let whole = null;
  for (const v of list) {
    if (!v.floors) { whole = v.n; break; }
    for (const [name, beams] of v.floors) if (beams > 0) { if (!of.has(name)) of.set(name, v.n); } else if (!bare.has(name)) bare.set(name, v.n);
  }
  if (whole == null) for (const [name, n] of bare) if (!of.has(name)) of.set(name, n); // an old version may hold beams for them: only the packages tell
  const used = new Set([...of.values(), ...(whole == null ? [] : [whole, ...bare.values()])]); if (list.length) used.add(list[0].n); // the newest names the project, even when it adds no storey
  return { of, whole, used: [...used].sort((a, b) => b - a) };
}
/** Whether a version shows a storey with beams of its own among these versions. */
export const isShown = (versions, n) => { const { of, whole } = floorsOf(versions), v = versions.find((x) => x.n === n); return whole === n || !!v?.floors?.some(([name, beams]) => beams > 0 && of.get(name) === n) || (!!v?.floors && !v.floors.some(([, beams]) => beams > 0) && !versions.some((x) => x.n > n)); };
/** What happens to the storeys of version n when it goes: [{ name, to }], to: the version that shows it then, null when none does. */
export function without(versions, n) {
  const now = floorsOf(versions), then = floorsOf(versions.filter((v) => v.n !== n)), v = versions.find((x) => x.n === n); if (!v?.floors) return [];
  return v.floors.filter(([name]) => now.of.get(name) === n).map(([name]) => ({ name, to: then.of.get(name) ?? then.whole }));
}
/** Names of storeys in few letters: all of them up to six, else the first and the last with their count. */
export const inShort = (names) => (names.length > 6 ? vi`${names[0]} … ${names[names.length - 1]} (${names.length} tầng)` : names.join(', '));

/** The storeys of a package content ({ project, stories }): [{ name, beams, z }], z in mm or null. */
export function floorsIn(root) {
  return Object.entries(root.stories || {}).map(([name, set]) => {
    const z = set?.beam__geometry?.ElevationMm ?? listOf(set?.slabs__geometry?.Slabs).find((s) => Number.isFinite(s?.ElevationMm))?.ElevationMm ?? highest(listOf(set?.vertical__geometry?.Members));
    return { name, beams: listOf(set?.beam__table?.Beams).length, z: Number.isFinite(z) ? z : null };
  });
}
const listOf = (x) => (Array.isArray(x) ? x : []); // a file can hold anything
const highest = (members) => members.reduce((a, m) => (Number.isFinite(m?.TopZ) && !(a > m.TopZ) ? m.TopZ : a), null);

/** Several packages as one (WFL-R07 to R09): list [{ n, issued, pack, stands }], newest first, pack as openPackage gives it, stands: the storeys the server says it is shown for, when it says so. A single one is returned as it is. */
export function join(list) {
  const from = new Map(); for (const x of list) for (const name of x.stands || []) { const f = x.pack.floors.find((y) => y.name === name); if (f) from.set(name, { ...x, floor: f }); }
  for (const wantsBeams of [true, false]) for (const x of list) for (const f of x.pack.floors) if (f.beams > 0 === wantsBeams && !from.has(f.name)) from.set(f.name, { ...x, floor: f });
  const first = list[0].pack, names = list.length > 1 ? inOrder(list, from) : first.floors.map((f) => f.name), states = new Map(list.map((x) => [x.n, x.pack.answer('workspace__state')]));
  const state = () => { const s = first.answer('workspace__state'); if (list.length > 1) s.Stories = names.map((Name) => ({ Name, TableBeams: from.get(Name).floor.beams })); return s; };
  return {
    ...first, access: first.access,
    answer(tool, args = {}) {
      if (tool === 'workspace__state') return state();
      if (tool === 'slabs__list') return { Slabs: list.flatMap((x) => (own(x.pack, tool)?.Slabs || []).filter((s) => (from.get(s.Story)?.n ?? list[0].n) === x.n)) };
      const x = from.get(args.Story); if (!x) throw new Error(vi`Gói xem không có tầng ${args.Story}.`); return x.pack.answer(tool, args);
    },
    /** What the package of a storey says of the whole: materials, combinations, source file (without its list of storeys). */
    stateOf(story) { const x = from.get(story); if (!x) return {}; const { Stories, SelectedStory, ProjectName, ProjectNumber, ...rest } = states.get(x.n); return rest; },
    /** The version a storey is shown from: { n, built, issued }. */
    partOf(story) { const x = from.get(story) || list[0]; return { n: x.n, built: x.pack.builtAt, issued: x.issued || null }; },
    parts: list.map((x) => x.n),
  };
}
const own = (pack, tool) => { try { return pack.answer(tool); } catch { return null; } }; // a package made for a role may lack an answer
/** From the ground up; a storey of unknown height stands after the one before it in its own package. */
function inOrder(list, from) {
  const known = [...from].filter(([, x]) => x.floor.z != null).sort((a, b) => a[1].floor.z - b[1].floor.z).map(([name]) => name);
  for (const x of list) x.pack.floors.forEach((f, i) => { if (known.includes(f.name)) return; const before = x.pack.floors.slice(0, i).map((p) => p.name).reverse().find((p) => known.includes(p)); known.splice(before ? known.indexOf(before) + 1 : 0, 0, f.name); });
  return known;
}

/** Limits of the questions below, in mm. They only make the page ask; no calculation uses them. */
const LEVEL_OFF = 10, PLACE_OFF = 50, FEWEST = 3;
/** What is remembered of a package to compare the next one with: its file, when it was made, its storeys, and where its columns and walls stand. */
export function outline(root) {
  const places = (set) => new Map(listOf(set?.vertical__geometry?.Members).filter((m) => m?.Label).map((m) => [m.Label, m.Kind === 'Wall' ? [(m.StartX + m.EndX) / 2, (m.StartY + m.EndY) / 2] : [m.CenterX, m.CenterY]]).filter(([, p]) => p.every(Number.isFinite)));
  return { file: String(root.project?.workspace__state?.File || ''), built: String(root.builtUtc || ''), floors: floorsIn(root).map((f) => ({ ...f, places: places(root.stories[f.name]) })) };
}
/** What to ask before a package goes over those already there (WFL-R10): sentences for the reader, none when nothing stands out. now: outlines of the versions shown, newest first. */
export function doubts(next, now) {
  const at = new Map(); for (const wantsBeams of [true, false]) for (const o of now) for (const f of o.floors) if (f.beams > 0 === wantsBeams && !at.has(f.name)) at.set(f.name, { ...f, file: o.file, built: o.built });
  const over = next.floors.filter((f) => f.beams > 0 && at.get(f.name)?.beams > 0).map((f) => ({ f, was: at.get(f.name) })), told = [], names = (list) => inShort(list.map((x) => x.f.name)), mm = (v) => Math.round(v).toLocaleString(LOCALE);
  for (const file of new Set(over.filter((x) => x.was.file && next.file && x.was.file !== next.file).map((x) => x.was.file))) told.push(vi`${names(over.filter((x) => x.was.file === file))} đang lấy từ tệp ${file}, gói này từ tệp ${next.file}.`);
  const older = over.filter((x) => Date.parse(next.built) < Date.parse(x.was.built)); if (older.length) told.push(vi`${names(older)} đang có bản xuất sau gói này.`);
  const off = next.floors.map((f) => ({ f, was: at.get(f.name) })).filter((x) => x.was && x.f.z != null && x.was.z != null && Math.abs(x.f.z - x.was.z) > LEVEL_OFF); if (off.length) told.push(vi`Cao độ ${off[0].f.name} là ${mm(off[0].f.z)} mm, bản đang có ${mm(off[0].was.z)} mm${off.length > 1 ? vi`; ${off.length} tầng lệch như vậy` : ''}.`);
  const moved = shift(next, at); if (moved) told.push(vi`Cột, vách lệch khoảng ${mm(moved)} mm so với bản đang có: có thể khác công trình, hoặc hai tệp khác gốc tọa độ.`);
  return told;
}
/** How far the columns and walls of the same label stand apart, mm (the middle one), when more than half of them do; 0 otherwise. The same storey is compared where both have it, else any storey: a label keeps its place through the building. */
function shift(next, at) {
  const any = new Map(); for (const f of at.values()) for (const [label, p] of f.places) if (!any.has(label)) any.set(label, p);
  const same = next.floors.filter((f) => at.get(f.name)?.places.size), pairs = (same.length ? same.map((f) => [f.places, at.get(f.name).places]) : next.floors.map((f) => [f.places, any])).flatMap(([a, b]) => [...a].filter(([label]) => b.has(label)).map(([label, p]) => Math.hypot(p[0] - b.get(label)[0], p[1] - b.get(label)[1]))).sort((a, b) => a - b);
  const mid = pairs[Math.floor((pairs.length - 1) / 2)]; return pairs.length >= FEWEST && mid > PLACE_OFF ? mid : 0;
}
