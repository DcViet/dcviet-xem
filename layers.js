// What the plan and the 3D view can show, in two steps: the element first, then one kind of its data (spec docs/specs/web-layers.md). "Dầm" + "M" is the moment of the beams, never of anything else.
// A new kind of data is one line here plus its drawing. A layer without data, or outside the rights of the reader, is not offered.
import { FORCES, PART_FORCES } from './forces.js';

const force = (k, f = FORCES[k]) => ({ k, name: k, long: 'biểu đồ ' + f.name.replace(/^./, (c) => c.toLowerCase()), part: 'noiLuc' });
/** forces: only where the forces of the columns, walls and slabs, or the steel of the slabs, are there (the sample building, until dcviet answers them). */
const forcesOf = (object) => Object.entries(PART_FORCES[object]).map(([k, f]) => ({ ...force(k, f), forces: true }));
/** k: the key kept in app.layer; name: on the switch (view → text when it differs); long: in the command list; part: the right it needs (quyen.json); views: only there; compares: only where the parts carry a comparison with Revit; steel: only where dcviet has steel entered for the columns and walls. */
export const OBJECTS = {
  beam: { name: 'Dầm', layers: [
    { k: 'info', name: (view) => (view === '3d' ? 'Khối dầm' : 'Mã dầm'), long: 'mã dầm' },
    { k: 'steel', name: 'Thép', long: 'thép trên mặt bằng', part: 'thep', views: ['map'] },
    { k: 'compare', name: 'So với Revit', long: 'so với Revit', part: 'noiBo', compares: true },
    force('M'), force('V'), force('T')] },
  vert: { name: 'Cột, vách', layers: [{ k: 'size', name: 'Tiết diện', long: 'tiết diện' }, { k: 'steel', name: 'Thép', long: 'thép cột, vách', part: 'thep', steel: true }, { k: 'compare', name: 'So với Revit', long: 'so với Revit', part: 'noiBo', compares: true }, ...forcesOf('vert')] },
  slab: { name: 'Sàn', layers: [{ k: 'size', name: 'Bề dày', long: 'bề dày, diện tích' }, { k: 'steel', name: 'Thép', long: 'thép gia cường sàn', part: 'thep', forces: true }, { k: 'compare', name: 'So với Revit', long: 'so với Revit', part: 'noiBo', compares: true }, ...forcesOf('slab')] },
};
/** The layers of an element that can be shown now. where: { view, can(part), compared(object), forced() } */
export const layersOf = (object, { view, can, compared, forced, steeled }) => OBJECTS[object].layers.filter((l) => (!l.part || can(l.part)) && (!l.views || l.views.includes(view)) && (!l.compares || compared(object)) && (!l.forces || forced()) && (!l.steel || steeled()));
