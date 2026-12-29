/* ---------- gfx/models.js ----------
   Hand-built 3D models: fish, junk, rocks, the dock and the fisherman.
   They only describe shapes. Movement and rules stay in world.js.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import * as THREE from 'three';
import { mulberry32 } from '../../utils/rng.js';

const V = THREE.Vector3;
export const matte = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o || {}));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);

/* ===== fish: head points to +x ===== */
const eyeW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }), eyeB = new THREE.MeshBasicMaterial({ color: 0x10141c });
const spark = new THREE.MeshBasicMaterial({ color: 0xffffff });
const eyeG = new THREE.SphereGeometry(0.115, 12, 10), pupG = new THREE.SphereGeometry(0.07, 10, 8), sparkG = new THREE.SphereGeometry(0.024, 6, 5);
const fishCache = {};

function finShape(pts) { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) s.quadraticCurveTo(...pts[i]); return new THREE.ShapeGeometry(s, 6); }
const tailG = finShape([[0, 0.07], [-0.2, 0.12, -0.52, 0.46], [-0.4, 0.12, -0.36, 0], [-0.4, -0.12, -0.52, -0.46], [-0.2, -0.12, 0, -0.07], [0.04, 0, 0, 0.07]]);
const dorsalG = finShape([[0.3, 0.3], [0.16, 0.74, -0.22, 0.66], [-0.24, 0.46, -0.46, 0.2], [0, 0.3, 0.3, 0.3]]);
const ventralG = finShape([[0.05, -0.3], [-0.12, -0.6, -0.32, -0.54], [-0.26, -0.36, -0.36, -0.2], [-0.1, -0.3, 0.05, -0.3]]);
const sideG = finShape([[0, 0.06], [-0.2, 0.16, -0.36, 0.05], [-0.28, -0.1, 0, -0.08], [0.02, 0, 0, 0.06]]);

function fishParts(color) {
  if (fishCache[color]) return fishCache[color];
  const base = new THREE.Color(color), hsl = {}; base.getHSL(hsl);
  const back = new THREE.Color().setHSL((hsl.h + 0.97) % 1, Math.min(1, hsl.s * 1.05), hsl.l * 0.62);
  const belly = base.clone().lerp(new THREE.Color(0xfffaf0), 0.72);
  const pattern = color % 3, stripe = pattern === 1 ? new THREE.Color(0xffffff) : back.clone().multiplyScalar(0.75);
  const g = new THREE.SphereGeometry(0.5, 40, 22); g.rotateZ(Math.PI / 2);          // poles at nose and tail
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = x + 0.5;              // u: 0 tail .. 1 nose
    const taper = 0.36 + 0.64 * Math.pow(Math.min(1, u / 0.55), 0.8), up = y / 0.5;
    c.copy(base).lerp(back, THREE.MathUtils.smoothstep(up, 0.1, 0.85)).lerp(belly, THREE.MathUtils.smoothstep(-up, 0.05, 0.7));
    if (pattern === 1 && (Math.abs(u - 0.66) < 0.05 || Math.abs(u - 0.36) < 0.05)) c.copy(stripe);
    if (pattern === 0) c.lerp(stripe, 0.65 * THREE.MathUtils.smoothstep(Math.sin(u * 38), 0.35, 0.75) * THREE.MathUtils.smoothstep(up, -0.1, 0.4) * (u < 0.74 ? 1 : 0));
    if (pattern === 2 && Math.abs(up - 0.12) < 0.13 && u < 0.76) c.lerp(belly, 0.8);
    p.setXYZ(i, x * 1.5, y * 0.92 * taper * (y < 0 ? 0.92 : 1), z * 0.56 * taper);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const fin = base.clone().lerp(back, 0.35);
  return fishCache[color] = {
    g,
    body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.08, emissive: base, emissiveIntensity: 0.16 }),
    fin: new THREE.MeshStandardMaterial({ color: fin, roughness: 0.5, side: THREE.DoubleSide, emissive: fin, emissiveIntensity: 0.28 }),
    line: new THREE.MeshBasicMaterial({ color: back.clone().multiplyScalar(0.32), side: THREE.BackSide })
  };
}
export function makeFish(color) {
  const F = fishParts(color), g = new THREE.Group();
  g.add(mesh(F.g, F.body));
  const o = mesh(F.g, F.line); o.scale.set(1.035, 1.07, 1.12); o.userData.outline = true; g.add(o);
  g.add(mesh(dorsalG, F.fin), mesh(ventralG, F.fin));
  const tail = new THREE.Group(); tail.position.set(-0.68, 0, 0); tail.add(mesh(tailG, F.fin)); g.add(tail);
  [-1, 1].forEach((s) => {
    const sf = mesh(sideG, F.fin, 0.14, -0.1, 0.25 * s); sf.rotation.set(0.5 * s, 0.55 * s, 0); g.add(sf);
    g.add(mesh(eyeG, eyeW, 0.47, 0.1, 0.15 * s), mesh(pupG, eyeB, 0.51, 0.105, 0.2 * s), mesh(sparkG, spark, 0.545, 0.14, 0.255 * s));
  });
  g.userData.tail = tail;
  return g;
}

/* ===== junk: old boot and tin can ===== */
const bootG = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.34, 0.6); s.lineTo(0.1, 0.6); s.quadraticCurveTo(0.1, 0.05, 0.26, -0.06); s.quadraticCurveTo(0.62, -0.12, 0.62, -0.42);
  s.lineTo(-0.36, -0.42); s.quadraticCurveTo(-0.26, 0.05, -0.34, 0.6);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -0.13); return g;
})();
export function makeBoot() {
  const g = new THREE.Group();
  g.add(mesh(bootG, matte(0x8a5a32, { roughness: 0.6 })), mesh(new THREE.BoxGeometry(1.1, 0.12, 0.42), matte(0x2a2320), 0.13, -0.5, 0),
    mesh(new THREE.BoxGeometry(0.56, 0.12, 0.42), matte(0xc08a50), -0.12, 0.58, 0));
  const lace = matte(0xf2e4c4); for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 6), lace, 0.17 + i * 0.045, 0.34 - i * 0.15, 0); l.rotation.x = Math.PI / 2; g.add(l); }
  return g;
}
export function makeCan() {
  const g = new THREE.Group(), tin = matte(0xd5dee2, { metalness: 0.55, roughness: 0.32 });
  g.add(mesh(lathe([[0, -0.3], [0.24, -0.3], [0.27, -0.27], [0.25, -0.24], [0.25, 0.24], [0.27, 0.27], [0.24, 0.3], [0.21, 0.27], [0, 0.27]], 20), tin),
    mesh(new THREE.CylinderGeometry(0.256, 0.256, 0.34, 20), matte(0xe0483e)), mesh(new THREE.CylinderGeometry(0.259, 0.259, 0.1, 20), matte(0xfff1cf)));
  const lid = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 18), tin, -0.16, 0.42, 0); lid.rotation.z = 1.1; g.add(lid);
  g.rotation.z = 1.2; return g;
}

/* ===== rocks: chunky boulders, wet at the bottom, mossy on top (colours follow the map) ===== */
export function rockGeometry(seed) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, r = mulberry32(seed), d = [], v = new V();
  for (let i = 0; i < 9; i++) d.push([new V(r() - 0.5, r() * 0.9 - 0.35, r() - 0.5).normalize(), 0.72 + r() * 0.2]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let k = 1.05;
    d.forEach(([n, h]) => { const t = v.dot(n); if (t > 0) k = Math.min(k, h / t); });   // cut flat faces into a ball
    k += 0.025 * Math.sin(v.x * 9 + seed) * Math.sin(v.z * 8 + v.y * 7); p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals(); return g;
}
export function rockMaterial(moss) {
  const u = { uMoss: { value: new THREE.Color(0x7cb04a) }, uAmt: { value: moss } };
  const m = new THREE.MeshStandardMaterial({ color: 0x8f9a98, flatShading: true, roughness: 0.92 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW;varying float vUpN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRW=(modelMatrix*vec4(position,1.)).xyz;vUpN=normalize(mat3(modelMatrix)*normal).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW;varying float vUpN;uniform vec3 uMoss;uniform float uAmt;')
      .replace('#include <color_fragment>', `float j=sin(vRW.x*5.3+vRW.z*3.1)*sin(vRW.z*6.1-vRW.y*4.)*.12;
        diffuseColor.rgb*=.9+j;diffuseColor.rgb=mix(diffuseColor.rgb*.5,diffuseColor.rgb,smoothstep(.06,.24,vRW.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,uMoss*(.9+j),uAmt*smoothstep(.62,.8,vUpN+j)*smoothstep(.3,.55,vRW.y));`);
  };
  m.userData.moss = u.uMoss.value;
  return m;
}

/* ===== wooden dock with planks, rope-wrapped posts, a lantern, a bucket and a tackle box ===== */
export function makeDock() {
  const g = new THREE.Group(), r = mulberry32(77), tones = [0xb98450, 0xa87442, 0xc79159, 0x9c6a3b].map((c) => matte(c, { roughness: 0.88 }));
  const dark = matte(0x6d4726, { roughness: 0.95 }), rope = matte(0xe8d5a4), iron = matte(0x3b4148, { metalness: 0.5, roughness: 0.5 });
  for (let i = 0; i < 20; i++) {
    const p = mesh(new THREE.BoxGeometry(0.52, 0.13, 2.05 + r() * 0.22), tones[Math.floor(r() * 4)], -5.23 + i * 0.55, 0.235 + r() * 0.012, 7.7 + (r() - 0.5) * 0.1);
    p.rotation.y = (r() - 0.5) * 0.015; g.add(p);
    [-0.78, 0.78].forEach((z) => g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.015, 6), iron, p.position.x, 0.31, 7.7 + z)));
  }
  [6.95, 8.45].forEach((z) => g.add(mesh(new THREE.BoxGeometry(11.1, 0.2, 0.16), dark, 0, 0.08, z)));
  [[-5.35, 6.75, 0.95], [5.35, 6.75, 0.95], [-5.35, 8.65, 0.95], [5.35, 8.65, 1.9], [0, 6.72, 0.5]].forEach(([x, z, h]) => {
    g.add(mesh(new THREE.CylinderGeometry(0.15, 0.18, h + 3, 10), dark, x, h - (h + 3) / 2, z), mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 10), tones[2], x, h, z));
    for (let k = 0; k < 3; k++) { const t = mesh(new THREE.TorusGeometry(0.18, 0.035, 6, 14), rope, x, h - 0.24 - k * 0.065, z); t.rotation.x = Math.PI / 2; g.add(t); }
  });
  const lamp = new THREE.Group(); lamp.position.set(5.35, 2.1, 8.65); g.add(lamp);
  const glass = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb545, emissiveIntensity: 1.1 }); g.userData.lamp = glass;
  lamp.add(mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.3, 8), glass, 0, 0.1, 0), mesh(new THREE.ConeGeometry(0.25, 0.18, 8), iron, 0, 0.34, 0), mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 8), iron, 0, -0.07, 0));
  const pail = new THREE.Group(); pail.position.set(-1.5, 0.3, 8.2); pail.scale.setScalar(0.85); g.add(pail);
  pail.add(mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.5, 18, 1, true), matte(0x5fb0c9, { side: THREE.DoubleSide, roughness: 0.4 }), 0, 0.25, 0), mesh(new THREE.CircleGeometry(0.31, 18).rotateX(-Math.PI / 2), matte(0x3a86b0, { roughness: 0.15 }), 0, 0.4, 0));
  const rim = mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 20), iron, 0, 0.5, 0); rim.rotation.x = Math.PI / 2; pail.add(rim);
  const box = new THREE.Group(); box.position.set(2.5, 0.3, 8.15); box.rotation.y = 0.25; g.add(box);
  box.add(mesh(new THREE.BoxGeometry(0.85, 0.34, 0.5), matte(0xefe2bd), 0, 0.17, 0), mesh(new THREE.BoxGeometry(0.89, 0.2, 0.54), matte(0x5f8f4a), 0, 0.42, 0), mesh(new THREE.BoxGeometry(0.12, 0.12, 0.05), iron, 0, 0.32, 0.27));
  const h = mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 14, Math.PI), iron, 0, 0.52, 0); box.add(h);
  const coil = mesh(new THREE.TorusGeometry(0.26, 0.06, 7, 20), rope, 0.35, 0.36, 8.25); coil.rotation.x = Math.PI / 2; g.add(coil); const c2 = coil.clone(); c2.scale.setScalar(0.8); c2.position.y = 0.45; g.add(c2);
  return g;
}

/* ===== the fisherman: straw bucket hat, grey beard, yellow raincoat. Faces -z, head radius 0.3 ===== */
export function anglerMaterials() {
  return { coat: matte(0xffc916, { roughness: 0.42 }), navy: matte(0xc9a468), pants: matte(0x44719c), band: matte(0x6b4526),
    trim: matte(0xe0a400, { roughness: 0.5 }), skin: matte(0xf6bd94), rosy: matte(0xf09a80), beard: matte(0xd2ccc4, { roughness: 0.95 }), boot: matte(0x6a4128, { roughness: 0.55 }), dark: matte(0x241a14) };
}
export function makeAnglerBody(M) {
  const g = new THREE.Group();
  const torso = mesh(lathe([[0.02, 0], [0.5, 0], [0.52, 0.05], [0.47, 0.3], [0.43, 0.55], [0.41, 0.72], [0.34, 0.87], [0.2, 0.96], [0.02, 0.98]], 26), M.coat, 0, 0.5, 0); torso.scale.z = 0.86; g.add(torso);
  const hem = mesh(new THREE.TorusGeometry(0.505, 0.022, 6, 28), M.trim, 0, 0.55, 0); hem.rotation.x = Math.PI / 2; hem.scale.y = 0.86; g.add(hem);
  const hood = mesh(new THREE.SphereGeometry(0.29, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), M.coat, 0, 1.4, 0.19); hood.scale.set(1.12, 0.78, 0.8); hood.rotation.x = 1.0; g.add(hood);
  const col = mesh(new THREE.TorusGeometry(0.235, 0.075, 9, 22), M.coat, 0, 1.44, 0.02); col.rotation.x = Math.PI / 2 - 0.16; g.add(col);
  const flap = mesh(new THREE.BoxGeometry(0.1, 0.8, 0.03), M.trim, 0, 0.94, -0.395); flap.rotation.x = 0.1; g.add(flap);
  [0.72, 0.92, 1.12].forEach((y) => { const b = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10), M.dark, 0, y, -0.425 + (y - 0.72) * 0.1); b.rotation.x = Math.PI / 2; g.add(b); });
  [-1, 1].forEach((s) => { const p = mesh(new THREE.BoxGeometry(0.2, 0.18, 0.04), M.trim, 0.24 * s, 0.76, -0.355); p.rotation.y = 0.55 * s; g.add(p); });
  return g;
}
export function makeAnglerHead(M) {
  const h = new THREE.Group();
  const skull = mesh(new THREE.SphereGeometry(0.3, 24, 18), M.skin); skull.scale.set(1, 1.04, 0.96); h.add(skull);
  const beard = mesh(new THREE.SphereGeometry(0.315, 16, 12, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), M.beard, 0, -0.01, -0.02); beard.scale.set(1.02, 1.2, 1.06); h.add(beard);
  const hair = mesh(new THREE.SphereGeometry(0.315, 16, 12, 0, Math.PI, 0, Math.PI), M.beard, 0, 0.02, 0.09); hair.scale.set(0.98, 0.98, 0.75); h.add(hair);
  h.add(mesh(new THREE.SphereGeometry(0.068, 12, 10), M.rosy, 0, 0, -0.32));
  [-1, 1].forEach((s) => {
    h.add(mesh(new THREE.SphereGeometry(0.036, 10, 8), M.dark, 0.105 * s, 0.075, -0.275));
    const glint = mesh(new THREE.SphereGeometry(0.011, 6, 5), spark, 0.095 * s, 0.09, -0.308); h.add(glint);
    const brow = mesh(new THREE.CapsuleGeometry(0.02, 0.07, 4, 8), M.beard, 0.11 * s, 0.145, -0.272); brow.rotation.z = Math.PI / 2 + 0.18 * s; h.add(brow);
    const mo = mesh(new THREE.CapsuleGeometry(0.042, 0.09, 5, 10), M.beard, 0.07 * s, -0.07, -0.305); mo.rotation.z = Math.PI / 2 - 0.35 * s; h.add(mo);
    const ch = mesh(new THREE.SphereGeometry(0.05, 10, 8), M.rosy, 0.17 * s, 0, -0.232); ch.scale.set(1, 0.75, 0.4); h.add(ch);
    const ear = mesh(new THREE.SphereGeometry(0.065, 10, 8), M.skin, 0.3 * s, 0.01, 0.02); ear.scale.x = 0.55; h.add(ear);
  });
  const hat = new THREE.Group(); hat.position.y = 0.17; hat.rotation.x = 0.07; h.add(hat);
  hat.add(mesh(lathe([[0.53, -0.07], [0.55, -0.055], [0.36, 0.045], [0.335, 0.08], [0.3, 0.3], [0.25, 0.345], [0.1, 0.33], [0, 0.325]], 30), Object.assign(M.navy, { side: THREE.DoubleSide })));
  hat.add(mesh(new THREE.CylinderGeometry(0.327, 0.342, 0.085, 30), M.band, 0, 0.11, 0));
  const st = mesh(new THREE.TorusGeometry(0.538, 0.013, 6, 36), M.band, 0, -0.062, 0); st.rotation.x = Math.PI / 2; hat.add(st);
  const fly = mesh(new THREE.ConeGeometry(0.035, 0.14, 6), matte(0xff5a4d), 0.24, 0.14, 0.24); fly.rotation.z = -0.7; hat.add(fly);
  hat.traverse((o) => { o.userData.noShadow = true; });      // a hat shadow would hide his face
  return h;
}
/* sleeve part: unit-length tube so world.js can stretch it between two joints */
export const limb = (r0, r1, m) => mesh(new THREE.CylinderGeometry(r1, r0, 1, 12), m);
export function makeHand(M, r) {
  const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(r, 12, 10), M.skin));
  return g;
}
export function makeBootFoot(M, w) {
  const s = new THREE.Shape(); s.moveTo(-0.12, 0.34); s.lineTo(0.12, 0.34); s.quadraticCurveTo(0.12, 0.17, 0.22, 0.15); s.quadraticCurveTo(0.36, 0.13, 0.36, 0); s.lineTo(-0.13, 0); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w - 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 6 }); geo.translate(0, 0, -(w - 0.06) / 2);
  const g = new THREE.Group(); g.add(mesh(geo, M.boot), mesh(new THREE.BoxGeometry(0.56, 0.06, w + 0.03), M.dark, 0.115, -0.02, 0)); return g;      // toe points to +x
}
