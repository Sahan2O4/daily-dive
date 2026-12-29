/* ---------- gfx/terrain.js ----------
   Ground colours, far hills, swaying grass and rounder trees, plus a helper that
   joins scenery that never moves into a few big meshes so the game runs faster.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../../utils/rng.js';
import { NOISE } from './sky.js';

/* break up flat colours with soft patches (used on grass and sand) */
export function patchy(mat, scale, amount) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGW;' + NOISE)
      .replace('#include <color_fragment>', `float gn=fbm(vGW*${scale.toFixed(2)});float gf=vnoise(vGW*${(scale * 9).toFixed(2)});
        diffuseColor.rgb*=1.+${amount.toFixed(2)}*((gn-.47)*2.2+(gf-.5)*.35);diffuseColor.r*=1.+(gn-.47)*.35;`);
  };
  mat.customProgramCacheKey = () => 'patchy' + scale + amount;
  return mat;
}

/* ring of low-poly hills or snowy peaks behind the pond */
export function makeHills(p) {
  if (!p.hills) return null;
  const g = new THREE.Group(), lo = new THREE.Color(p.hills[0]), hi = new THREE.Color(p.hills[1]), fog = new THREE.Color(p.fog);
  [[44, 0.75, 0.25], [62, 1.35, 0.5]].forEach(([dist, k, haze], layer) => {
    const N = 90, M = 6, pos = [], col = [], r = mulberry32(300 + layer), ph = [r() * 9, r() * 9, r() * 9], c = new THREE.Color();
    const at = (i, j) => { const a = -Math.PI * 1.12 + (i / N) * Math.PI * 1.24, u = j / M;      // back half only, the camera never turns round
      const ridge = 0.45 + 0.3 * Math.sin(a * 7 + ph[0]) + 0.22 * Math.sin(a * 13 + ph[1]) + 0.2 * Math.abs(Math.sin(a * 23 + ph[2]));
      const y = p.hillH * k * ridge * Math.sin(u * Math.PI * 0.5) * (0.82 + 0.36 * Math.abs(Math.sin(i * 12.9898 + j * 78.233))), d = dist + u * 12;
      return [Math.cos(a) * d, y - 0.3, Math.sin(a) * d]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) [[i, j], [i + 1, j], [i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(([a, b]) => { const q = at(a, b); pos.push(...q);
      const t = THREE.MathUtils.smoothstep(q[1] / (p.hillH * k), 0.18, 0.62) * (0.8 + 0.2 * Math.sin(i * 5)); c.copy(lo).lerp(hi, t).lerp(fog, haze); col.push(c.r, c.g, c.b); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide, fog: false })); m.userData.noShadow = true; g.add(m);
  });
  return g;
}

/* thousands of grass blades in one draw call; the wind is done on the graphics card */
export function makeGrass(count, avoid) {
  const r = mulberry32(405), blade = [];
  for (let k = 0; k < 5; k++) { const g = new THREE.PlaneGeometry(0.085, 0.5, 1, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) / 0.5 + 0.5; p.setXYZ(i, p.getX(i) * (1 - u * 0.9), u * 0.36, u * u * 0.17); }
    g.rotateY(k * 1.25); g.translate(Math.cos(k * 2.4) * 0.09, 0, Math.sin(k * 2.4) * 0.09); blade.push(g); }
  const geo = mergeGeometries(blade), n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  const uT = { value: 0 }, mat = new THREE.MeshStandardMaterial({ color: 0x86c94f, roughness: 1, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying float vTip;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTip=position.y*2.8;vec4 gw=instanceMatrix*vec4(0.,0.,0.,1.);transformed.xz+=vTip*vTip*.1*vec2(sin(uT*1.6+gw.x*.7+gw.z*.4),cos(uT*1.3+gw.z*.6));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTip;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.8+.34*vTip;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  const m = new THREE.InstancedMesh(geo, mat, count), q = new THREE.Object3D(), c = new THREE.Color(); let i = 0, guard = 0;
  while (i < count && guard++ < count * 8) {
    const a = r() * Math.PI * 2, d = 10.9 + Math.pow(r(), 1.7) * 17, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > 12 || (Math.abs(x) < 2.6 && z > 6) || avoid.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2])) continue;
    q.position.set(x, 0.2, z); q.rotation.y = r() * 6; q.scale.setScalar(0.6 + r() * 0.75); q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, c.setHSL(0, 0, 0.8 + r() * 0.2)); i++;
  }
  m.count = i; m.receiveShadow = true; m.userData.noShadow = true; m.frustumCulled = false; m.userData.time = uT;
  return m;
}

/* leafy round tree, a softer partner for the pines */
export function makeRoundTree(leaf, leaf2, trunk, r) {
  const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 2, 7), trunk); t.position.y = 1; g.add(t);
  [[0, 2.9, 0, 1.25], [0.85, 2.45, 0.25, 0.85], [-0.8, 2.5, -0.2, 0.9], [0.1, 2.4, 0.8, 0.8], [0.15, 3.65, -0.1, 0.8]].forEach(([x, y, z, s], i) => {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), i % 2 ? leaf2 : leaf); b.position.set(x, y, z); b.rotation.set(r() * 6, r() * 6, 0); g.add(b); });
  return g;
}

/* Find scenery that never moves, then join it. `step(t)` plays the animations;
   any mesh whose position changed at some moment is left alone. */
export function batchStatic(groups, step, skip) {
  const list = [];
  groups.forEach((g) => g.traverse((o) => { const m = o.material;
    if (o.isMesh && !o.isInstancedMesh && m && m.isMeshStandardMaterial && !m.transparent && !m.map && !m.alphaTest && !m.vertexColors && m.flatShading && m.emissive.getHex() === 0 && !skip.has(m)) list.push({ o, g, m0: null, moved: false }); }));
  groups.forEach((g) => { g.visible = true; });
  for (let i = 0; i < 70; i++) { step(i * 1.37); groups.forEach((g) => g.updateMatrixWorld(true));
    list.forEach((e) => { if (!e.m0) e.m0 = e.o.matrixWorld.clone(); else if (!e.moved) for (let k = 0; k < 16; k++) if (Math.abs(e.m0.elements[k] - e.o.matrixWorld.elements[k]) > 1e-5) { e.moved = true; break; } }); }
  let joined = 0;
  groups.forEach((g) => { [THREE.FrontSide, THREE.DoubleSide].forEach((side) => {
    const mine = list.filter((e) => e.g === g && !e.moved && e.o.material.side === side); if (mine.length < 2) return;
    const geos = mine.map((e) => { const q = e.o.geometry.index ? e.o.geometry.toNonIndexed() : e.o.geometry.clone(); q.applyMatrix4(e.m0);
      Object.keys(q.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); });
      const n = q.attributes.position.count, a = new Float32Array(n * 3), c = e.o.material.color; for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.morphAttributes = {}; return q; });
    const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, side }));
    m.castShadow = m.receiveShadow = true; g.add(m); mine.forEach((e) => e.o.removeFromParent()); joined += mine.length; }); });
  return joined;
}
