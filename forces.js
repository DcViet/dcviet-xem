// Force diagrams of the beams (beam__force-diagrams), prepared once for the plan and for the 3D view. The values are the ones dcviet returned; only the picture is worked out here:
// where a curve meets the axis and the bounds of the regions, so that each piece takes the tint of its own check (rule of the plan of dcviet, PDO-R38).
import { LOCALE, vi } from './lang.js';
import { tinted } from './theme.js';

export const FORCES = {
  M: { hi: 'MomentMax', lo: 'MomentMin', unit: 'kN.m', name: vi('Mô men M3'), over: vi('phía trên dầm: M âm, căng thớ trên') },
  V: { hi: 'ShearMax', lo: 'ShearMin', unit: 'kN', name: vi('Lực cắt V2'), over: vi('phía trên dầm: V âm') },
  T: { hi: 'TorsionMax', lo: 'TorsionMin', unit: 'kN.m', name: vi('Xoắn T'), over: vi('phía trên dầm: T âm') },
};
/** The forces of the other elements. dir: the local axis of the column or the wall the force acts along (V) or bends in the plane of (M); P and T have none. */
export const PART_FORCES = {
  vert: {
    P: { hi: 'AxialMax', lo: 'AxialMin', unit: 'kN', name: vi('Lực dọc P'), over: vi('P âm: nén') }, M2: { hi: 'Moment2Max', lo: 'Moment2Min', unit: 'kN.m', name: vi('Mô men M2'), over: vi('vẽ theo phương trục 3'), dir: 3 }, M3: { hi: 'Moment3Max', lo: 'Moment3Min', unit: 'kN.m', name: vi('Mô men M3'), over: vi('vẽ theo phương trục 2'), dir: 2 },
    V2: { hi: 'Shear2Max', lo: 'Shear2Min', unit: 'kN', name: vi('Lực cắt V2'), over: vi('vẽ theo phương trục 2'), dir: 2 }, V3: { hi: 'Shear3Max', lo: 'Shear3Min', unit: 'kN', name: vi('Lực cắt V3'), over: vi('vẽ theo phương trục 3'), dir: 3 }, T: { hi: 'TorsionMax', lo: 'TorsionMin', unit: 'kN.m', name: vi('Xoắn T'), over: '' },
  },
  // Per metre of the strip's width. dcviet divides the strip force of SAFE by the width at the station; the page only shows the quotient.
  slab: { M: { hi: 'MomentMax', lo: 'MomentMin', unit: 'kN.m/m', name: vi('Mô men M trên 1 m rộng'), over: vi('M âm vẽ lên trên, căng thớ trên') }, V: { hi: 'ShearMax', lo: 'ShearMin', unit: 'kN/m', name: vi('Lực cắt V trên 1 m rộng'), over: vi('V âm vẽ lên trên') } },
};
export const TINT = tinted({ passed: '#32f0a4', failed: '#ff5468', none: '#4da3ff' });
export const CURVE = '#cfe4ff';
export const fmt = (v) => ((Math.sign(v) * Math.round(Math.abs(v) * 10)) / 10).toLocaleString(LOCALE, { maximumFractionDigits: 1 }).replace('-', '−');
const stateOf = (v) => { const s = String(typeof v === 'number' ? ['missingdata', 'passed', 'failed', 'skipped'][v] : v || '').toLowerCase(); return s === 'passed' || s === 'failed' ? s : 'none'; };

/** One beam and one force: { L, s, hi, lo, peak, pieces: [{ state, pts: [[station, value]] }], tops: [[station, value]] }, or null when dcviet has no such values. Stations in m from end I. */
export function diagramOf(line, kind, f = FORCES[kind]) {
  const s = line?.Stations, hi = line?.[f.hi], lo = line?.[f.lo];
  if (!s?.length || hi?.length !== s.length || lo?.length !== s.length) return null;
  const L = s[s.length - 1]; if (!(L > 0)) return null;
  const pieces = [], bounds = line.Bounds || [0, L / 4, (3 * L) / 4, L];
  for (const v of [hi, lo]) {
    const pts = [];
    for (let i = 0; i < s.length; i++) {
      if (i) {
        const a = s[i - 1], b = s[i], va = v[i - 1], vb = v[i], cuts = bounds.filter((c) => c > a + 1e-6 && c < b - 1e-6);
        if (va * vb < 0) cuts.push(a + ((b - a) * va) / (va - vb));
        for (const c of cuts.sort((p, q) => p - q)) pts.push([c, va * vb < 0 && Math.abs(va + ((vb - va) * (c - a)) / (b - a)) < 1e-9 ? 0 : va + ((vb - va) * (c - a)) / (b - a)]);
      }
      pts.push([s[i], v[i]]);
    }
    let open = null;
    for (let i = 1; i < pts.length; i++) {
      const mid = (pts[i - 1][0] + pts[i][0]) / 2, sign = Math.sign(pts[i - 1][1] + pts[i][1]), region = mid < bounds[1] ? 0 : mid <= bounds[2] ? 1 : 2;
      if (!sign) { open = null; continue; }
      if (!open || open.sign !== sign || open.region !== region) {
        const c = line.Checks?.[region] || {};
        open = { sign, region, state: stateOf(kind === 'M' ? (sign < 0 ? c.Top : c.Bottom) : c.Shear), pts: [pts[i - 1]] }; pieces.push(open);
      }
      open.pts.push(pts[i]);
    }
  }
  const top = hi.indexOf(Math.max(...hi)), low = lo.indexOf(Math.min(...lo));
  const tops = [[s[top], hi[top]], [s[low], lo[low]]].filter(([, v], i, all) => Math.abs(v) >= 0.05 && !(i && all[0][0] === s[low] && all[0][1] === v));
  return { L, s, hi, lo, pieces, tops, peak: Math.max(Math.abs(hi[top]), Math.abs(lo[low]), ...hi.map(Math.abs), ...lo.map(Math.abs)) };
}

/** What dcviet has at the station nearest to a place along the beam (0…1 from end I): a value read, not one between two stations. */
export function readAt(d, kind, along, f = FORCES[kind]) {
  let i = 0; d.s.forEach((v, k) => { if (Math.abs(v - along * d.L) < Math.abs(d.s[i] - along * d.L)) i = k; });
  return vi`trạm ${d.s[i].toLocaleString(LOCALE, { maximumFractionDigits: 2 })} m · ${kind} ${d.hi[i] === d.lo[i] ? fmt(d.hi[i]) : `max ${fmt(d.hi[i])} · min ${fmt(d.lo[i])}`} ${f.unit}`;
}
