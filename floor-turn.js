// One floor of the made-up house, its beams and walls, turning slowly beside the sign-in form (spec docs/specs/web-style.md, WST-R65). To look at only: nothing of it can be pressed or dragged.
// The still picture anh-mat-bang.webp is its first position, and is what stands there without a 3D browser, or for somebody who asks for less motion.
import * as THREE from 'three';
import { demoHouse } from './demo-house.js';
import { M, RIGHT, UP, V, at, paperStage } from './paper3d.js';

const TURN = 80, START = -38, TILT = 36, FAR = 150, FOV = 12.9; // seconds for a full turn; degrees; metres; degrees

/** The floor on a canvas. room(): its size in CSS pixels. Answers { kit, draw(degrees, main) }. */
export function floorStage(canvas, host, room) {
  const kit = paperStage(canvas, host, { small: true, clear: true, room, sized() {} }), { scene, cam, sun, SUN, paperStone } = kit, floor = demoHouse().stories[0], pieces = [];
  for (const b of floor.beams) {
    const a = at(b.StartX, b.StartY, 0), d = at(b.EndX, b.EndY, 0).sub(a), l = d.length(), h = b.Height * M, pos = a.addScaledVector(d, 0.5); pos.y = -h / 2;
    pieces.push([pos, new THREE.Quaternion().setFromUnitVectors(RIGHT, d.divideScalar(l)), V(l, h, b.Width * M)]);
  }
  for (const w of floor.walls) {
    const a = at(w.StartX, w.StartY, 0), e = at(w.EndX, w.EndY, 0), h = (w.TopZ - w.BottomZ) * M;
    pieces.push([V((a.x + e.x) / 2, -h / 2 - 0.02, (a.z + e.z) / 2), new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(a.z - e.z, e.x - a.x)), V(a.distanceTo(e), h, w.Thickness * M)]);
  }
  const box = new THREE.BoxGeometry(1, 1, 1).setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(pieces.length), 1)), all = new THREE.InstancedMesh(box, paperStone({ uGrow: { value: 1.3 }, uSeam: { value: 0.95 } }), pieces.length), m = new THREE.Matrix4();
  pieces.forEach((p, i) => all.setMatrixAt(i, m.compose(...p))); all.castShadow = all.receiveShadow = true; all.frustumCulled = false; scene.add(all);
  const foot = V(23.4, -4, -10.5), way = V(0, 0, 0), light = V(0, 0, 0); scene.fog.density = 0.0004; cam.fov = FOV; sun.target.position.copy(foot);
  /** The eye and the sun go round together, which looks as if the floor turned under a sun that stands still. */
  function draw(degrees, main = kit.fine) {
    const turn = THREE.MathUtils.degToRad(degrees), tilt = THREE.MathUtils.degToRad(TILT); way.set(0, Math.sin(tilt), Math.cos(tilt)).applyAxisAngle(UP, turn); cam.position.copy(foot).addScaledVector(way, FAR); cam.lookAt(foot);
    sun.position.copy(foot).add(light.copy(SUN).applyAxisAngle(UP, turn - THREE.MathUtils.degToRad(START))); kit.draw(main);
  }
  return { kit, draw };
}

/** Puts the turning floor over the still picture in el; host: where the colours are read. Answers stop(). */
export function turnFloor(el, host) {
  const canvas = document.createElement('canvas'); let stage = null, raf = 0, began = 0, before = 0, times = [], main = null;
  const stop = () => { cancelAnimationFrame(raf); canvas.removeEventListener('webglcontextlost', stop); el.classList.remove('turning'); canvas.remove(); stage?.kit.dispose(); stage = null; };
  function tick(now) {
    raf = requestAnimationFrame(tick); if (!el.clientWidth) { before = 0; return; } // out of sight: on a short phone, and beside the wide lists
    try {
      if (!stage) { el.append(canvas); stage = floorStage(canvas, host, () => [canvas.clientWidth, canvas.clientHeight]); main = stage.kit.fine; }
      stage.kit.size(); began ||= now; stage.draw(START - ((now - began) / 1000) * (360 / TURN), main); if (stage.kit.R.getContext().isContextLost()) throw new Error('no WebGL'); el.classList.add('turning');
    } catch (e) { console.warn('floor:', e.message); return stop(); }
    if (before) times.push(now - before); before = now; if (times.length < 60) return;
    times.sort((a, b) => a - b); if (times[30] > 34) { if (main === stage.kit.plain) return stop(); main = stage.kit.plain; } times = []; // a slow machine draws it plainer; if that is slow too, the still picture does
  }
  canvas.addEventListener('webglcontextlost', stop); raf = requestAnimationFrame(tick); return stop;
}
