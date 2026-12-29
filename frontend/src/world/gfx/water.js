/* ---------- gfx/water.js ----------
   Water surface shader: clear in the middle so the fish stay easy to see,
   with sky reflection, sun glints, and foam where it meets rocks and shore.
   Big waves and splash ripples are still moved by world.js; this only colours them.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import * as THREE from 'three';
import { NOISE } from './sky.js';

export function createWaterMaterial({ rocks = [], radius = 0, inner = 0, opacity = 0.5, scale = 1 } = {}) {
  const r = [0, 1, 2].map((i) => (rocks[i] ? new THREE.Vector3(rocks[i][0], rocks[i][1], rocks[i][2] * 1.12) : new THREE.Vector3(9999, 9999, 0)));
  const u = {
    uTime: { value: 0 }, uShallow: { value: new THREE.Color(0x7fe0cf) }, uDeep: { value: new THREE.Color(0x1187a0) },
    uHor: { value: new THREE.Color(0xd9f0ee) }, uTop: { value: new THREE.Color(0x2f8fe0) }, uSun: { value: new THREE.Color(0xfff0c4) },
    uDir: { value: new THREE.Vector3(-0.45, 0.42, -0.8).normalize() }, uFoam: { value: 0.7 }, uRocks: { value: r },
    uR: { value: radius }, uIn: { value: inner }, uOp: { value: opacity }, uSc: { value: scale },
    uFogC: { value: new THREE.Color(0xffffff) }, uFogD: { value: 0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: opacity < 1, depthWrite: opacity >= 1, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `
      uniform float uTime,uFoam,uR,uIn,uOp,uSc,uFogD;uniform vec3 uShallow,uDeep,uHor,uTop,uSun,uDir,uFogC,uRocks[3];varying vec3 vW,vN;${NOISE}
      float hgt(vec2 p){return vnoise(p*1.3+vec2(uTime*.35,uTime*.2))*.6+vnoise(p*2.9-vec2(uTime*.42,-uTime*.3))*.3;}
      void main(){
        float rr=length(vW.xz);if(uR>0.&&rr>uR)discard;if(rr<uIn)discard;
        vec2 p=vW.xz*uSc;float e=.09;float h=hgt(p);
        vec3 n=normalize(vN+vec3(h-hgt(p+vec2(e,0.)),0.,h-hgt(p+vec2(0.,e)))*3.2*.5);
        vec3 v=normalize(cameraPosition-vW);
        float fr=pow(1.-clamp(dot(n,v),0.,1.),3.);
        float edge=uR>0.?smoothstep(uR*.5,uR,rr):0.;
        vec3 base=mix(uDeep,uShallow,clamp(edge*.75+h*.35,0.,1.));
        vec3 rf=reflect(-v,n);vec3 sky=mix(uHor,uTop,pow(clamp(rf.y,0.,1.),.6));
        vec3 c=mix(base,sky,clamp(.1+fr*.85,0.,.85));
        float sp=max(dot(rf,uDir),0.);float gl=pow(sp,260.)*.95+pow(sp,50.)*.04;
        float f=0.;float wob=vnoise(p*2.4+uTime*.3)*.34;
        for(int i=0;i<3;i++){float d=length((vW.xz-uRocks[i].xy)*vec2(.93,1.08))-uRocks[i].z-.12;
          f+=smoothstep(.3,.02,d-wob*.55)*.8;f+=smoothstep(.07,0.,abs(d-.62-.16*sin(uTime*1.1+float(i))-wob))*.35;}
        if(uR>0.){float d=uR-rr;f+=smoothstep(.34,.04,d-wob*.6)*.75;f+=smoothstep(.07,0.,abs(d-.7-.14*sin(uTime*.9)-wob))*.3;}
        if(uIn>0.){float d=rr-uIn;f+=smoothstep(.55,.05,d-wob*1.2)*.7;f+=smoothstep(.12,0.,abs(d-1.7-.35*sin(uTime*.8)-wob*2.))*.55;
          f+=smoothstep(.62,.74,vnoise(p*.7+vec2(uTime*.12,0.))*vnoise(p*2.7-uTime*.1)*1.9)*.35;}
        f=clamp(f*uFoam,0.,.85);
        c=mix(c,mix(uHor,vec3(1.),.55),f)+uSun*gl;
        float a=clamp(uOp+fr*.5+edge*.12+f+gl*.6,0.,.97);if(uOp>=1.)a=1.;
        float fd=uFogD*length(cameraPosition-vW);c=mix(c,uFogC,1.-exp(-fd*fd));
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`
  });
  mat.userData.set = (pal) => {
    u.uShallow.value.setHex(pal.shallow); u.uDeep.value.setHex(pal.deep); u.uHor.value.setHex(pal.horizon); u.uTop.value.setHex(pal.top);
    u.uSun.value.setHex(pal.sunCol); u.uDir.value.fromArray(pal.glow).normalize(); u.uFoam.value = pal.foam; u.uFogC.value.setHex(pal.fog);
  };
  mat.userData.u = u;
  return mat;
}

/* tileable light pattern for the pond floor (cell noise, so it looks like real caustics) */
export function causticTexture(size, cells, rnd) {
  const pts = Array.from({ length: cells * cells }, () => [rnd(), rnd()]);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), im = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size * cells, v = j / size * cells, cu = Math.floor(u), cv = Math.floor(v); let a = 9, b = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const q = pts[((cv + dj + cells) % cells) * cells + (cu + di + cells) % cells], d = Math.hypot(cu + di + q[0] - u, cv + dj + q[1] - v);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    const k = Math.round(255 * Math.pow(Math.max(0, 1 - (b - a) * 1.7), 3)), o = (j * size + i) * 4;
    im.data[o] = im.data[o + 1] = im.data[o + 2] = k; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* floor material: two caustic layers sliding over each other, on top of soft sand tones */
export function createBedMaterial(tex) {
  const uT = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.4, emissiveMap: tex });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uT = uT;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;' + NOISE)
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=.82+.36*fbm(vEmissiveMapUv*4.);')
      .replace('#include <emissivemap_fragment>', `vec2 cu=vEmissiveMapUv;cu+=.05*vec2(sin(cu.y*9.+uT*.7),cos(cu.x*9.+uT*.6));
        float ca=min(texture2D(emissiveMap,cu+uT*vec2(.022,.013)).r,texture2D(emissiveMap,cu*.83-uT*vec2(.017,.02)).r+.05);
        totalEmissiveRadiance*=ca*2.2*diffuseColor.rgb+ca*.25;`);
  };
  mat.userData.time = uT;
  return mat;
}
