/* ---------- gfx/sky.js ----------
   Sky dome drawn by a small shader: colour gradient, sun or moon, moving
   clouds, stars and northern lights. One dome is re-coloured for every map.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
import * as THREE from 'three';

export const NOISE = `
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+17.1;a*=.5;}return s;}`;

export function createSky(radius) {
  const u = {
    uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Color() },
    uDir: { value: new THREE.Vector3(0, 1, 0) }, uClouds: { value: 0.5 }, uStars: { value: 0 }, uAur: { value: 0 }, uMoon: { value: 0 }, uTime: { value: 0 }
  };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      uniform vec3 uTop,uHor,uSun,uDir;uniform float uClouds,uStars,uAur,uMoon,uTime;varying vec3 vD;${NOISE}
      void main(){
        vec3 d=normalize(vD);float y=max(d.y,0.);
        vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.62,y),.62));
        float s=max(dot(d,normalize(uDir)),0.);
        if(uStars>0.){vec2 g=d.xy/(abs(d.z)+.35)*46.;vec2 id=floor(g);float r=h21(id);
          float st=step(.93,r)*smoothstep(.34,0.,length(fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.5));
          c+=st*uStars*(.55+.45*sin(uTime*2.+r*90.))*smoothstep(.05,.3,y)*1.4;}
        if(uAur>0.){float x=d.x*2.6;float w=fbm(vec2(x*1.2+uTime*.05,uTime*.04));
          float b=.27+.2*w;float a=smoothstep(b,b+.03,y)*exp(-(y-b)*7.);
          a*=.45+.55*vnoise(vec2(x*16.+w*6.,uTime*.25));a*=smoothstep(1.,.2,abs(d.x));
          c+=uAur*a*mix(vec3(.15,.95,.62),vec3(.55,.3,.95),smoothstep(0.,.3,y-b))*.95;}
        if(uMoon>0.){float disc=smoothstep(.99905,.99925,s);float cr=fbm(d.xy*60.);
          c+=uSun*(pow(s,60.)*.22+pow(s,900.)*.5);c=mix(c,uSun*(1.15-.4*cr),disc);}
        else{c+=uSun*(pow(s,9.)*.16+pow(s,90.)*.35+smoothstep(.9982,.9989,s)*2.2);}
        if(uClouds>0.){vec2 p=d.xz/(y+.22)*1.15+vec2(uTime*.008,0.);float n=fbm(p*1.35+fbm(p*2.2)*.55);
          float k=smoothstep(.74-uClouds*.36,.92-uClouds*.22,n)*smoothstep(.03,.2,y);
          float sh=fbm(p*1.35+vec2(.16,-.2)+fbm(p*2.2)*.55);
          vec3 lit=mix(vec3(1.02),uHor,.25)*(uMoon>0.?.42:1.),dark=mix(uTop,uHor,.62)*.92;
          c=mix(c,mix(lit,dark,smoothstep(.35,.85,sh)*.75),k*.88);}
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.userData.noShadow = true;
  return {
    mesh,
    set(p) {
      u.uTop.value.setHex(p.top); u.uHor.value.setHex(p.horizon); u.uSun.value.setHex(p.sunCol); u.uDir.value.fromArray(p.glow).normalize();
      u.uClouds.value = p.clouds; u.uStars.value = p.stars; u.uAur.value = p.aurora; u.uMoon.value = p.moon || 0;
    },
    update(t, camera) { u.uTime.value = t; mesh.position.copy(camera.position); }
  };
}
