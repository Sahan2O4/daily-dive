/* ---------- gfx/pipeline.js ----------
   Draws a finished frame: scene -> soft glow -> colour grade -> screen.
   It also watches the frame rate and steps the quality down on slower
   computers, so the nicer graphics never make the game hard to play.
   Force a level for testing with localStorage 'dd_quality' = high | medium | low.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const GRADE = {
  uniforms: { tDiffuse: { value: null }, uSat: { value: 1.12 }, uVig: { value: 0.26 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `
    uniform sampler2D tDiffuse;uniform float uSat,uVig;varying vec2 vUv;
    void main(){
      vec3 c=max(texture2D(tDiffuse,vUv).rgb,0.);
      vec3 over=max(c-.62,0.);c=min(c,vec3(.62))+over/(1.+over*1.9);   // roll bright areas off softly instead of clipping
      float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);
      vec2 q=vUv-.5;c*=1.-uVig*smoothstep(.25,.95,dot(q,q)*2.2);
      gl_FragColor=vec4(max(c,0.),1.);
      #include <colorspace_fragment>
    }`
};
const LEVELS = ['high', 'medium', 'low'];

export function createPipeline(renderer) {
  let forced = null;
  try { forced = localStorage.getItem('dd_quality'); } catch { /* private mode */ }
  if (!LEVELS.includes(forced)) forced = null;
  let level = forced || 'high';
  const dpr = window.devicePixelRatio || 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const scenePass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.55, 0.95);
  composer.addPass(scenePass); composer.addPass(bloom); composer.addPass(new ShaderPass(GRADE));

  let w = 4, h = 4;
  function apply() {
    const pr = Math.min(dpr, { high: 1.75, medium: 1.25, low: 1 }[level]);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    bloom.enabled = level === 'high';
    renderer.shadowMap.autoUpdate = level !== 'low';
  }
  /* average the frame time over about two seconds; too slow twice in a row = one level down */
  let n = 0, sum = 0, slow = 0, warm = 60;
  function watch(ms) {
    if (forced || ms > 400 || level === 'low') return;     // >400 ms is a hidden tab, not a slow computer
    if (warm > 0) { warm--; return; }
    n++; sum += ms;
    if (sum < 2000) return;
    slow = sum / n > 30 ? slow + 1 : 0; n = 0; sum = 0;
    if (slow >= 2) { slow = 0; warm = 60; level = LEVELS[LEVELS.indexOf(level) + 1]; apply(); }
  }
  return {
    setSize(nw, nh) { w = nw; h = nh; apply(); },
    render(scene, camera, ms) {
      watch(ms);
      scenePass.scene = scene; scenePass.camera = camera;
      composer.render();
    },
    level: () => level
  };
}

/* let every solid mesh in a scene cast and receive shadows */
export function enableShadows(root) {
  root.traverse((o) => {
    if (!o.isMesh || o.userData.noShadow || o.userData.outline) return;
    const m = o.material;
    if (Array.isArray(m) || m.isMeshBasicMaterial || m.isShaderMaterial || m.transparent) return;
    o.castShadow = true; o.receiveShadow = true;
  });
}
