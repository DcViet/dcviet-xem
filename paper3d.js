// The drawing on squared paper (spec docs/specs/web-style.md, WST): what the 3D scenes of the outer pages share. intro.js (the way into the house) and tale.js (how a beam is checked) stand on it.
// Drawing only. The colours are the ones of paper.css, read from the page. Scene: metres, Y up; the data: mm, Z up.
import * as THREE from 'three';
import { isLight } from './theme.js';

export const M = 0.001, V = (x, y, z) => new THREE.Vector3(x, y, z), at = (x, y, z) => V(x * M, z * M, -y * M), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
export const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const chance = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const isTie = (s) => s.Role === 'ClosedTie' || s.Role === 'CrossTie';
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
export const css3d = (m) => 'matrix3d(' + m.elements.map((n, i) => (i === 10 ? 1 : +(n / m.elements[15]).toFixed(9))).join() + ')';

/** The sheet with its camera, sun, materials and pens. host: where the colours are read; room(): width and height in CSS pixels; sized(): called when they changed; clear: nothing is drawn where nothing stands, the page shows there. */
export function paperStage(canvas, host, { small, room, sized, clear = false }) {
  const css = getComputedStyle(host), ink = (name) => new THREE.Color((css.getPropertyValue('--d-' + name) || css.getPropertyValue('--' + name)).trim()), square = (name) => ({ value: ink(name).convertLinearToSRGB().sub(ink('paper').convertLinearToSRGB()) }); // square: how much a line of the squared paper differs from it
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: clear, premultipliedAlpha: !clear, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 600); scene.background = ink('paper'); scene.fog = new THREE.FogExp2(ink('paper'), 0.0075);
  const PX = { value: 1 }, SIZE = { value: new THREE.Vector2(1, 1) }; // device pixels in a CSS pixel; the picture in CSS pixels
  const sun = new THREE.DirectionalLight(0xffffff, 3.2), fill = new THREE.DirectionalLight(0xd4dbe6, 0.75), SUN = V(-44, 46, 24);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 220 });
  fill.position.set(46, 14, 30); scene.add(new THREE.HemisphereLight(0xffffff, 0x8b8f98, 0.75), sun, sun.target, fill);

  // ---- the material: white in the sun, blue in the shade, an ink line round every face; a piece grows along its length and goes the same way
  const INK = { cLit: { value: ink('face') }, cShade: { value: ink('shade') }, cBlue: { value: ink('cut') }, cPen: { value: ink('pen') } };
  function paperStone(own) {
    const m = new THREE.MeshStandardMaterial({ color: 0xdcdddf, roughness: 0.86, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, own, INK, { uPx: PX });
      s.vertexShader = 'attribute float aSeed;varying vec3 vS,vH,vNo;varying float vSeed;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vS=position*sc;vH=sc*.5;
        #else
        vS=position;vH=vec3(0.);
        #endif
        vSeed=aSeed;vNo=normal;`);
      const w = small ? '.35' : '.62';
      s.fragmentShader = 'varying vec3 vS,vH,vNo;varying float vSeed;uniform float uGrow,uSeam,uPx;uniform vec3 cLit,cShade,cBlue,cPen;\n' + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        float along=vH.x>0.?(vS.x+vH.x)/(2.*vH.x):.5,front=uGrow*1.3-(along*.55+vSeed*.7);if(front<0.)discard;float fresh=(1.-smoothstep(.0,.05,front))*step(uGrow,.995);
        float seam=0.;if(vH.x>0.){vec3 d=vH-abs(vS),a=abs(vNo);float e=a.x>.5?min(d.y,d.z):a.y>.5?min(d.x,d.z):min(d.x,d.y),fw=fwidth(e)*uPx;seam=1.-smoothstep(fw*${w},fw*${w}+fwidth(e)*1.2,e);}`)
        .replace('#include <opaque_fragment>', `vec3 fc=mix(cShade,cLit,smoothstep(.13,.62,dot(outgoingLight,vec3(.3333))));
        if(opacity<.999){float ht=abs(fract((gl_FragCoord.x-gl_FragCoord.y)/uPx/6.5)-.5)*6.5;fc=cBlue;diffuseColor.a=mix(.07,.5,1.-smoothstep(.35,.95,ht))*smoothstep(1.,.5,opacity);} // cut concrete is hatched
        fc=mix(mix(fc,cBlue,fresh),cPen,seam*uSeam);diffuseColor.a=mix(diffuseColor.a,1.,seam*uSeam*step(opacity,.999));outgoingLight=fc;
        #include <opaque_fragment>`);
    };
    return m;
  }
  /** Lines as strips of a fixed width on the screen (w: half of it, CSS px): one draw for all of them, sharp at any distance. pos: six numbers a line; more: four numbers of its own for each line. */
  function strokes(pos, more, w, color, o = {}) {
    const n = pos.length / 6, g = new THREE.InstancedBufferGeometry(), ends = new THREE.InstancedInterleavedBuffer(new Float32Array(pos), 6, 1);
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    g.setAttribute('aA', new THREE.InterleavedBufferAttribute(ends, 3, 0)); g.setAttribute('aB', new THREE.InterleavedBufferAttribute(ends, 3, 3)); g.setAttribute('aE', new THREE.InstancedBufferAttribute(new Float32Array(more || n * 4), 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 9 }, o: { value: 1 }, haze: { value: 0 }, w: { value: w }, ink: { value: color }, size: SIZE, ...o.uniforms },
      vertexShader: `attribute vec3 aA,aB;attribute vec4 aE;uniform float w;uniform vec2 size;varying float vT,vD;${o.head || ''}void main(){vec3 a=aA,b=aB;${o.move || ''}vec4 p=modelViewMatrix*vec4(a,1.),q=modelViewMatrix*vec4(b,1.);
        const float N=-.12;if(p.z>N&&q.z<N)p=mix(q,p,(N-q.z)/(p.z-q.z));else if(q.z>N&&p.z<N)q=mix(p,q,(N-p.z)/(q.z-p.z));vD=-mix(p.z,q.z,position.x);vT=${o.when || '0.'};p.xyz*=.9985;q.xyz*=.9985;
        vec4 c=projectionMatrix*p,e=projectionMatrix*q;vec2 k=(e.xy/e.w-c.xy/c.w)*size;k=length(k)>1e-6?normalize(k):vec2(1.,0.);vec4 r=position.x<.5?c:e;r.xy+=(vec2(-k.y,k.x)*position.y+k*(position.x*2.-1.))*w/size*r.w;gl_Position=r;}`,
      fragmentShader: 'uniform float t,o,haze;uniform vec3 ink;varying float vT,vD;void main(){if(vT>t)discard;gl_FragColor=vec4(ink,o*exp(-haze*haze*vD*vD));}' });
    const l = new THREE.Mesh(g, m); l.frustumCulled = false; return l;
  }

  // ---- the picture is drawn aside; where faces meet it is darkened a little, and the squares of the paper show where nothing stands in front of it
  const target = (samples) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer: !!samples, ...(samples && { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }) }), fine = target(4), plain = target(4), dusk = [target(0), target(0)];
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flatScene = new THREE.Scene().add(sheet), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = (code, uniforms) => new THREE.ShaderMaterial({ depthTest: false, uniforms, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform highp sampler2D z;float Z(vec2 u){return 60./(600.-textureLod(z,u,0.).r*599.9);}' + code });
  const shade = pass(`uniform vec2 tn,px;vec3 P(vec2 u){float s=Z(u);return vec3((u*2.-1.)*tn*s,-s);}
    void main(){vec3 p=P(v);if(-p.z>400.){gl_FragColor=vec4(1.);return;}vec2 X=vec2(px.x,0.),Y=vec2(0.,px.y);vec3 r=P(v+X)-p,l=p-P(v-X),u=P(v+Y)-p,b=p-P(v-Y),N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
    float R=min(2.6,-p.z*.034),s=0.,g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));vec2 k=R/(-p.z)/tn*.5;
    for(int i=0;i<14;i++){float a=(float(i)+g)/14.,h=(float(i)+g)*2.39996+g*6.2832;vec3 w=P(v+vec2(cos(h),sin(h))*k*sqrt(a))-p;float d=length(w);s+=max(0.,dot(N,w)/max(d,1e-4)-.07)*max(0.,1.-d*d/(R*R*1.6));}
    gl_FragColor=vec4(vec3(clamp(1.-s*.3,0.,1.)),1.);}`, { z: { value: null }, tn: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } });
  const soft = pass('uniform sampler2D a;uniform vec2 px;void main(){float c=Z(v),s=0.,k=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 u=v+(vec2(float(i),float(j))-1.5)*px;float w=max(1e-3,1.-abs(Z(u)-c)/(c*.012));s+=texture2D(a,u).r*w;k+=w;}gl_FragColor=vec4(vec3(s/k),1.);}', { z: { value: null }, a: { value: null }, px: { value: new THREE.Vector2() } });
  const last = pass(`uniform sampler2D a,b;uniform float uPx;uniform vec3 g1,g2;void main(){vec3 x=texture2D(a,v).rgb*mix(vec3(.66,.73,.88),vec3(1.),texture2D(b,v).r);x=mix(x*12.92,1.055*pow(max(x,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,x));
    if(texture2D(z,v).r>=1.){vec2 g=floor(gl_FragCoord.xy/uPx),f=step(mod(g,18.),vec2(.5)),c=step(mod(g,90.),vec2(.5));${isLight() ? 'x*=mix(vec3(1.),vec3(.76,.85,.96),max(max(f.x,f.y)*.2,max(c.x,c.y)*.42));' : 'x+=max(c.x,c.y)>0.?g1:g2*max(f.x,f.y);'}}
    float k=1.;${clear ? 'k=0.;ivec2 e=textureSize(z,0)-1;vec2 to=vec2(e+1)/(vec2(textureSize(b,0))*2.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)k+=1.-step(1.,texelFetch(z,clamp(ivec2(gl_FragCoord.xy*to)+ivec2(i,j),ivec2(0),e),0).r);k/=9.;' : ''}gl_FragColor=vec4(x,k);}`, { z: { value: null }, a: { value: null }, b: { value: null }, uPx: PX, g1: square('g1'), g2: square('g2') });
  const run = (m, to) => { sheet.material = m; R.setRenderTarget(to); R.render(flatScene, flatCam); };
  const view = { w: 0, h: 0 }, own = Math.max(1, devicePixelRatio); let HI = 2;
  function size() {
    const [w, h] = room(); if (!w || !h || (w === view.w && h === view.h)) return; view.w = w; view.h = h; HI = Math.max(Math.min(own, 2), Math.min(3, Math.max(2, own), Math.sqrt(9e6 / (w * h)))); const lo = Math.min(own, HI);
    R.setPixelRatio(HI); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); SIZE.value.set(w, h); fine.setSize((w * HI) | 0, (h * HI) | 0); plain.setSize((w * lo) | 0, (h * lo) | 0); for (const t of dusk) t.setSize((w * HI) / 2 | 0, (h * HI) / 2 | 0); sized();
  }
  function draw(main) {
    PX.value = main === fine ? HI : Math.min(own, HI); R.setRenderTarget(main); R.render(scene, cam); const y = Math.tan((cam.fov * Math.PI) / 360);
    for (const m of [shade, soft]) { m.uniforms.z.value = main.depthTexture; m.uniforms.px.value.set(1 / dusk[0].width, 1 / dusk[0].height); } shade.uniforms.tn.value.set(y * cam.aspect, y); run(shade, dusk[0]); soft.uniforms.a.value = dusk[0].texture; run(soft, dusk[1]);
    PX.value = HI; last.uniforms.a.value = main.texture; last.uniforms.b.value = dusk[1].texture; last.uniforms.z.value = main.depthTexture; run(last, null);
  }

  /** The words lie in the drawing: the view of the picture under them, handed to the browser as a matrix (css3d). */
  const onScreen = (matrix, out) => out.set(view.w / 2, 0, 0, view.w / 2, 0, -view.h / 2, 0, view.h / 2, 0, 0, 0, 0, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(matrix);
  function dispose() {
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); for (const t of [fine, plain, ...dusk]) { t.depthTexture?.dispose(); t.dispose(); } for (const m of [shade, soft, last]) m.dispose(); sun.shadow.map?.dispose(); R.dispose(); R.forceContextLoss();
  }
  return { R, scene, cam, sun, SUN, PX, ink, paperStone, strokes, fine, plain, view, size, draw, onScreen, dispose };
}

/** The colours of the bars of a cage, as on the drawings of dcviet: top blue, bottom orange, stirrups grey. */
export function paperBars(kit, cage) {
  const BAR = { Top: kit.ink('steel'), Bottom: kit.ink('orange') }, TIE = kit.ink('tie');
  for (const b of cage.bars) { const color = BAR[b.userData.role] || TIE; b.material.dispose(); b.material = new THREE.MeshLambertMaterial({ color, emissive: color, fog: false, transparent: true }); b.renderOrder = 1; }
}

/** The size of the concrete of a beam and its centre: mm in the data, metres in the scene. */
export function beamBox(line) {
  const C = line.Concrete, side = (k, f) => Math[f](...C.map((c) => c[k])), X0 = side('X0', 'min'), X1 = side('X1', 'max'), Y0 = side('Y0', 'min'), Y1 = side('Y1', 'max'), Z0 = side('Z0', 'min'), Z1 = side('Z1', 'max');
  return { X0, X1, cx: (X0 + X1) / 2, cy: (Y0 + Y1) / 2, cz: (Z0 + Z1) / 2, LB: (X1 - X0) * M, WB: (Y1 - Y0) * M, HB: (Z1 - Z0) * M };
}

/** The notes on the bars of one beam. page: where the words are put; cut: the part of the beam that keeps its concrete (a note keeps off its edge). Answers draw(now). */
export function beamNotes(kit, cage, line, { page, small, cut = 1 }) {
  const { X1, cx, cy, cz, LB, WB, HB } = beamBox(line), { ink, cam } = kit, BAR = { Top: ink('steel'), Bottom: ink('orange') }, TIE = ink('tie');
  // ---- the notes, as dcviet writes them on a section: a rake with a leg on every bar (slashes on stirrups), a square way out of the beam, a bubble with the mark and "nØd" beside it
  const K = small ? 2 : 1, BR = 0.112 * K, FONT = 0.14 * K, STUB = 0.13 * K, GAP = 0.05 * K, ROD = 0.0085 * K, zF = WB / 2 + 0.22, tags = [], rodsAt = [], beads = [];
  {
    const lx = (n) => (n - cx) * M, ly = (n) => (n - cz) * M, lz = (n) => (n - cy) * M, right = lx(Math.max(X1, ...line.Sets.filter((s) => !isTie(s)).map((s) => Math.max(...s.Path.filter((_, i) => i % 3 === 0)))));
    const items = line.Sets.map((s) => {
      const tie = isTie(s), text = s.Shifts.length + 'Ø' + s.Diameter + (tie ? 'a' + Math.round(s.Spacing) : ''), px = tie ? [s.Path[0] + Math.min(...s.Shifts), s.Path[0] + Math.max(...s.Shifts)] : s.Path.filter((_, i) => i % 3 === 0), level = tie ? 0 : s.Role === 'Bottom' ? Math.min(...s.Path.filter((_, i) => i % 3 === 2)) : Math.max(...s.Path.filter((_, i) => i % 3 === 2));
      return { s, tie, text, level, a: lx(Math.min(...px)), b: lx(Math.max(...px)), row: tie ? 2 : s.Role === 'Bottom' ? -1 : 1, w: STUB + 2 * BR + GAP + text.length * 0.6 * FONT };
    });
    // Places along the beam: no note over another one, none across the riser of a higher row, everything inside the length of the bars.
    const place = (list) => {
      let best = null;
      const next = (i, cost, set) => {
        if (best && cost >= best.cost) return; if (i === list.length) { best = { cost, set: [...set] }; return; }
        const n = list[i];
        for (let k = 1; k < 14; k++) {
          const u = k / 14, x = n.a + (n.b - n.a) * u; if (x + n.w > right + 0.02) continue;
          const free = set.every((y, j) => y === null || (list[j].row === n.row ? x > y + list[j].w + 0.08 * K || y > x + n.w + 0.08 * K : (y < x - 0.06 * K || y > x + n.w + 0.03 * K) && Math.abs(x - y) > 0.32));
          if (free) { set.push(x); next(i + 1, cost + Math.abs(u - 0.42) + (Math.abs(x + LB / 2 - LB * cut) < 0.3 ? 0.3 : 0), set); set.pop(); }
        }
        set.push(null); next(i + 1, cost + 9, set); set.pop();
      };
      next(0, 0, []); return best.set;
    };
    const rod = (a, b, from, to) => rodsAt.push({ a, b, from, to, tag: tags.length }), slash = 0.024 * Math.sqrt(K);
    for (const list of [items.filter((n) => n.row > 0).sort((p, n) => n.row - p.row || p.a - n.a), items.filter((n) => n.row < 0).sort((p, n) => p.a - n.a)]) place(list).forEach((x, i) => {
      if (x === null) return; const { s, tie, text, row, level } = list[i], dir = row > 0 ? 1 : -1, rowY = dir * (HB / 2 + (row === 2 ? 0.8 : row === 1 ? 0.42 : 0.44) * K); let y;
      if (tie) {
        const z = lz(Math.max(...s.Path.filter((_, k) => k % 3 === 1))), each = s.Shifts.map((d) => lx(s.Path[0] + d)), n = Math.max(1, Math.min(each.length - 2, each.reduce((m, e, j) => (Math.abs(e - x) < Math.abs(each[m] - x) ? j : m), 0))), near = each.slice(n - 1, n + 2);
        x = each[n]; y = 0.06; rod(V(near[0], y, z + 0.008), V(near.at(-1), y, z + 0.008), 0, 0.25); for (const e of near) rod(V(e - slash, y - slash, z + 0.01), V(e + slash, y + slash, z + 0.01), 0, 0.15); rod(V(x, y, z + 0.008), V(x, y, zF), 0.2, 0.4);
      } else {
        const by = ly(level), each = s.Shifts.map((d) => lz(s.Path[1] + d)), outer = s.Layer <= 1, to = outer ? dir : -dir, r = (s.Diameter / 2) * M; y = outer ? dir * (HB / 2 + 0.12) : by - dir * 0.05;
        for (const z of each) { rod(V(x, by + to * r, z), V(x, y, z), 0, 0.2); beads.push({ at: V(x, by + to * r, z), tag: tags.length }); } rod(V(x, y, Math.min(...each)), V(x, y, zF), 0.15, 0.4);
      }
      rod(V(x, y, zF), V(x, rowY, zF), 0.38, 0.72); rod(V(x, rowY, zF), V(x + STUB, rowY, zF), 0.7, 0.82);
      const color = BAR[s.Role] || TIE, centre = V(x + STUB + BR, rowY, zF), disc = new THREE.Group(), face = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, 0.035 * K, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: ink('face'), fog: false })), rim = new THREE.Mesh(new THREE.TorusGeometry(BR, 0.0115 * K, 12, 64), new THREE.MeshBasicMaterial({ color, fog: false }));
      rim.position.z = 0.0175 * K; disc.add(face, rim); disc.position.copy(centre); cage.group.add(disc);
      const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = `<i>${esc(s.Mark)}</i><b style="left:${((BR + GAP) / FONT) * 40}px;color:var(--${s.Role === 'Bottom' ? 'rust' : s.Role === 'Top' ? 'steel' : 'tie'})">${esc(text)}</b>`; page.append(el);
      tags.push({ el, disc, at: centre.clone().add(V(0, 0, 0.02 * K)), late: (x + LB / 2) / LB, q: 0 });
    });
  }
  const pen = new THREE.MeshBasicMaterial({ color: ink('pen'), fog: false }), rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), pen, rodsAt.length), dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), pen, Math.max(1, beads.length)); rods.frustumCulled = dots.frustumCulled = false; cage.group.add(rods, dots);
  const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), mC = new THREE.Matrix4(), vA = V(0, 0, 0), vB = V(0, 0, 0), vC = V(0, 0, 0), none = new THREE.Quaternion(), turn = new THREE.Quaternion(); let notesAt = -1;
  /** now: 0 none, 0.115 and more: all of them. */
  return function draw(now) {
    rods.visible = dots.visible = now > 0; for (const g of tags) g.q = Math.min(1, Math.max(0, (now - 0.03 * g.late) / 0.085));
    if (now !== notesAt) {
      notesAt = now;
      rodsAt.forEach((s, i) => { const u = Math.min(1, Math.max(0, (tags[s.tag].q - s.from) / (s.to - s.from))), l = vA.copy(s.b).sub(s.a).length(); vB.copy(s.a).addScaledVector(vA, u / 2); rods.setMatrixAt(i, mA.compose(vB, turn.setFromUnitVectors(UP, vA.divideScalar(l)), vC.set(u ? ROD : 0, u ? l * u + ROD : 0, u ? ROD : 0))); }); rods.instanceMatrix.needsUpdate = true;
      beads.forEach((b, i) => dots.setMatrixAt(i, mA.compose(b.at, none, vC.setScalar(ease(0, 0.12, tags[b.tag].q) * 0.013 * Math.sqrt(K))))); dots.instanceMatrix.needsUpdate = true;
    }
    kit.onScreen(cage.group.matrixWorld, mA);
    for (const g of tags) { const u = ease(0.8, 0.95, g.q); g.disc.visible = u > 0; g.disc.scale.setScalar(Math.max(0.001, u)); g.el.style.opacity = ease(0.88, 1, g.q); if (u > 0) g.el.style.transform = css3d(mB.copy(mA).multiply(mC.makeTranslation(g.at)).scale(vC.set(FONT / 40, -FONT / 40, 1))); }
  };
}
