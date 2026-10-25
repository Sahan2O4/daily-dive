import * as THREE from 'three';
import { bus } from '../core/eventBus.js';
import { $ } from '../ui/dom.js';
export const V = THREE.Vector3;
import { mulberry32, hash } from '../utils/rng.js';
import { clientState } from '../state/clientState.js';
import { getPuzzle } from '../api/puzzleCache.js';
import { BADGES, RODS, ENVS } from './gameData.js';
import { DAY, SPEED_MUL } from '../utils/day.js';

/* ---------- scene/ : renderer, camera, lights, pond ---------- */
export const canvas=$('c');
export const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
export const scene=new THREE.Scene();
scene.background=new THREE.Color(0x0a3340);
scene.fog=new THREE.FogExp2(0x0a3340,0.022);
export const camera=new THREE.PerspectiveCamera(50,1,0.1,200);
let FOG_BASE=0.022,FOG_K=1,curScreen=null;
export let MENU=null;
export function setCurScreen(s){curScreen=s;}
export function getCurScreen(){return curScreen;}
function resize(){
  const w=window.innerWidth,h=window.innerHeight,a=w/h;
  renderer.setSize(w,h,false);if(MENU)MENU.resize(a);camera.aspect=a;
  if(a<0.8){const k=Math.min(3.2,1.25/a);camera.position.set(0,13*k,10*k);camera.lookAt(0,-0.8,2.2);}
  else{const k=Math.max(1,Math.min(2.3,1.15/a));camera.position.set(0,10.5*k,15.5*k);camera.lookAt(0,-0.8,3.4);}
  FOG_K=Math.min(1,24/camera.position.length());if(scene.fog)scene.fog.density=FOG_BASE*FOG_K;camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();

const hemi=new THREE.HemisphereLight(0xcfeeff,0x0a3340,0.95);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,0.85);sun.position.set(5,12,6);scene.add(sun);

const causTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=mulberry32(11);
  x.fillStyle='#000';x.fillRect(0,0,256,256);x.strokeStyle='rgba(255,255,255,.55)';x.lineCap='round';x.lineJoin='round';
  for(let i=0;i<70;i++){const cx=r()*256,cy=r()*256,rad=10+r()*26,lw=1.5+r()*2.5;
    for(const ox of [-256,0,256])for(const oy of [-256,0,256]){x.lineWidth=lw;x.beginPath();
      for(let k=0;k<=12;k++){const a=k/12*Math.PI*2,rr=rad*(0.8+0.3*Math.sin(a*3+i));const px=cx+ox+Math.cos(a)*rr,py=cy+oy+Math.sin(a)*rr;k?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(7,7);return t;})();
const seabed=new THREE.Mesh(new THREE.PlaneGeometry(70,70).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x185a63,roughness:1,emissive:0x7fe3f0,emissiveIntensity:0.3,emissiveMap:causTex}));
seabed.position.y=-2.6;scene.add(seabed);

const waterGeo=new THREE.PlaneGeometry(34,34,56,56).rotateX(-Math.PI/2);
const water=new THREE.Mesh(waterGeo,new THREE.MeshPhongMaterial({color:0x3aa6c4,transparent:true,opacity:0.5,shininess:80,specular:0xaaddee,depthWrite:false}));
water.renderOrder=1;scene.add(water);
const ripples=[];
function waveH(x,z,t){return 0.05*Math.sin(x*0.8+t*1.2)*Math.cos(z*0.7+t*0.9)+0.025*Math.sin((x+z)*1.6+t*2);}
function updateWater(t,dt){
  for(let i=ripples.length-1;i>=0;i--){ripples[i].age+=dt;if(ripples[i].age>2.6)ripples.splice(i,1);}
  while(ripples.length>12)ripples.shift();
  const p=waterGeo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);let h=waveH(x,z,t);
    for(let k=0;k<ripples.length;k++){
      const rp=ripples[k],dx=x-rp.x,dz=z-rp.z,r=Math.sqrt(dx*dx+dz*dz);
      if(r<rp.age*3.2)h+=Math.sin(r*5-rp.age*16)*(rp.amp||0.16)*Math.exp(-rp.age*1.3)*Math.exp(-r*0.6);
    }
    p.setY(i,h);
  }
  p.needsUpdate=true;waterGeo.computeVertexNormals();
}

const rockMat=new THREE.MeshStandardMaterial({color:0x66777a,flatShading:true,roughness:0.95});
export const ROCKS=[[-2.2,-1.0,1.3],[2.6,1.2,1.1],[0.4,-3.4,1.2]];
ROCKS.forEach(([x,z,s])=>{
  const r=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),rockMat);
  r.scale.set(1.3*s,0.9*s,1.1*s);r.position.set(x,0.1,z);r.rotation.y=x*2;scene.add(r);
});
{ const rnd=mulberry32(7);
  for(let i=0;i<12;i++){const a=rnd()*Math.PI*2,d=10.5+rnd()*3,x=Math.cos(a)*d,z=Math.sin(a)*d-1;if(z>4)continue;
    const r=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),rockMat);const s=0.7+rnd()*0.8;r.scale.set(s,s*0.7,s);r.position.set(x,0.05,z);r.rotation.y=rnd()*6;scene.add(r);}
}
const weeds=[];
[[3.4,-2.2],[-3.8,1.8],[1.0,3.0]].forEach(([cx,cz])=>{
  const wm=new THREE.MeshStandardMaterial({color:0x3fae6b,transparent:true,opacity:0.85,roughness:0.8});
  for(let i=0;i<6;i++){
    const b=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.08,2.3,5),wm);
    b.position.set(cx+(Math.random()-.5)*0.9,-1.4,cz+(Math.random()-.5)*0.9);b.userData.ph=Math.random()*6;scene.add(b);weeds.push(b);
  }
});

/* ---------- scene/decor : one group per environment; applyEnv() shows the right ones ---------- */
const DG={};['shore','pines','pads','reeds','village','reef','fjord','swamp','night'].forEach(k=>{DG[k]=new THREE.Group();scene.add(DG[k]);});
const ENV_DECOR={pond:['shore','pines','pads','reeds','village'],reef:['reef'],fjord:['fjord'],swamp:['shore','reeds','swamp'],night:['shore','pines','pads','reeds','night']};
let CUR_ENV=ENVS[0];
const sm=c=>new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:0.9});
function glowCanvas(inner,outer){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,inner);g.addColorStop(.35,outer);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
const addSprite=(tex,parent,scale,additive)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,fog:false}));s.scale.setScalar(scale);parent.add(s);return s;};
/* shared pond shore */
const sandMat=new THREE.MeshStandardMaterial({color:0xd9c48a,roughness:1,flatShading:true});
const grassMat=new THREE.MeshStandardMaterial({color:0x5aa14f,roughness:1,flatShading:true});
{ const shore=new THREE.Mesh(new THREE.RingGeometry(8.6,11.5,64,2).rotateX(-Math.PI/2),sandMat);shore.position.y=0.2;DG.shore.add(shore);
  const bank=new THREE.Mesh(new THREE.CylinderGeometry(8.6,7.4,2.8,64,1,true),new THREE.MeshStandardMaterial({color:0x7a6a46,roughness:1,side:THREE.BackSide}));bank.position.y=-1.2;DG.shore.add(bank);
  const lawn=new THREE.Mesh(new THREE.RingGeometry(11.5,60,64,1).rotateX(-Math.PI/2),grassMat);lawn.position.y=0.22;DG.shore.add(lawn); }
/* pines (plain and snow-capped) */
const treeMat=new THREE.MeshStandardMaterial({color:0x2f8f4a,flatShading:true,roughness:0.9}),trunkMat=sm(0x6b4423);
const frostMat=sm(0x2d5a4a),snowMat=sm(0xf7fbff);
const TIERS=[[1.6,1.6,1.4],[1.25,1.4,2.4],[0.85,1.1,3.3]],TRUNK_G=new THREE.CylinderGeometry(0.15,0.22,1,6);
function pine(parent,x,z,s,snow,y0){const g=new THREE.Group(),t=new THREE.Mesh(TRUNK_G,trunkMat);t.position.y=0.5;g.add(t);
  TIERS.forEach(([rr,h,y])=>{const c=new THREE.Mesh(new THREE.ConeGeometry(rr,h,7),snow?frostMat:treeMat);c.position.y=y;g.add(c);
    if(snow){const cap=new THREE.Mesh(new THREE.ConeGeometry(rr*0.66,h*0.55,7),snowMat);cap.position.y=y+h*0.24;g.add(cap);}});
  g.scale.setScalar(s);g.position.set(x,y0,z);g.rotation.y=x*3;parent.add(g);}
const BUILDINGS=[[-8.5,-12.8],[8.2,-12.2]];
function forestSpots(seed,fn){const r=mulberry32(seed);for(let i=0;i<50;i++){const a=r()*Math.PI*2,d=13.5+r()*16,x=Math.cos(a)*d,z=Math.sin(a)*d-2;
  if(z>4||BUILDINGS.some(b=>Math.hypot(x-b[0],z-b[1])<4.5))continue;fn(x,z,0.9+r()*1.0);}}
forestSpots(31,(x,z,s)=>pine(DG.pines,x,z,s,false,0.2));
/* lily pads + reeds */
const padMat=new THREE.MeshStandardMaterial({color:0x4f9a3a,roughness:0.7,flatShading:true,side:THREE.DoubleSide});
const flowerMat=sm(0xff9ec7);
const pads=[];
{ const r=mulberry32(41);let n=0;
  for(let i=0;i<60&&n<11;i++){const a=r()*6.283,d=4.2+r()*3.6,x=Math.cos(a)*d,z=Math.sin(a)*d;
    if(ROCKS.some(q=>Math.hypot(x-q[0],z-q[1])<2.1)||z>5)continue;
    const m=new THREE.Mesh(new THREE.CircleGeometry(0.42+r()*0.25,14,0.3,5.7).rotateX(-Math.PI/2),padMat);m.position.set(x,0.03,z);m.rotation.y=r()*6;
    if(r()<0.45){const fl=new THREE.Mesh(new THREE.ConeGeometry(0.14,0.18,6),flowerMat);fl.position.y=0.1;fl.rotation.x=Math.PI;m.add(fl);}
    DG.pads.add(m);pads.push({m,x,z,ph:r()*6});n++;} }
const reedMat=sm(0x6f9a3a),tailMat=sm(0x5a3a1a),reeds=[];
{ const r=mulberry32(51);
  for(let c=0;c<8;c++){const a=Math.PI*(1.02+r()*0.96),d=8.2+r()*0.4,g=new THREE.Group();g.position.set(Math.cos(a)*d,0,Math.sin(a)*d);
    for(let k=0;k<5;k++){const h=1.2+r()*0.9,x=(r()-.5)*0.6,z=(r()-.5)*0.6;
      const st=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.035,h,5),reedMat);st.position.set(x,h/2-0.2,z);g.add(st);
      const tl=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.32,6),tailMat);tl.position.set(x,h-0.25,z);g.add(tl);}
    g.userData.ph=r()*6;DG.reeds.add(g);reeds.push(g);} }

/* ===== Village Pond: windmill, cottage, ducks ===== */
const blades=new THREE.Group(),smoke=[],ducks=[];
{ const wm=new THREE.Group();wm.position.set(BUILDINGS[0][0],0.2,BUILDINGS[0][1]);wm.rotation.y=0.35;DG.village.add(wm);
  const tw=new THREE.Mesh(new THREE.CylinderGeometry(0.9,1.4,4.2,8),sm(0xf0e2c0));tw.position.y=2.1;wm.add(tw);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(1.2,1.4,8),sm(0xb33a2a));cap.position.y=4.9;wm.add(cap);
  const door=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.9,0.1),sm(0x5a3a1a));door.position.set(0,0.45,1.32);wm.add(door);
  blades.position.set(0,4.1,1.05);wm.add(blades);
  const hub=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,6),sm(0x5a3a1a));blades.add(hub);
  for(let k=0;k<4;k++){const arm=new THREE.Group();arm.rotation.z=k*Math.PI/2;blades.add(arm);
    const b=new THREE.Mesh(new THREE.BoxGeometry(0.42,2.5,0.05),sm(0xe8dcc0));b.position.y=1.4;arm.add(b);
    const sp=new THREE.Mesh(new THREE.BoxGeometry(0.06,2.7,0.08),sm(0x6b4423));sp.position.set(-0.22,1.4,0.02);arm.add(sp);}
  const ck=new THREE.Group();ck.position.set(BUILDINGS[1][0],0.2,BUILDINGS[1][1]);ck.rotation.y=-0.4;DG.village.add(ck);
  const walls=new THREE.Mesh(new THREE.BoxGeometry(3.2,1.8,2.4),sm(0xf3e3c3));walls.position.y=0.9;ck.add(walls);
  const rs=new THREE.Shape();rs.moveTo(-1.85,0);rs.lineTo(1.85,0);rs.lineTo(0,1.3);rs.closePath();
  const roof=new THREE.Mesh(new THREE.ExtrudeGeometry(rs,{depth:2.8,bevelEnabled:false}),sm(0xb33a2a));roof.position.set(0,1.8,-1.4);ck.add(roof);
  const ch=new THREE.Mesh(new THREE.BoxGeometry(0.4,1.1,0.4),sm(0x8a5a3a));ch.position.set(0.9,2.6,-0.4);ck.add(ch);
  const dr=new THREE.Mesh(new THREE.BoxGeometry(0.55,1.0,0.06),sm(0x6b4423));dr.position.set(-0.6,0.5,1.22);ck.add(dr);
  [0.6,1.2].forEach(x=>{const w=new THREE.Mesh(new THREE.BoxGeometry(0.45,0.45,0.06),new THREE.MeshStandardMaterial({color:0xffe8a0,emissive:0xffc860,emissiveIntensity:0.4}));w.position.set(x,1.05,1.22);ck.add(w);});
  const smM=new THREE.MeshLambertMaterial({color:0xdddddd,transparent:true,opacity:0.6});
  for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.25,8,6),smM.clone());ck.add(p);smoke.push({m:p,o:i/5});}
  const mk=(col,head)=>{const d=new THREE.Group();
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),sm(col));body.scale.set(1.3,0.75,0.85);d.add(body);
    const h=new THREE.Mesh(new THREE.SphereGeometry(0.15,10,8),sm(head));h.position.set(0.32,0.28,0);d.add(h);
    const bk=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.05,0.09),sm(0xffa31a));bk.position.set(0.5,0.25,0);d.add(bk);
    const tl=new THREE.Mesh(new THREE.ConeGeometry(0.1,0.22,5),sm(col));tl.position.set(-0.4,0.12,0);tl.rotation.z=Math.PI/2+0.6;d.add(tl);
    [0.1,-0.1].forEach(z=>{const e=new THREE.Mesh(new THREE.SphereGeometry(0.025,6,5),new THREE.MeshBasicMaterial({color:0x111111}));e.position.set(0.42,0.32,z);d.add(e);});
    return d;};
  [[0xffffff,0xffffff,5.6,0.12,0],[0x8a6a4a,0x2e7d4a,6.0,-0.09,2.2],[0x8a6a4a,0x2e7d4a,5.3,0.1,4.1]].forEach(([c,h,r,sp,ph])=>{const d=mk(c,h);d.scale.setScalar(0.85);DG.village.add(d);ducks.push({m:d,r,sp,ph});});
}
/* ===== Coral Reef (open sea atoll) ===== */
const foams=[],sparkles=[],fans=[];
{ const ocean=new THREE.Mesh(new THREE.RingGeometry(8.4,260,80,1).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:0x1679b5,shininess:90,specular:0xbfe9ff}));ocean.position.y=-0.03;DG.reef.add(ocean);
  const bar=new THREE.Mesh(new THREE.RingGeometry(8.4,10.3,72,1).rotateX(-Math.PI/2),sm(0xf3e3b5));bar.position.y=0.06;DG.reef.add(bar);
  const r=mulberry32(81),wet=sm(0x6d6a5a),pale=sm(0xb8ad8c);
  for(let i=0;i<54;i++){const a=i/54*Math.PI*2+r()*0.08,d=9+r()*1.2,s=0.5+r()*0.9;if(Math.sin(a)*d>5.2)continue;
    const rk=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),r()<0.6?wet:pale);rk.scale.set(s*1.2,s*0.55,s);rk.position.set(Math.cos(a)*d,0.05,Math.sin(a)*d);rk.rotation.y=r()*6;DG.reef.add(rk);}
  [[10.6,11.8,0.55],[8.3,8.9,0.4]].forEach(([a,b,o],i)=>{const f=new THREE.Mesh(new THREE.RingGeometry(a,b,80,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:o,depthWrite:false}));f.position.y=0.08+i*0.01;DG.reef.add(f);foams.push(f);});
  const cols=[0xff6f91,0xffa94d,0xc77dff,0xff5d5d,0x4cc9f0];let n=0;
  for(let i=0;i<80&&n<16;i++){const a=r()*6.283,d=0.8+r()*6.8,x=Math.cos(a)*d,z=Math.sin(a)*d;if(ROCKS.some(q=>Math.hypot(x-q[0],z-q[1])<1.9))continue;
    const g=new THREE.Group();g.position.set(x,-2.6,z);const k=n%3,m=sm(cols[n%5]);
    if(k===0){for(let b=0;b<7;b++){const h=0.5+r()*0.8,c=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.09,h,5),m);c.position.set((r()-.5)*0.5,h/2,(r()-.5)*0.5);c.rotation.set((r()-.5)*0.9,0,(r()-.5)*0.9);g.add(c);}}
    else if(k===1){const bc=new THREE.Mesh(new THREE.IcosahedronGeometry(0.55,1),sm(n%2?0xe9a86a:0xd98a8a));bc.scale.y=0.6;bc.position.y=0.2;g.add(bc);}
    else{const fan=new THREE.Mesh(new THREE.CircleGeometry(0.7,10,0,Math.PI),new THREE.MeshStandardMaterial({color:cols[n%5],side:THREE.DoubleSide,flatShading:true}));fan.rotation.y=r()*3;g.add(fan);fans.push(fan);}
    DG.reef.add(g);n++;}
  const tex=glowCanvas('rgba(255,255,255,1)','rgba(220,245,255,.5)');
  for(let i=0;i<34;i++){const a=r()*6.283,d=r()<0.5?r()*7.5:11+r()*14,s=addSprite(tex,DG.reef,0.4,true);s.userData={x:Math.cos(a)*d,z:Math.sin(a)*d-2,ph:r()*6};s.position.set(s.userData.x,0.1,s.userData.z);sparkles.push(s);}
}
/* ===== Frozen Fjord: hole in thick ice ===== */
const slabs=[],mists=[];let snow=null;
{ const iceMat=new THREE.MeshStandardMaterial({color:0xe8f4fb,roughness:0.35,metalness:0.05,flatShading:true});
  const sheet=new THREE.Mesh(new THREE.RingGeometry(8.4,60,72,1).rotateX(-Math.PI/2),iceMat);sheet.position.y=0.32;DG.fjord.add(sheet);
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(8.4,8.4,0.9,72,1,true),new THREE.MeshStandardMaterial({color:0x9fd2ea,roughness:0.3,side:THREE.BackSide}));wall.position.y=-0.12;DG.fjord.add(wall);
  const r=mulberry32(91),crackM=new THREE.MeshBasicMaterial({color:0x8fbcd6});
  for(let i=0;i<22;i++){const a=r()*6.283,d=9+r()*6,len=1+r()*3,c=new THREE.Mesh(new THREE.BoxGeometry(len,0.02,0.05),crackM);c.position.set(Math.cos(a)*d,0.335,Math.sin(a)*d);c.rotation.y=-a+(r()-.5)*1.2;DG.fjord.add(c);}
  for(let i=0;i<10;i++){const a=r()*6.283,d=6.4+r()*1.5,x=Math.cos(a)*d,z=Math.sin(a)*d;if(z>5.5)continue;
    const s=new THREE.Mesh(new THREE.BoxGeometry(0.9+r()*0.9,0.2,0.6+r()*0.7),iceMat);s.position.set(x,0.05,z);s.rotation.y=r()*6;DG.fjord.add(s);slabs.push({m:s,x,z,ph:r()*6});}
  const tent=new THREE.Group();tent.position.set(5.5,0.32,-12);tent.rotation.y=-0.5;DG.fjord.add(tent);
  const tc=new THREE.Mesh(new THREE.ConeGeometry(1.4,2.2,4),sm(0xe2532d));tc.position.y=1.1;tc.rotation.y=Math.PI/4;tent.add(tc);
  const td=new THREE.Mesh(new THREE.PlaneGeometry(0.7,1.1),new THREE.MeshBasicMaterial({color:0x2a1408,side:THREE.DoubleSide}));td.position.set(0,0.55,1.01);tent.add(td);
  const hole=new THREE.Mesh(new THREE.CircleGeometry(0.45,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x1d4e6a}));hole.position.set(1.6,0.01,1);tent.add(hole);
  const stool=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,0.4,8),sm(0x6b4423));stool.position.set(1.0,0.2,1.6);tent.add(stool);
  forestSpots(32,(x,z,s)=>pine(DG.fjord,x,z,s,true,0.32));
  const N=900,pos=new Float32Array(N*3);for(let i=0;i<N;i++){pos[i*3]=(r()-.5)*36;pos[i*3+1]=r()*14;pos[i*3+2]=-22+r()*34;}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  snow=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:0.11,transparent:true,opacity:0.9,depthWrite:false}));snow.frustumCulled=false;DG.fjord.add(snow);
  for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(9,3.5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.1,depthWrite:false}));m.position.set(-8+r()*16,0.18+i*0.04,-6+r()*10);m.userData.sp=0.15+r()*0.2;DG.fjord.add(m);mists.push(m);}
}
/* ===== Mangrove Swamp ===== */
const moss=[];let croc=null;
{ const bark=sm(0x6a4f30),leaf=sm(0x3f6a2a),leaf2=sm(0x55803a),mossM=sm(0x8a9a6a),r=mulberry32(101);
  function root(parent,ang,x0,y0,rad){const pv=new THREE.Group();pv.rotation.y=ang;pv.position.set(x0,0,0);parent.add(pv);
    const a=new THREE.Mesh(new THREE.TorusGeometry(rad,0.07,5,10,Math.PI),bark);a.position.set(rad,y0,0);pv.add(a);}
  function mangrove(x,z,s){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);g.rotation.y=r()*6;DG.swamp.add(g);
    const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.3,2.4,6),bark);tr.position.y=2.0;g.add(tr);
    for(let k=0;k<6;k++)root(g,k/6*Math.PI*2+r()*0.4,0,0.75,0.55+r()*0.25);
    [[0,3.6,0,1.3],[0.9,3.3,0.4,1],[-0.8,3.4,-0.3,1.05]].forEach(([cx,cy,cz,cr],i)=>{const c=new THREE.Mesh(new THREE.IcosahedronGeometry(cr,1),i%2?leaf2:leaf);c.scale.y=0.55;c.position.set(cx,cy,cz);g.add(c);});
    for(let k=0;k<6;k++){const h=0.7+r()*0.9,m=new THREE.Mesh(new THREE.ConeGeometry(0.06,h,4),mossM);m.rotation.x=Math.PI;m.position.set((r()-.5)*2,3.1-h/2,(r()-.5)*1.6);m.userData.ph=r()*6;g.add(m);moss.push(m);}}
  for(let i=0;i<40;i++){const a=Math.PI*(0.92+r()*1.16),d=8.3+r()*2.4,x=Math.cos(a)*d,z=Math.sin(a)*d;if(z>3.5)continue;mangrove(x,z,0.8+r()*0.5);}
  forestSpots(33,(x,z,s)=>{if(r()<0.5)mangrove(x,z,s*1.2);});
  for(let i=0;i<6;i++){const a=r()*6.283,d=6.9+r()*0.8,x=Math.cos(a)*d,z=Math.sin(a)*d;if(z>5)continue;const g=new THREE.Group();g.position.set(x,-0.25,z);DG.swamp.add(g);root(g,r()*6,-0.6,0,0.6);}
  const boat=new THREE.Group();boat.position.set(-5.4,-0.12,-3.9);boat.rotation.set(0.12,0.9,0.32);DG.swamp.add(boat);
  const hull=new THREE.Mesh(new THREE.CylinderGeometry(0.62,0.62,2.6,12,1,true,0,Math.PI),new THREE.MeshStandardMaterial({color:0x7a5230,flatShading:true,side:THREE.DoubleSide}));hull.rotation.z=-Math.PI/2;boat.add(hull);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(0.15,0.06,1.15),sm(0x8a6038));seat.position.y=-0.15;boat.add(seat);
  croc=new THREE.Group();DG.swamp.add(croc);
  const skin=sm(0x4a5a2a);
  const log=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.32,2.2,7),skin);log.rotation.z=Math.PI/2;croc.add(log);
  const snout=new THREE.Mesh(new THREE.BoxGeometry(0.75,0.16,0.34),skin);snout.position.set(1.4,0.02,0);croc.add(snout);
  [0.13,-0.13].forEach(z=>{const e=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,6),sm(0xd8c040));e.position.set(0.95,0.22,z);croc.add(e);
    const p=new THREE.Mesh(new THREE.SphereGeometry(0.045,6,5),new THREE.MeshBasicMaterial({color:0x111111}));p.position.set(1.03,0.24,z);croc.add(p);});
  for(let k=0;k<6;k++){const sp=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.16,4),skin);sp.position.set(0.6-k*0.3,0.3,0);croc.add(sp);}
  const tail=new THREE.Mesh(new THREE.ConeGeometry(0.22,1.2,6),skin);tail.rotation.z=Math.PI/2;tail.position.set(-1.65,0,0);croc.add(tail);
}
/* fireflies (swamp) */
const flies=[];
{ const tex=glowCanvas('rgba(255,250,190,1)','rgba(220,255,120,.6)'),r=mulberry32(61);
  for(let i=0;i<22;i++){const s=addSprite(tex,scene,0.35,true);const a=r()*6.283,d=r()*9;s.userData={x:Math.cos(a)*d,z:Math.sin(a)*d-1,y:0.6+r()*2,ph:r()*6};s.visible=false;flies.push(s);} }
/* ===== Moonlit Lake: lantern festival ===== */
const lanterns=[],skyLan=[],lanLights=[];
{ const r=mulberry32(111),warm=glowCanvas('rgba(255,220,150,1)','rgba(255,150,60,.55)'),paper=new THREE.MeshBasicMaterial({color:0xffb36b}),capM=new THREE.MeshBasicMaterial({color:0x5a2a10});
  for(let i=0;i<10;i++){const g=new THREE.Group();DG.night.add(g);
    const body=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.25,0.42,8),paper);body.position.y=0.25;g.add(body);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.2,0.08,8),capM);cap.position.y=0.5;g.add(cap);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.27,0.05,8),capM);base.position.y=0.03;g.add(base);
    const gl=addSprite(warm,g,1.9,true);gl.position.y=0.15;
    const a=r()*6.283,d=1.5+r()*5;g.userData={cx:Math.cos(a)*d,cz:Math.sin(a)*d,rx:0.8+r()*1.4,rz:0.6+r()*1.2,sp:(0.05+r()*0.06)*(r()<0.5?-1:1),ph:r()*6};lanterns.push(g);}
  for(let i=0;i<3;i++){const l=new THREE.PointLight(0xffa040,0,6,2);DG.night.add(l);lanLights.push(l);}
  for(let i=0;i<16;i++){const s=addSprite(warm,DG.night,0.6,true);s.userData={x:-18+r()*36,z:-14-r()*14,y:r()*14,v:0.25+r()*0.3,ph:r()*6};skyLan.push(s);}
}
const rimL=new THREE.DirectionalLight(0x9fc8ff,0);rimL.position.set(0,6,-12);scene.add(rimL);
let hookGlow=null;
function updateDecor(dt){
  const t=G.t;
  causTex.offset.set(t*0.018,Math.sin(t*0.25)*0.06);
  if(DG.pads.visible)pads.forEach(p=>{p.m.position.y=waveH(p.x,p.z,t)+0.03;p.m.rotation.x=Math.sin(t*1.1+p.ph)*0.04;});
  if(DG.reeds.visible)reeds.forEach(g=>{g.rotation.z=Math.sin(t*0.9+g.userData.ph)*0.05;g.rotation.x=Math.cos(t*0.7+g.userData.ph)*0.04;});
  if(flies[0].visible)flies.forEach(s=>{const u=s.userData;s.position.set(u.x+Math.sin(t*0.5+u.ph)*0.8,u.y+Math.sin(t*1.3+u.ph)*0.3,u.z+Math.cos(t*0.4+u.ph)*0.8);s.material.opacity=0.3+0.7*Math.max(0,Math.sin(t*2+u.ph*3));});
  if(DG.village.visible){
    blades.rotation.z-=dt*0.9;
    smoke.forEach(s=>{const k=(t*0.18+s.o)%1;s.m.position.set(0.9+k*0.6,3.2+k*2.2,-0.4);s.m.scale.setScalar(0.6+k*1.6);s.m.material.opacity=0.55*(1-k);});
    ducks.forEach(d=>{const a=t*d.sp+d.ph,x=Math.cos(a)*d.r,z=Math.sin(a)*d.r*0.9;d.m.position.set(x,waveH(x,z,t)+0.05,z);
      d.m.rotation.y=Math.atan2(Math.cos(a)*0.9*Math.sign(d.sp),Math.sin(a)*Math.sign(d.sp))-Math.PI/2+Math.PI;d.m.rotation.z=Math.sin(t*3+d.ph)*0.06;
      if(Math.random()<dt*0.6)ripples.push({x,z,age:0.4,amp:0.03});});
  }
  if(DG.reef.visible){
    foams[0].material.opacity=0.35+0.25*Math.sin(t*1.6);foams[0].scale.setScalar(1+0.03*Math.sin(t*1.6));
    foams[1].material.opacity=0.25+0.2*Math.sin(t*2.1+1);
    sparkles.forEach(s=>{const u=s.userData;s.material.opacity=Math.max(0,Math.sin(t*3+u.ph*5))**6;s.position.y=waveH(u.x,u.z,t)+0.1;});
    fans.forEach((f,i)=>{f.rotation.z=Math.sin(t*1.2+i)*0.12;});
  }
  if(DG.fjord.visible){
    const p=snow.geometry.attributes.position;
    for(let i=0;i<p.count;i++){let y=p.getY(i)-dt*(0.7+(i%7)*0.08);if(y<0.3)y=14;p.setY(i,y);p.setX(i,p.getX(i)+Math.sin(t*0.6+i)*dt*0.25);}
    p.needsUpdate=true;
    slabs.forEach(s=>{s.m.position.y=waveH(s.x,s.z,t)+0.05;s.m.rotation.z=Math.sin(t+s.ph)*0.04;});
    mists.forEach(m=>{m.position.x+=m.userData.sp*dt;if(m.position.x>12)m.position.x=-12;});
  }
  if(DG.swamp.visible){
    const a=t*0.035,x=Math.cos(a)*6.1,z=Math.sin(a)*6.1;croc.position.set(x,waveH(x,z,t)-0.14,z);croc.rotation.y=-a-Math.PI/2+Math.PI;
    moss.forEach(m=>{m.rotation.z=Math.sin(t*0.8+m.userData.ph)*0.08;});
  }
  if(DG.night.visible){
    lanterns.forEach((g,i)=>{const u=g.userData,x=u.cx+u.rx*Math.cos(t*u.sp+u.ph),z=u.cz+u.rz*Math.sin(t*u.sp*1.3+u.ph);g.position.set(x,waveH(x,z,t),z);g.rotation.z=Math.sin(t+u.ph)*0.06;
      if(i<3)lanLights[i].position.set(x,0.6,z);});
    skyLan.forEach(s=>{const u=s.userData;u.y+=u.v*dt;if(u.y>16)u.y=0;s.position.set(u.x+Math.sin(t*0.3+u.ph)*0.6,u.y,u.z);});
    if(hookGlow)hookGlow.scale.setScalar(1.1+0.15*Math.sin(t*4));
  }
}

/* ---------- scene/details : extra scenery around each pond ---------- */
function signPost(parent,x,z,text,y0,col){const g=new THREE.Group();g.position.set(x,y0,z);g.rotation.y=0.55;parent.add(g);
  const post=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.08,1.6,6),sm(0x6b4423));post.position.y=0.8;g.add(post);
  const c=document.createElement('canvas');c.width=256;c.height=96;const cx=c.getContext('2d');cx.fillStyle=col;cx.fillRect(0,0,256,96);
  for(let i=0;i<6;i++){cx.fillStyle='rgba(60,30,10,.13)';cx.fillRect(0,i*16+5,256,2);}
  cx.fillStyle='#2b170a';cx.font='700 32px Fredoka, sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(text,128,50);
  const board=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.66,0.08),sm(0x6b4423));board.position.y=1.45;g.add(board);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.7,0.58),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));face.position.set(0,1.45,0.045);g.add(face);}
function boxBetween(parent,a,b,h,w,mat,y){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),m=new THREE.Mesh(new THREE.BoxGeometry(L,h,w),mat);
  m.position.set((a[0]+b[0])/2,y,(a[1]+b[1])/2);m.rotation.y=-Math.atan2(dz,dx);parent.add(m);return m;}
const gulls=[],seaBuoys=[],flags=[],frogs=[],strLights=[];let sailboat=null,heron=null,moonRef=null,beam=null;
/* Village Pond: picket fence, flowers, hay bales, bench, sign */
{ const P=DG.village,wood=sm(0xf0e6d0),r=mulberry32(121),pts=[];
  for(let i=0;i<=36;i++){const a=Math.PI*(1.06+i/36*0.88),x=Math.cos(a)*12.3,z=Math.sin(a)*12.3;pts.push([x,z]);
    const p=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.8,0.08),wood);p.position.set(x,0.6,z);p.rotation.y=-a+Math.PI/2;P.add(p);
    const tp=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.14,4),wood);tp.position.set(x,1.07,z);tp.rotation.y=-a+Math.PI/4;P.add(tp);}
  for(let i=0;i<36;i++){boxBetween(P,pts[i],pts[i+1],0.07,0.04,wood,0.45);boxBetween(P,pts[i],pts[i+1],0.07,0.04,wood,0.82);}
  const fc=[0xff6b9a,0xffd23f,0xffffff,0xb07cff,0xff8a3d].map(sm),stem=sm(0x3f8a3a);
  for(let i=0;i<46;i++){const a=r()*Math.PI*2,d=9.3+r()*2.6,cx=Math.cos(a)*d,cz=Math.sin(a)*d;if(cz>4.5)continue;
    for(let k=0;k<3;k++){const x=cx+(r()-.5)*0.5,z=cz+(r()-.5)*0.5,h=0.2+r()*0.2;
      const s=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,h,4),stem);s.position.set(x,0.22+h/2,z);P.add(s);
      const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.09,0),fc[(i+k)%5]);f.position.set(x,0.24+h,z);P.add(f);}}
  const hay=sm(0xe0c060);[[-5.6,-11.2,0],[-4.5,-12.2,0],[-5.0,-11.7,0.62]].forEach(([x,z,y])=>{const h=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.45,0.9,10),hay);h.rotation.z=Math.PI/2;h.rotation.y=0.6;h.position.set(x,0.67+y,z);P.add(h);});
  const bench=new THREE.Group();bench.position.set(3.2,0.2,-10.4);bench.rotation.y=-0.25;P.add(bench);const bw=sm(0x9a6a3a);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.08,0.5),bw);seat.position.y=0.45;bench.add(seat);
  const back=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.4,0.06),bw);back.position.set(0,0.75,-0.23);bench.add(back);
  [-0.75,0.75].forEach(x=>{const l=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.45,0.45),sm(0x3a2a1a));l.position.set(x,0.22,0);bench.add(l);});
  signPost(P,-8.3,2.6,'Village Pond',0.2,'#d8b27a');
}
/* Coral Reef: palm islets, lighthouse, seagulls, marker buoys, sailboat */
{ const P=DG.reef,r=mulberry32(131),sand=sm(0xf3e3b5),trunk=sm(0x8a6a3a),frond=sm(0x3fae4a),nut=sm(0x5a3a1a);
  function palm(x,z,s,lean){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);g.rotation.y=r()*6;P.add(g);let y=0,ox=0;
    for(let k=0;k<6;k++){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.14,0.62,6),trunk);ox+=lean*k*0.03;c.position.set(ox,y+0.31,0);c.rotation.z=-lean*0.15*k;g.add(c);y+=0.58;}
    for(let k=0;k<7;k++){const f=new THREE.Mesh(new THREE.BoxGeometry(1.7,0.04,0.34),frond);const piv=new THREE.Group();piv.position.set(ox,y,0);piv.rotation.y=k/7*Math.PI*2;g.add(piv);f.position.x=0.8;f.rotation.z=-0.45;piv.add(f);}
    for(let k=0;k<3;k++){const n=new THREE.Mesh(new THREE.SphereGeometry(0.1,6,5),nut);n.position.set(ox+(k-1)*0.12,y-0.12,0.08);g.add(n);}}
  [[-16,-13,2.4],[15,-16,2.8],[-23,-3,2.1],[21,-6,2.3],[-10,-21,1.8]].forEach(([x,z,rad],i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(rad,14,8),sand);m.scale.y=0.22;m.position.set(x,-0.05,z);P.add(m);
    palm(x+0.3,z,1+r()*0.3,1);if(i%2===0)palm(x-0.9,z+0.6,0.8,-1);});
  const lh=new THREE.Group();lh.position.set(19,0,-22);P.add(lh);
  const lrock=new THREE.Mesh(new THREE.IcosahedronGeometry(2.2,0),sm(0x6d6a5a));lrock.scale.y=0.45;lh.add(lrock);
  for(let k=0;k<5;k++){const b=new THREE.Mesh(new THREE.CylinderGeometry(0.75-k*0.08,0.82-k*0.08,1.1,12),sm(k%2?0xd8362a:0xffffff));b.position.y=0.9+k*1.1;lh.add(b);}
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.45,0.6,10),new THREE.MeshBasicMaterial({color:0xfff2b0}));lamp.position.y=6.3;lh.add(lamp);
  const lroof=new THREE.Mesh(new THREE.ConeGeometry(0.6,0.6,10),sm(0xd8362a));lroof.position.y=6.9;lh.add(lroof);
  beam=addSprite(glowCanvas('rgba(255,250,210,1)','rgba(255,240,160,.4)'),lh,3,true);beam.position.y=6.3;
  const gm=sm(0xffffff);
  for(let i=0;i<6;i++){const g=new THREE.Group();P.add(g);[-1,1].forEach(sd=>{const w=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.03,0.16),gm);w.position.x=sd*0.25;const pv=new THREE.Group();pv.add(w);g.add(pv);g.userData['w'+sd]=pv;});
    const bd=new THREE.Mesh(new THREE.SphereGeometry(0.08,6,5),gm);bd.scale.z=2;g.add(bd);g.userData.r=8+r()*10;g.userData.y=3.5+r()*3;g.userData.sp=(0.25+r()*0.2)*(r()<0.5?-1:1);g.userData.ph=r()*6;g.userData.cz=-6-r()*6;gulls.push(g);}
  [[-12.5,-3,0xd8362a],[12.8,-1,0x2e9a4a],[-6,-13.5,0xd8362a],[7,-13,0x2e9a4a]].forEach(([x,z,c])=>{const b=new THREE.Group();b.position.set(x,0,z);P.add(b);
    const cone=new THREE.Mesh(new THREE.ConeGeometry(0.35,0.9,8),sm(c));cone.position.y=0.4;b.add(cone);const band=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.3,0.12,8),sm(0xffffff));band.position.y=0.35;b.add(band);
    seaBuoys.push({m:b,x,z,ph:r()*6});});
  sailboat=new THREE.Group();P.add(sailboat);
  const sh=new THREE.Shape();sh.moveTo(-1.4,0.3);sh.lineTo(1.6,0.3);sh.lineTo(1.1,-0.25);sh.lineTo(-1.1,-0.25);sh.closePath();
  const hullG=new THREE.ExtrudeGeometry(sh,{depth:0.8,bevelEnabled:false});hullG.translate(0,0,-0.4);sailboat.add(new THREE.Mesh(hullG,sm(0x2a4a8a)));
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,2.6,5),sm(0x6b4423));mast.position.y=1.5;sailboat.add(mast);
  const ss=new THREE.Shape();ss.moveTo(0,0);ss.lineTo(0,2.3);ss.lineTo(1.3,0);ss.closePath();
  const sail=new THREE.Mesh(new THREE.ShapeGeometry(ss),new THREE.MeshStandardMaterial({color:0xfff6e6,side:THREE.DoubleSide}));sail.position.set(0.06,0.45,0);sailboat.add(sail);
  signPost(P,-8.3,2.6,'Coral Reef',0.1,'#f1d9a0');
}
/* Frozen Fjord: mountains, igloo, snowman, sled, tip-up flags */
{ const P=DG.fjord,r=mulberry32(141),snowM=sm(0xf7fbff),rockM=sm(0x6f8aa0);
  for(let i=0;i<9;i++){const x=-42+i*10.5+r()*4,z=-34-r()*12,h=11+r()*9,rad=7+r()*4;
    const m=new THREE.Mesh(new THREE.ConeGeometry(rad,h,7),rockM);m.position.set(x,h/2,z);P.add(m);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(rad*0.42,h*0.42,7),snowM);cap.position.set(x,h*0.79+0.05,z);P.add(cap);}
  const ig=new THREE.Group();ig.position.set(-7.6,0.32,-10.2);ig.rotation.y=0.6;P.add(ig);
  ig.add(new THREE.Mesh(new THREE.SphereGeometry(1.5,16,8,0,Math.PI*2,0,Math.PI/2),snowM));
  const ent=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.6,1.0,12,1,false,0,Math.PI),snowM);ent.rotation.x=Math.PI/2;ent.rotation.z=-Math.PI/2;ent.position.set(0,0,1.55);ig.add(ent);
  const door=new THREE.Mesh(new THREE.CircleGeometry(0.45,12,0,Math.PI),new THREE.MeshBasicMaterial({color:0x1d3550}));door.position.set(0,0,2.06);ig.add(door);
  const ringM=new THREE.MeshBasicMaterial({color:0xc9dde9});for(let k=1;k<4;k++){const l=new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(2.25-(k*0.38)**2),0.02,4,32),ringM);l.rotation.x=Math.PI/2;l.position.y=k*0.38;ig.add(l);}
  const sn=new THREE.Group();sn.position.set(-9.4,0.32,2.6);sn.rotation.y=0.9;P.add(sn);
  [[0.55,0.5],[0.42,1.25],[0.3,1.85]].forEach(([rr,y])=>{const b=new THREE.Mesh(new THREE.SphereGeometry(rr,12,10),snowM);b.position.y=y;sn.add(b);});
  const carrot=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.32,6),sm(0xff8a1a));carrot.rotation.x=Math.PI/2;carrot.position.set(0,1.85,0.4);sn.add(carrot);
  [0.1,-0.1].forEach(x=>{const e=new THREE.Mesh(new THREE.SphereGeometry(0.035,6,5),new THREE.MeshBasicMaterial({color:0x111111}));e.position.set(x,1.95,0.27);sn.add(e);});
  const scarf=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.07,6,14),sm(0xd8362a));scarf.rotation.x=Math.PI/2;scarf.position.y=1.58;sn.add(scarf);
  [1,-1].forEach(sd=>{const a=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.8,4),sm(0x6b4423));a.position.set(sd*0.65,1.4,0);a.rotation.z=sd*1.0;sn.add(a);});
  const sled=new THREE.Group();sled.position.set(7.2,0.32,-8.6);sled.rotation.y=-0.7;P.add(sled);const sw=sm(0x9a5a2a);
  [0.35,-0.35].forEach(z=>{const run=new THREE.Mesh(new THREE.BoxGeometry(1.9,0.06,0.06),sm(0x3a2a1a));run.position.set(0,0.04,z);sled.add(run);});
  const deck=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.08,0.85),sw);deck.position.y=0.22;sled.add(deck);
  const cr=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.4,0.6),sm(0xc49a68));cr.position.set(-0.2,0.46,0);sled.add(cr);
  [0xff8a3d,0x4cc9f0].forEach((c,i)=>{const f=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),sm(c));f.scale.set(1,0.5,0.35);f.position.set(-0.35+i*0.3,0.72,0);f.rotation.z=0.3;sled.add(f);});
  const holeM=new THREE.MeshBasicMaterial({color:0x1d4e6a}),fl=sm(0xff6a1a);
  [[10.4,-3],[-11,-5],[9.6,3.2],[-4,-12.6]].forEach(([x,z],i)=>{const h=new THREE.Mesh(new THREE.CircleGeometry(0.32,14).rotateX(-Math.PI/2),holeM);h.position.set(x,0.335,z);P.add(h);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,1.1,4),sm(0x3a2a1a));pole.position.set(x+0.4,0.87,z);P.add(pole);
    const fg=new THREE.Mesh(new THREE.PlaneGeometry(0.4,0.26),new THREE.MeshStandardMaterial({color:0xff6a1a,side:THREE.DoubleSide}));fg.position.set(x+0.6,1.28,z);P.add(fg);flags.push({m:fg,ph:i*1.7});});
  signPost(P,-8.3,2.6,'Frozen Fjord',0.32,'#cfe3ef');
}
/* Mangrove Swamp: boardwalk, heron, stumps with glowing mushrooms, frogs on a log */
{ const P=DG.swamp,r=mulberry32(151),plank=sm(0x7a5a38),stilt=sm(0x4a3420);
  for(let i=0;i<9;i++){const a=Math.PI*(0.62+i*0.045),x=Math.cos(a)*9.1,z=Math.sin(a)*9.1;
    const pl=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.08,1.1),plank);pl.position.set(x,0.62,z);pl.rotation.y=-a;P.add(pl);
    [[0.42,0.48],[-0.42,0.48],[0.42,-0.48],[-0.42,-0.48]].forEach(([u,v])=>{const s=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.06,1.2,5),stilt);
      s.position.set(x+Math.cos(a)*u-Math.sin(a)*v,0.05,z+Math.sin(a)*u+Math.cos(a)*v);P.add(s);});}
  heron=new THREE.Group();heron.position.set(6.3,0,-2.4);heron.rotation.y=2.3;P.add(heron);const hb=sm(0x8a9ab0),hl=sm(0xc0a040);
  [0.08,-0.08].forEach(z=>{const l=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,1.1,4),hl);l.position.set(0,0.35,z);heron.add(l);});
  const hbody=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),hb);hbody.scale.set(1.5,0.8,0.8);hbody.position.y=0.95;heron.add(hbody);
  const neck=new THREE.Group();neck.position.set(0.3,1.05,0);heron.add(neck);heron.userData.neck=neck;
  const n1=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.07,0.6,6),hb);n1.position.set(0.1,0.28,0);n1.rotation.z=-0.35;neck.add(n1);
  const hh=new THREE.Mesh(new THREE.SphereGeometry(0.11,8,6),hb);hh.position.set(0.22,0.6,0);neck.add(hh);
  const bk=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.42,5),hl);bk.rotation.z=-Math.PI/2;bk.position.set(0.5,0.58,0);neck.add(bk);
  const glowM=new THREE.MeshStandardMaterial({color:0x7ff0d0,emissive:0x3fe0b0,emissiveIntensity:0.9,flatShading:true});
  for(let i=0;i<7;i++){const a=Math.PI*(0.9+r()*1.2),d=9.4+r()*2.2,x=Math.cos(a)*d,z=Math.sin(a)*d;if(z>4)continue;
    const st=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.45,0.5,8),sm(0x5a4228));st.position.set(x,0.45,z);P.add(st);
    for(let k=0;k<3;k++){const m=new THREE.Group();m.position.set(x+(r()-.5)*0.6,0.2,z+0.35+r()*0.2);P.add(m);
      const s=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.04,0.2,5),sm(0xe8e0c8));s.position.y=0.1;m.add(s);
      const cp=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,5,0,Math.PI*2,0,Math.PI/2),glowM);cp.position.y=0.2;m.add(cp);}}
  const flog=new THREE.Group();flog.position.set(2.2,0,5.2);flog.rotation.y=0.3;P.add(flog);flog.userData.isLog=true;
  const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.26,2.0,8),sm(0x5a4228));lg.rotation.z=Math.PI/2;flog.add(lg);
  [-0.5,0.4].forEach((x,i)=>{const f=new THREE.Group();f.position.set(x,0.28,0);flog.add(f);
    const b=new THREE.Mesh(new THREE.SphereGeometry(0.15,8,6),sm(0x5fae3a));b.scale.set(1.2,0.7,1);f.add(b);
    [0.08,-0.08].forEach(z=>{const e=new THREE.Mesh(new THREE.SphereGeometry(0.05,6,5),sm(0xf0f0c0));e.position.set(0.1,0.1,z);f.add(e);});
    frogs.push({m:f,base:0.28,ph:i*2.5});});
  frogs.log=flog;
  signPost(P,-8.3,2.6,'Mangrove Swamp',0.2,'#a08a5a');
}
/* Moonlit Lake: stone lanterns, string lights, moon reflection */
{ const P=DG.night,r=mulberry32(161),stone=sm(0x8a8a96),warm=glowCanvas('rgba(255,220,150,1)','rgba(255,150,60,.5)');
  for(let i=0;i<6;i++){const a=Math.PI*(1.08+i*0.17),x=Math.cos(a)*9.7,z=Math.sin(a)*9.7,g=new THREE.Group();g.position.set(x,0.2,z);P.add(g);
    const b=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.2,0.6),stone);b.position.y=0.1;g.add(b);
    const pil=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,0.8,6),stone);pil.position.y=0.6;g.add(pil);
    const lb=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.36,0.42),new THREE.MeshBasicMaterial({color:0xffd08a}));lb.position.y=1.18;g.add(lb);
    const rf=new THREE.Mesh(new THREE.ConeGeometry(0.48,0.35,4),stone);rf.position.y=1.53;rf.rotation.y=Math.PI/4;g.add(rf);
    addSprite(warm,g,1.6,true).position.y=1.18;}
  const poles=[];for(let i=0;i<6;i++){const a=Math.PI*(1.1+i*0.16),x=Math.cos(a)*11.2,z=Math.sin(a)*11.2;poles.push([x,z]);
    const p=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.07,2.6,6),sm(0x3a2a1a));p.position.set(x,1.5,z);P.add(p);}
  const bulbs=['rgba(255,120,120,1)','rgba(255,220,120,1)','rgba(140,220,255,1)','rgba(170,255,150,1)'].map(cl=>glowCanvas(cl,'rgba(255,255,255,.25)'));
  for(let i=0;i<5;i++){const a=poles[i],b=poles[i+1];for(let k=1;k<10;k++){const u=k/10,s=addSprite(bulbs[(i+k)%4],P,0.45,true);
    s.position.set(a[0]+(b[0]-a[0])*u,2.75-0.7*Math.sin(Math.PI*u),a[1]+(b[1]-a[1])*u);s.userData.ph=r()*6;strLights.push(s);}}
  moonRef=new THREE.Mesh(new THREE.PlaneGeometry(1.3,6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glowCanvas('rgba(230,240,255,1)','rgba(180,200,255,.35)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  moonRef.position.set(-1.2,0.06,-4.5);P.add(moonRef);
  signPost(P,-8.3,2.6,'Moonlit Lake',0.2,'#c9a46a');
}
function updateDetails(dt){
  const t=G.t;
  if(DG.reef.visible){
    gulls.forEach(g=>{const u=g.userData,a=t*u.sp+u.ph;g.position.set(Math.cos(a)*u.r,u.y+Math.sin(t*0.7+u.ph)*0.4,u.cz+Math.sin(a)*u.r*0.6);g.rotation.y=-a+(u.sp>0?0:Math.PI);
      const f=Math.sin(t*9+u.ph)*0.5;g.userData['w1'].rotation.z=f;g.userData['w-1'].rotation.z=-f;});
    seaBuoys.forEach(b=>{b.m.position.y=waveH(b.x,b.z,t)*2-0.05;b.m.rotation.z=Math.sin(t*1.4+b.ph)*0.18;});
    const sx=-22+((t*0.4)%44);sailboat.position.set(sx,waveH(sx,-24,t)*2,-24);sailboat.rotation.z=Math.sin(t*0.9)*0.05;
    beam.material.opacity=0.5+0.5*Math.max(0,Math.sin(t*1.5));
  }
  if(DG.fjord.visible)flags.forEach(f=>{f.m.rotation.y=Math.sin(t*3+f.ph)*0.35;});
  if(DG.swamp.visible){
    heron.userData.neck.rotation.z=Math.sin(t*0.6)>0.92?-0.5:0.05*Math.sin(t*2);
    const L=frogs.log;L.position.y=waveH(L.position.x,L.position.z,t)-0.05;L.rotation.x=Math.sin(t*0.8)*0.05;
    frogs.forEach(f=>{const k=(t*0.25+f.ph)%3;f.m.position.y=f.base+(k<0.5?Math.sin(k/0.5*Math.PI)*0.45:0);});
  }
  if(DG.night.visible){
    strLights.forEach(s=>{s.material.opacity=0.55+0.45*Math.sin(t*2.5+s.userData.ph);});
    moonRef.material.opacity=0.55+0.15*Math.sin(t*1.7);moonRef.scale.x=1+0.08*Math.sin(t*2.3);
  }
}

/* ---------- scene/landmarks : themed set pieces in front of each pond ---------- */
function person(parent,x,z,ry,shirt,sit,y0){const g=new THREE.Group();g.position.set(x,y0===undefined?0.2:y0,z);g.rotation.y=ry;parent.add(g);
  const skin=sm(0xe8b88a),pants=sm(0x34495e),sh=sm(shirt);
  if(sit){[0.11,-0.11].forEach(px=>{const t=new THREE.Mesh(new THREE.BoxGeometry(0.17,0.15,0.5),pants);t.position.set(px,0.52,0.2);g.add(t);
      const s=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.45,6),pants);s.position.set(px,0.25,0.45);g.add(s);});}
  else{[0.1,-0.1].forEach(px=>{const l=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.75,6),pants);l.position.set(px,0.375,0);g.add(l);});}
  const by=sit?0.92:1.1;
  const b=new THREE.Mesh(new THREE.CylinderGeometry(0.21,0.26,0.7,8),sh);b.position.y=by;g.add(b);
  [0.29,-0.29].forEach(px=>{const a=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.6,6),sh);a.position.set(px,by-0.02,0.05);a.rotation.x=sit?-0.5:0;g.add(a);});
  const h=new THREE.Mesh(new THREE.SphereGeometry(0.19,10,8),skin);h.position.y=by+0.55;g.add(h);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(0.2,10,6,0,Math.PI*2,0,Math.PI/2),sm(0x3a2a1a));hair.position.y=by+0.58;g.add(hair);
  return g;}
function textPlane(txt,w,h,bg,fg){const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*h/w);const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);
  x.fillStyle=fg;x.font='700 '+Math.round(c.height*0.55)+'px Fredoka, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,c.width/2,c.height*0.55);
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),side:THREE.DoubleSide}));}
const penguins=[],pelicans=[],cabinSmoke=[];
/* Village Pond (V1): cobblestone path, fish market stall, villagers on benches */
{ const P=DG.village,r=mulberry32(171),cob=[sm(0x9a958a),sm(0xb0aa9c),sm(0x86817a)];
  for(let i=0;i<170;i++){const z=9.2+r()*10,x=Math.sin(z*0.35)*1.4+(r()-.5)*1.7,s=new THREE.Mesh(new THREE.CylinderGeometry(0.2+r()*0.12,0.22+r()*0.12,0.06,6),cob[i%3]);s.position.set(x,0.24,z);s.rotation.y=r()*3;P.add(s);}
  const st=new THREE.Group();st.position.set(-4.4,0.2,12.6);st.rotation.y=0.35;P.add(st);const wd=sm(0x9a6a3a);
  const ctr=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.9,1.0),wd);ctr.position.y=0.45;st.add(ctr);
  const ice=new THREE.Mesh(new THREE.BoxGeometry(2.3,0.08,0.8),sm(0xd8f2fb));ice.position.y=0.94;st.add(ice);
  [0xff8a3d,0x4cc9f0,0xffd23f,0xb5179e,0x80ed99].forEach((c,i)=>{const f=new THREE.Mesh(new THREE.SphereGeometry(0.2,8,6),sm(c));f.scale.set(1.3,0.4,0.6);f.position.set(-0.9+i*0.45,1.02,0);st.add(f);});
  [[1.25,0.5],[-1.25,0.5],[1.25,-0.5],[-1.25,-0.5]].forEach(([x,z])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.3,6),sm(0x6b4423));p.position.set(x,1.15,z);st.add(p);});
  for(let i=0;i<7;i++){const a=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.06,1.4),sm(i%2?0xffffff:0xd8362a));a.position.set(-1.2+i*0.4,2.35,0.05);a.rotation.x=0.2;st.add(a);}
  const tp=textPlane('FRESH FISH',1.8,0.4,'#1d5a66','#fff4dc');tp.position.set(0,0.55,0.51);st.add(tp);
  [[1.7,0.3],[1.9,-0.4]].forEach(([x,z],i)=>{const c=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.5,0.6),sm(0xc49a68));c.position.set(x,0.25+i*0.5,z);st.add(c);});
  person(st,0,-0.85,0,0x2e7d4a,false,0);
  person(P,-2.4,14.2,-2.4,0xd8362a,false);
  const bench=new THREE.Group();bench.position.set(4.5,0.2,12.4);bench.rotation.y=-0.6+Math.PI;P.add(bench);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(2.0,0.08,0.5),wd);seat.position.y=0.45;bench.add(seat);
  const back=new THREE.Mesh(new THREE.BoxGeometry(2.0,0.45,0.06),wd);back.position.set(0,0.78,-0.24);bench.add(back);
  [-0.85,0.85].forEach(x=>{const l=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.45,0.45),sm(0x3a2a1a));l.position.set(x,0.22,0);bench.add(l);});
  person(bench,-0.45,0.05,0,0x4c6ef5,true,0);person(bench,0.45,0.05,0,0xffa94d,true,0);
  const lamp=new THREE.Group();lamp.position.set(2.4,0.2,11.2);P.add(lamp);
  const lp=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.08,2.4,6),sm(0x2b2b2b));lp.position.y=1.2;lamp.add(lp);
  const lh=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.36,0.3),sm(0xffe8a0));lh.position.y=2.5;lamp.add(lh);
}
/* Coral Reef (R2): fishing pier on stilts, drying nets, crab pots, pelicans */
{ const P=DG.reef,deck=sm(0xa8814f),post=sm(0x5a4228);
  for(let i=0;i<9;i++){const pl=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.14,0.92),i%2?deck:sm(0x987244));pl.position.set(0,0.36,9.2+i*0.95);P.add(pl);}
  for(let i=0;i<5;i++)[-1.25,1.25].forEach(x=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.13,2.6,7),post);p.position.set(x,-0.75,9.4+i*1.9);P.add(p);});
  const nc=document.createElement('canvas');nc.width=nc.height=128;{const x=nc.getContext('2d');x.strokeStyle='rgba(60,50,40,.9)';x.lineWidth=2;for(let k=0;k<=128;k+=12){x.beginPath();x.moveTo(k,0);x.lineTo(k+24,128);x.stroke();x.beginPath();x.moveTo(k,0);x.lineTo(k-24,128);x.stroke();}}
  const nt=new THREE.CanvasTexture(nc);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.repeat.set(3,1.5);
  const net=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.4),new THREE.MeshBasicMaterial({map:nt,transparent:true,side:THREE.DoubleSide,alphaTest:0.1}));
  net.rotation.y=Math.PI/2;net.position.set(-1.05,1.25,12.6);P.add(net);
  [10.9,14.3].forEach(z=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.0,6),post);p.position.set(-1.05,1.3,z);P.add(p);});
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,3.5,5),post);bar.rotation.x=Math.PI/2;bar.position.set(-1.05,2.25,12.6);P.add(bar);
  const wire=new THREE.MeshBasicMaterial({color:0x3a3a3a,wireframe:true}),frame=sm(0xc0392b);
  [[0.6,0.6,14.2],[0.6,1.1,14.2],[0.6,0.6,15.0],[0.1,0.6,16.0]].forEach(([x,y,z])=>{const g=new THREE.Group();g.position.set(x,y,z);P.add(g);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7,0.45,0.6,3,2,3),wire));const b=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.05,0.62),frame);b.position.y=-0.22;g.add(b);});
  const coil=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.08,6,14),sm(0xe5d3a0));coil.rotation.x=Math.PI/2;coil.position.set(0.5,0.48,10.4);P.add(coil);
  [-1.25,1.25].forEach(x=>{const tp=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.15,1.6,7),post);tp.position.set(x,1.0,17.2);P.add(tp);
    const pb=new THREE.Group();pb.position.set(x,1.85,17.2);pb.rotation.y=x>0?-0.8:2.4;P.add(pb);
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.32,10,8),sm(0xf4f4f0));body.scale.set(1.4,0.9,0.9);pb.add(body);
    const wing=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),sm(0x9a9a9a));wing.scale.set(1.2,0.5,1.0);wing.position.set(-0.1,0.1,0);pb.add(wing);
    const head=new THREE.Group();head.position.set(0.35,0.42,0);pb.add(head);
    const hd=new THREE.Mesh(new THREE.SphereGeometry(0.14,8,6),sm(0xf4f4f0));head.add(hd);
    const bk=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.62,5),sm(0xffa31a));bk.rotation.z=-Math.PI/2;bk.position.set(0.38,-0.05,0);head.add(bk);
    const pouch=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,6),sm(0xf0b060));pouch.scale.set(2.2,0.8,0.8);pouch.position.set(0.3,-0.14,0);head.add(pouch);
    [0.1,-0.1].forEach(z=>{const e=new THREE.Mesh(new THREE.SphereGeometry(0.025,5,4),new THREE.MeshBasicMaterial({color:0x111111}));e.position.set(0.1,0.05,z);head.add(e);});
    pelicans.push(head);});
}
/* Frozen Fjord (F2): log cabin with smoking chimney, firewood, penguins */
{ const P=DG.fjord,logM=sm(0x8a5a32),snowM=sm(0xf7fbff);
  const cb=new THREE.Group();cb.position.set(-4.6,0.32,13.6);cb.rotation.y=Math.PI-0.5;P.add(cb);
  const walls=new THREE.Mesh(new THREE.BoxGeometry(3.2,1.9,2.4),sm(0x7a4a26));walls.position.y=0.95;cb.add(walls);
  for(let k=0;k<6;k++)[1.22,-1.22].forEach(z=>{const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,3.4,7),logM);lg.rotation.z=Math.PI/2;lg.position.set(0,0.15+k*0.32,z);cb.add(lg);});
  const rs=new THREE.Shape();rs.moveTo(-1.95,0);rs.lineTo(1.95,0);rs.lineTo(0,1.3);rs.closePath();
  const roof=new THREE.Mesh(new THREE.ExtrudeGeometry(rs,{depth:2.9,bevelEnabled:false}),snowM);roof.position.set(0,1.9,-1.45);cb.add(roof);
  const eave=new THREE.Mesh(new THREE.ExtrudeGeometry(rs,{depth:2.95,bevelEnabled:false}),sm(0x5a3a1a));eave.scale.set(1.02,0.9,1);eave.position.set(0,1.86,-1.47);cb.add(eave);
  const ch=new THREE.Mesh(new THREE.BoxGeometry(0.5,1.3,0.5),sm(0x7a7a80));ch.position.set(0.9,2.7,-0.5);cb.add(ch);
  const dr=new THREE.Mesh(new THREE.BoxGeometry(0.65,1.1,0.06),sm(0x4a2a12));dr.position.set(-0.6,0.55,1.25);cb.add(dr);
  const wn=new THREE.Mesh(new THREE.BoxGeometry(0.6,0.5,0.06),new THREE.MeshStandardMaterial({color:0xffe8a0,emissive:0xffb040,emissiveIntensity:0.6}));wn.position.set(0.7,1.1,1.25);cb.add(wn);
  const smM=new THREE.MeshLambertMaterial({color:0xdddddd,transparent:true,opacity:0.6});
  for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(0.25,8,6),smM.clone());cb.add(p);cabinSmoke.push({m:p,o:i/5});}
  const wood=new THREE.Group();wood.position.set(-1.6,0.32,12.0);wood.rotation.y=0.3;P.add(wood);
  for(let row=0;row<3;row++)for(let k=0;k<4-row;k++){const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.95,7),[sm(0xa0703a),sm(0x8a5a2a)][k%2]);lg.rotation.x=Math.PI/2;lg.position.set(-0.45+k*0.3+row*0.15,0.15+row*0.27,0);wood.add(lg);}
  const axe=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.7,0.05),sm(0x6b4423));axe.position.set(0.8,0.45,0.2);axe.rotation.z=0.4;wood.add(axe);
  for(let i=0;i<6;i++){const g=new THREE.Group();P.add(g);
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.28,10,8),sm(0x1d1d24));body.scale.y=1.45;body.position.y=0.4;g.add(body);
    const belly=new THREE.Mesh(new THREE.SphereGeometry(0.22,10,8),sm(0xffffff));belly.scale.set(0.9,1.3,0.6);belly.position.set(0,0.36,0.14);g.add(belly);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8),sm(0x1d1d24));head.position.y=0.86;g.add(head);
    const bk=new THREE.Mesh(new THREE.ConeGeometry(0.05,0.16,5),sm(0xffa31a));bk.rotation.x=Math.PI/2;bk.position.set(0,0.83,0.2);g.add(bk);
    [0.07,-0.07].forEach(x=>{const e=new THREE.Mesh(new THREE.SphereGeometry(0.03,5,4),sm(0xffffff));e.position.set(x,0.9,0.14);g.add(e);
      const ft=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.03,0.16),sm(0xffa31a));ft.position.set(x,0.02,0.06);g.add(ft);});
    g.scale.setScalar(i===5?0.6:0.9+Math.random()*0.2);penguins.push({g,ph:i*1.05,walk:i%3!==2});}
}
/* Mangrove Swamp (S2): overgrown ruins, archway with vines, totem */
{ const P=DG.swamp,stone=sm(0x8a8a7a),moss=sm(0x5f8a36),r=mulberry32(181);
  function pillar(x,z,h,tx,tz){const g=new THREE.Group();g.position.set(x,0.2,z);g.rotation.set(tx||0,r()*3,tz||0);P.add(g);
    const c=new THREE.Mesh(new THREE.CylinderGeometry(0.38,0.44,h,8),stone);c.position.y=h/2;g.add(c);
    const base=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.25,1.0),stone);base.position.y=0.12;g.add(base);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.46,0.42,0.14,8),moss);cap.position.y=h+0.05;g.add(cap);
    for(let k=0;k<3;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(0.18,6,5),moss);m.scale.set(1,0.5,0.6);m.position.set((r()-.5)*0.4,0.3+r()*h*0.8,0.38);g.add(m);}return g;}
  pillar(-5.2,12.6,3.1);pillar(-2.4,12.8,3.1);
  const lin=new THREE.Mesh(new THREE.BoxGeometry(3.5,0.5,0.8),stone);lin.position.set(-3.8,3.55,12.7);lin.rotation.y=-0.07;P.add(lin);
  const lm=new THREE.Mesh(new THREE.BoxGeometry(3.6,0.12,0.85),moss);lm.position.set(-3.8,3.85,12.7);P.add(lm);
  const vineM=sm(0x3f7a2a);
  for(let k=0;k<6;k++){const x0=-5.3+k*0.6,pts=[new V(x0,3.3,13.0),new V(x0+0.15,2.4,13.15),new V(x0-0.1,1.6,13.1),new V(x0+0.05,1.0+r()*0.6,13.05)];
    P.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,0.035,4,false),vineM));}
  pillar(-2.3,15.2,1.3,0.25,0.15);pillar(3.0,14.6,2.0,0,-0.2);pillar(9.2,9.5,1.6,0.1,0.2);
  const fallen=new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.4,2.8,8),stone);fallen.rotation.z=Math.PI/2;fallen.rotation.y=0.6;fallen.position.set(-0.6,0.55,12.2);P.add(fallen);
  const fm=new THREE.Mesh(new THREE.SphereGeometry(0.3,6,5),moss);fm.scale.set(2,0.4,0.8);fm.position.set(-0.6,0.9,12.2);P.add(fm);
  const tt=new THREE.Group();tt.position.set(4.4,0.2,12.2);tt.rotation.y=Math.PI-0.4;P.add(tt);
  [[0x8a5a2a,0xd8362a],[0xa06a34,0x2ec4b6],[0x7a4a22,0xffd23f]].forEach(([c,a],i)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.9,0.9),sm(c));b.position.y=0.45+i*0.92;tt.add(b);
    [0.2,-0.2].forEach(x=>{const e=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.16,0.06),sm(0xffffff));e.position.set(x,0.6+i*0.92,-0.46);tt.add(e);
      const p=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.09,0.06),sm(0x111111));p.position.set(x,0.6+i*0.92,-0.49);tt.add(p);});
    const mo=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.12,0.06),sm(a));mo.position.set(0,0.3+i*0.92,-0.46);tt.add(mo);});
  const wing=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.18,0.5),sm(0x2ec4b6));wing.position.y=2.85;tt.add(wing);
  const beak=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.6,4),sm(0xffd23f));beak.rotation.x=-Math.PI/2;beak.position.set(0,2.4,-0.7);tt.add(beak);
}
/* Moonlit Lake (N1): food stalls, lantern arch over the dock, small stage */
{ const P=DG.night,warm=glowCanvas('rgba(255,220,150,1)','rgba(255,150,60,.5)'),red=sm(0xc0392b),wd=sm(0x7a4a26);
  [[-4.4,12.6,0.35,'GRILLED FISH','#c0392b'],[4.4,12.6,-0.35,'SWEETS','#2e7d9a']].forEach(([x,z,ry,txt,col])=>{const g=new THREE.Group();g.position.set(x,0.2,z);g.rotation.y=ry;P.add(g);
    const ct=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.9,1.0),wd);ct.position.y=0.45;g.add(ct);
    [[1.15,0.45],[-1.15,0.45],[1.15,-0.45],[-1.15,-0.45]].forEach(([px,pz])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.3,6),sm(0x3a2a1a));p.position.set(px,1.15,pz);g.add(p);});
    const rf=new THREE.Mesh(new THREE.BoxGeometry(2.8,0.12,1.5),sm(0x3a2a1a));rf.position.y=2.32;rf.rotation.x=0.15;g.add(rf);
    const tp=textPlane(txt,2.0,0.45,col,'#fff4dc');tp.material=new THREE.MeshBasicMaterial({map:tp.material.map,side:THREE.DoubleSide});tp.position.set(0,2.0,0.56);g.add(tp);
    for(let k=0;k<3;k++){const s=addSprite(warm,g,0.9,true);s.position.set(-0.8+k*0.8,1.75,0.6);}
    const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.22,0.3,10),sm(0x333333));pot.position.set(-0.6,1.05,0);g.add(pot);});
  [-2.5,2.5].forEach(x=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.15,3.1,8),red);p.position.set(x,1.75,9.2);P.add(p);});
  const arc=new THREE.Mesh(new THREE.TorusGeometry(2.5,0.12,6,28,Math.PI),red);arc.position.set(0,3.25,9.2);P.add(arc);
  const paper=new THREE.MeshBasicMaterial({color:0xffb36b});
  for(let k=1;k<8;k++){const a=k/8*Math.PI,x=Math.cos(a)*2.5,y=3.25+Math.sin(a)*2.5;
    const lt=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.18,0.32,8),paper);lt.position.set(x,y-0.35,9.2);P.add(lt);addSprite(warm,P,1.0,true).position.set(x,y-0.35,9.2);}
  const stg=new THREE.Group();stg.position.set(0,0.2,15.6);P.add(stg);
  const plat=new THREE.Mesh(new THREE.BoxGeometry(4.4,0.5,2.4),wd);plat.position.y=0.25;stg.add(plat);
  const wall=new THREE.Mesh(new THREE.BoxGeometry(4.4,2.4,0.15),sm(0x5a1a2a));wall.position.set(0,1.7,1.15);stg.add(wall);
  const drum=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.45,0.6,14),sm(0xd8362a));drum.rotation.x=Math.PI/2;drum.position.set(-0.8,0.95,0.2);stg.add(drum);
  const dskin=new THREE.Mesh(new THREE.CircleGeometry(0.43,14),sm(0xf3e3c3));dskin.position.set(-0.8,0.95,-0.11);dskin.rotation.y=Math.PI;stg.add(dskin);
  [-1.8,0,1.8].forEach(x=>{const s=addSprite(warm,stg,1.2,true);s.position.set(x,2.9,1.0);});
  person(stg,0.9,0.2,Math.PI,0xffd23f,false,0.5);
}
function updateLandmarks(dt){
  const t=G.t;
  if(DG.reef.visible)pelicans.forEach((h,i)=>{h.rotation.z=Math.sin(t*0.7+i*2)>0.85?-0.5:0.05*Math.sin(t*2+i);});
  if(DG.fjord.visible){
    cabinSmoke.forEach(s=>{const k=(t*0.18+s.o)%1;s.m.position.set(0.9+k*0.5,3.4+k*2.2,-0.5);s.m.scale.setScalar(0.6+k*1.6);s.m.material.opacity=0.55*(1-k);});
    penguins.forEach((p,i)=>{const a=p.walk?t*0.18+p.ph:p.ph,x=4.0+Math.cos(a)*1.5,z=12.2+Math.sin(a)*1.1;p.g.position.set(x,0.32,z);
      p.g.rotation.y=p.walk?-a:-p.ph;p.g.rotation.z=p.walk?Math.sin(t*8+i)*0.14:Math.sin(t*1.5+i)*0.05;});
  }
}

/* dock + basket */
const dock=new THREE.Mesh(new THREE.BoxGeometry(11,0.3,2.0),new THREE.MeshStandardMaterial({color:0x8a5a2b,roughness:0.9,flatShading:true}));
dock.position.set(0,0.15,7.7);scene.add(dock);
[-4.8,4.8].forEach(x=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,3,8),dock.material);p.position.set(x,-1.2,8.5);scene.add(p);});

/* ---------- basket/ : 3D basket + count badge ---------- */
const BASKET=new V(-3.6,0.75,7.1);
const basket=new THREE.Group();
{ const wick=new THREE.MeshStandardMaterial({color:0xc58a3d,flatShading:true,roughness:0.9,side:THREE.DoubleSide});
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(0.95,0.72,0.9,12,1,true),wick);
  const bottom=new THREE.Mesh(new THREE.CircleGeometry(0.72,12).rotateX(-Math.PI/2),wick);bottom.position.y=-0.44;
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.95,0.06,6,16).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0x8d5f22,flatShading:true}));rim.position.y=0.45;
  const handle=new THREE.Mesh(new THREE.TorusGeometry(0.95,0.05,6,16,Math.PI),rim.material);handle.position.y=0.45;handle.rotation.y=Math.PI/2;
  basket.add(wall,bottom,rim,handle);
  for(let i=0;i<3;i++){const band=new THREE.Mesh(new THREE.TorusGeometry(0.83-i*0.04,0.03,5,16).rotateX(Math.PI/2),rim.material);band.position.y=-0.2+i*0.25;basket.add(band);}
}
basket.position.copy(BASKET);scene.add(basket);
const bc=document.createElement('canvas');bc.width=bc.height=128;
const bctx=bc.getContext('2d');const btex=new THREE.CanvasTexture(bc);
function drawBadge(n){
  bctx.clearRect(0,0,128,128);bctx.fillStyle='#ffb347';bctx.beginPath();bctx.arc(64,64,58,0,Math.PI*2);bctx.fill();
  bctx.lineWidth=6;bctx.strokeStyle='#1f1405';bctx.stroke();
  bctx.fillStyle='#2a1a05';bctx.font='700 72px sans-serif';bctx.textAlign='center';bctx.textBaseline='middle';bctx.fillText(String(n),64,70);
  btex.needsUpdate=true;
}
const badge=new THREE.Sprite(new THREE.SpriteMaterial({map:btex,depthTest:false}));
badge.scale.set(1.1,1.1,1);badge.position.set(BASKET.x,2.3,BASKET.z);badge.renderOrder=10;scene.add(badge);
drawBadge(0);

/* ---------- fish/ : procedural low-poly fish ---------- */
const FISH_COLORS=[0xff8a3d,0xffd23f,0x4cc9f0,0xf72585,0x80ed99,0xb5179e,0xff6b6b];
const eyeMat=new THREE.MeshStandardMaterial({color:0xffffff}),pupMat=new THREE.MeshBasicMaterial({color:0x111111});
const OUTLINE_M=new THREE.MeshBasicMaterial({color:0x14303a,side:THREE.BackSide,transparent:true,opacity:0.55});
function outlineGroup(root,scale,skip){const list=[];root.traverse(o=>{if(o.isMesh&&!(skip&&skip(o)))list.push(o);});
  list.forEach(m=>{const o=new THREE.Mesh(m.geometry,OUTLINE_M);o.scale.setScalar(scale);o.userData.outline=true;m.add(o);});return root;}
function makeFish(color){
  const g=new THREE.Group();
  const mat=new THREE.MeshStandardMaterial({color,flatShading:true,roughness:0.45,emissive:color,emissiveIntensity:0.32});
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.5,10,8),mat);body.scale.set(1.45,0.85,0.5);g.add(body);
  const fin=new THREE.Mesh(new THREE.ConeGeometry(0.25,0.4,4),mat);fin.position.set(0,0.42,0);fin.scale.set(1.3,1,0.3);g.add(fin);
  const tailPivot=new THREE.Group();tailPivot.position.set(-0.68,0,0);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(0.4,0.6,4),mat);tail.rotation.z=-Math.PI/2;tail.position.x=-0.25;tail.scale.set(1,1,0.25);
  tailPivot.add(tail);g.add(tailPivot);
  [-1,1].forEach(s=>{
    const e=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),eyeMat);e.position.set(0.5,0.1,0.2*s);g.add(e);
    const p=new THREE.Mesh(new THREE.SphereGeometry(0.05,6,5),pupMat);p.position.set(0.56,0.1,0.21*s);g.add(p);
  });
  g.userData.tail=tailPivot;outlineGroup(g,1.06,m=>m.material===eyeMat||m.material===pupMat);return g;
}
function makeBoot(){
  const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0x6b4423,flatShading:true,roughness:0.8});
  const leg=new THREE.Mesh(new THREE.BoxGeometry(0.45,0.9,0.4),m);leg.position.set(-0.15,0.2,0);
  const foot=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.35,0.42),m);foot.position.set(0.1,-0.4,0);
  const sole=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.1,0.44),new THREE.MeshStandardMaterial({color:0x222222}));sole.position.set(0.1,-0.6,0);
  g.add(leg,foot,sole);return g;
}
function makeCan(){
  const g=new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,0.55,10),new THREE.MeshStandardMaterial({color:0xb9c6cb,metalness:0.5,roughness:0.4,flatShading:true})));
  const band=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.2,10),new THREE.MeshStandardMaterial({color:0xd64545,flatShading:true}));g.add(band);
  g.rotation.z=1.2;return g;
}

/* ---------- rod/ : rod, line, bobber + hook ---------- */
const UP=new V(0,1,0),tmpA=new V(),tmpB=new V();
const baseP=new V(3.7,0.5,7.6),tipRest=new V(2.5,3.4,5.7),tip=tipRest.clone();
const rod=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.07,1,8),new THREE.MeshStandardMaterial({color:0x2b1d12,roughness:0.6}));scene.add(rod);
const reel=new THREE.Mesh(new THREE.SphereGeometry(0.2,10,8),new THREE.MeshStandardMaterial({color:0xcfd8dc,metalness:0.5,roughness:0.3}));reel.position.set(3.55,0.75,7.35);scene.add(reel);
function alignRod(){
  tmpA.subVectors(tip,baseP);const len=tmpA.length();
  rod.position.copy(baseP).addScaledVector(tmpA,0.5);rod.scale.set(1,len,1);rod.quaternion.setFromUnitVectors(UP,tmpA.normalize());
}
const hook=new THREE.Group();
hook.add(new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8),new THREE.MeshStandardMaterial({color:0xff4d3d,roughness:0.4})));
{ const hk=new THREE.Mesh(new THREE.TorusGeometry(0.12,0.035,6,12,Math.PI*1.4),new THREE.MeshStandardMaterial({color:0xdfe6e9,metalness:0.6,roughness:0.3}));hk.position.y=-0.32;hook.add(hk); }
scene.add(hook);
const LN=24,lineGeo=new THREE.BufferGeometry();
lineGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array((LN+1)*3),3));
const line=new THREE.Line(lineGeo,new THREE.LineBasicMaterial({color:0xf1f7f5}));line.frustumCulled=false;scene.add(line);
function updateLine(hp,sag){
  const a=lineGeo.attributes.position;
  for(let i=0;i<=LN;i++){const u=i/LN;tmpB.lerpVectors(tip,hp,u);tmpB.y-=sag*Math.sin(Math.PI*u);a.setXYZ(i,tmpB.x,tmpB.y,tmpB.z);}
  a.needsUpdate=true;
}

/* ---------- angler/ : 3D fisherman sitting on the dock, hands follow the rod ---------- */
const angler=new THREE.Group();angler.position.set(4.55,0.3,8.45);angler.rotation.y=0.38;angler.scale.setScalar(1.5);scene.add(angler);
const A={lean:0,arms:[],hands:[],sh:[new V(),new V()],el:new V(),g:[new V(),new V()],d:new V()};
{ const am=c=>new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:0.85});
  const coat=am(0xffcc00),skin=am(0xffd2a8),navy=am(0x1f4fd1),pants=am(0x2b5bc0),boot=am(0x1d1d1f);
  const crate=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.5,0.65),am(0x9a6a3a));crate.position.set(0,0.25,0.18);angler.add(crate);
  const body=new THREE.Group();angler.add(body);A.body=body;
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.45,0.95,10),coat);torso.position.y=1.0;body.add(torso);
  const collar=new THREE.Mesh(new THREE.TorusGeometry(0.27,0.07,6,12),coat);collar.rotation.x=Math.PI/2;collar.position.y=1.47;body.add(collar);
  [0.75,1.0,1.25].forEach(y=>{const b=new THREE.Mesh(new THREE.SphereGeometry(0.035,6,5),am(0x333333));b.position.set(0,y,-0.4+(y-0.75)*0.12);body.add(b);});
  const head=new THREE.Group();head.position.y=1.78;body.add(head);A.head=head;
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.3,12,10),skin));
  const dome=new THREE.Mesh(new THREE.SphereGeometry(0.34,12,8,0,Math.PI*2,0,Math.PI/2),navy);dome.position.y=0.08;head.add(dome);
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(0.56,0.56,0.04,18),navy);brim.position.y=0.09;brim.rotation.x=0.12;head.add(brim);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.35,0.06,14),am(0xffd23f));band.position.y=0.13;head.add(band);
  const nose=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),am(0xe6a981));nose.position.set(0,-0.03,-0.3);head.add(nose);
  [0.08,-0.08].forEach(x=>{const m=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),am(0xeeeeee));m.position.set(x,-0.12,-0.26);m.scale.set(1.3,0.55,0.8);head.add(m);
    const e=new THREE.Mesh(new THREE.SphereGeometry(0.035,6,5),new THREE.MeshBasicMaterial({color:0x151515}));e.position.set(x*1.5,0.04,-0.27);head.add(e);});
  const mk=(r,m)=>new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,8),m);
  const seg=(m,a,b)=>{const d=new V().subVectors(b,a),L=d.length();m.position.copy(a).addScaledVector(d,0.5);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(UP,d.normalize());};
  [0.19,-0.19].forEach(x=>{const k=new V(x,0.55,-0.5),h=new V(x,0.55,0.05),f=new V(x,0.08,-0.62);
    const th=mk(0.15,pants);seg(th,h,k);angler.add(th);const sh=mk(0.12,pants);seg(sh,k,f);angler.add(sh);
    const bt=new THREE.Mesh(new THREE.BoxGeometry(0.27,0.2,0.44),boot);bt.position.set(x,0.08,-0.74);angler.add(bt);});
  for(let i=0;i<2;i++){const u=mk(0.11,coat),l=mk(0.095,coat),h=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,6),skin);angler.add(u,l,h);A.arms.push([u,l]);A.hands.push(h);}
  A.seg=seg;
  angler.traverse(o=>{if(o.isMesh&&o.material.emissive&&o.material!==crate.material){o.material.emissive.copy(o.material.color);o.material.emissiveIntensity=0.28;}});
  A.mats={coat,navy,pants,band:band.material};
}
/* each map dresses the fisherman in colours that stand out against its scenery */
const OUTFITS={pond:{coat:0xff8c1a,hat:0xffd23f,pants:0x1d3557,band:0xffffff},
  reef:{coat:0xff6a13,hat:0x6a1fb0,pants:0xffffff,band:0xffd23f},
  fjord:{coat:0xffc300,hat:0x1b7a4e,pants:0x22223b,band:0xffffff},
  swamp:{coat:0xff8c1a,hat:0x7b2cbf,pants:0x00a6d6,band:0xffe14d},
  night:{coat:0xffe14d,hat:0xff3d9a,pants:0xf4f4f4,band:0x40e0ff}};
function setOutfit(id){const o=OUTFITS[id]||OUTFITS.pond,glow=id==='night'?0.55:0.3;
  [['coat',o.coat],['navy',o.hat],['pants',o.pants],['band',o.band]].forEach(([k,c])=>{const m=A.mats[k];m.color.setHex(c);m.emissive.setHex(c);m.emissiveIntensity=glow;});}
function updateAngler(dt){
  const busy=C.phase==='reel'||C.phase==='bite';
  A.lean+=((busy?0.2:0)+C.bend*0.15-A.lean)*Math.min(1,dt*5);
  A.body.rotation.x=A.lean+Math.sin(G.t*1.2)*0.02;A.body.rotation.z=Math.sin(G.t*0.8)*0.02;
  A.head.rotation.y=C.phase==='idle'?Math.sin(G.t*0.5)*0.2:0;A.head.rotation.x=busy?-0.15:0;
  angler.updateMatrixWorld(true);
  A.d.subVectors(tip,baseP).normalize();
  A.g[0].copy(baseP).addScaledVector(A.d,0.32);A.g[1].copy(baseP).addScaledVector(A.d,0.85);
  for(let i=0;i<2;i++){
    const sh=A.sh[i].set(i?-0.38:0.38,1.38,-0.02);A.body.localToWorld(sh);angler.worldToLocal(sh);
    const hd=angler.worldToLocal(A.g[i].clone());
    A.el.lerpVectors(sh,hd,0.5);A.el.x+=i?-0.2:0.2;A.el.y-=0.22;
    A.seg(A.arms[i][0],sh,A.el);A.seg(A.arms[i][1],A.el,hd);A.hands[i].position.copy(hd);
  }
}

/* aim ring */
const ring=new THREE.Mesh(new THREE.RingGeometry(0.55,0.7,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:0.9,depthWrite:false}));
ring.renderOrder=2;scene.add(ring);

/* particles (splashes + bubbles) */
const parts=[],pg=new THREE.SphereGeometry(0.09,6,5);
for(let i=0;i<48;i++){const m=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({color:0xd8f6ff,transparent:true,opacity:0.9}));m.visible=false;scene.add(m);parts.push({m,v:new V(),life:0,g:-14});}
function burst(p,n,up,g){let k=0;for(const q of parts){if(q.life>0)continue;q.m.visible=true;q.m.position.copy(p);q.v.set((Math.random()-.5)*3,up*(0.6+Math.random()*0.8),(Math.random()-.5)*3);q.life=0.7+Math.random()*0.4;q.g=g;if(++k>=n)break;}}
function updateParts(dt){for(const q of parts){if(q.life<=0)continue;q.life-=dt;q.v.y+=q.g*dt;q.m.position.addScaledVector(q.v,dt);q.m.material.opacity=Math.max(0,q.life);if(q.life<=0)q.m.visible=false;}}

/* ---------- fx/bubbles : ambient air bubbles + hint trails from hiding fish ---------- */
const bubM=new THREE.MeshPhongMaterial({color:0xeafcff,transparent:true,opacity:0.5,shininess:120,specular:0xffffff,depthWrite:false});
const bubG=new THREE.SphereGeometry(1,8,6),bubs=[];
for(let i=0;i<120;i++){const m=new THREE.Mesh(bubG,bubM);m.visible=false;m.renderOrder=2;scene.add(m);bubs.push({m,v:0,s:0,ph:0,on:false});}
let bubT=0,hideT=0;
function emitBubble(x,z,y,s){const b=bubs.find(q=>!q.on);if(!b)return;b.on=true;b.m.visible=true;b.m.position.set(x,y,z);b.s=s;b.v=0.5+Math.random()*0.5;b.ph=Math.random()*6;b.m.scale.setScalar(s);}
function updateBubbles(dt){
  if(G.state==='play'||G.state==='over'){
    bubT-=dt;if(bubT<=0){bubT=0.09;const a=Math.random()*6.283,d=Math.sqrt(Math.random())*7.4;emitBubble(Math.cos(a)*d,Math.sin(a)*d,-2.5,0.03+Math.random()*0.05);}
    if(Math.random()<dt*2){const w=weeds[Math.floor(Math.random()*weeds.length)];emitBubble(w.position.x,w.position.z,-0.4,0.04);}
    hideT-=dt;if(hideT<=0){hideT=0.55;G.fish.forEach(f=>{if(f.state!=='hide')return;const r=ROCKS[f.rock];
      for(let k=0;k<2;k++)emitBubble(r[0]+(Math.random()-.5)*0.8,r[1]+r[2]*1.25+(Math.random()-.5)*0.3,-0.9-Math.random()*0.3,0.05+Math.random()*0.04);});}
  }
  for(const b of bubs){if(!b.on)continue;
    b.v=Math.min(b.v+dt*0.7,1.8);b.m.position.y+=b.v*dt;b.m.position.x+=Math.sin(G.t*4+b.ph)*0.25*dt;b.s*=1+dt*0.15;
    b.m.scale.set(b.s*(1+0.15*Math.sin(G.t*9+b.ph)),b.s,b.s);
    if(b.m.position.y>waveH(b.m.position.x,b.m.position.z,G.t)-0.02){b.on=false;b.m.visible=false;
      if(b.s>0.05&&Math.random()<0.3)ripples.push({x:b.m.position.x,z:b.m.position.z,age:0.3,amp:0.05});}}
}

/* ---------- game/ : state, scoring, cast state machine ---------- */
export let CUR_ROD=RODS[0];
export const G={state:'menu',puzzle:null,index:0,casts:0,caught:0,score:0,fish:[],junk:[],sunk:[],lurk:0,t:0,results:[],junkHooked:0,neverMiss:false,practice:false};
export const C={phase:'idle',t:0,from:new V(),to:new V(),from2:new V(),target:null,sag:0,vel:new V(),dvel:new V(),bend:0,bendV:0,by:0,bv:0,lure:null,bounced:false,bs:0,bsV:0,keepHint:false};
const hp=new V();export const aim=new V(0,0,1);const BASKET_IN=new V(BASKET.x,BASKET.y+0.9,BASKET.z);

const GRAV=12;
function pathPos(f,t,out){out.x=f.cx+f.rx*Math.cos(t*f.sp+f.ph);out.z=f.cz+f.rz*Math.sin(t*f.sp*1.31+f.ph*1.7);}
/* rocks: hooks bounce off them, fish can hide under them */
function rockInfo(i){const r=ROCKS[i];return{i,x:r[0],z:r[1],rad:1.2*r[2],top:0.1+0.8*r[2]};}
function hidersAt(i){return G.fish.filter(f=>f.state==='hide'&&f.rock===i);}
function rockAt(p){for(let i=0;i<ROCKS.length;i++){const r=rockInfo(i);if(Math.hypot(p.x-r.x,p.z-r.z)<r.rad&&p.y<r.top)return r;}return null;}
const SHADOW_GEO=new THREE.CircleGeometry(0.42,16).rotateX(-Math.PI/2);
function addShadow(f){const s=new THREE.Mesh(SHADOW_GEO,new THREE.MeshBasicMaterial({color:0x021418,transparent:true,opacity:0.24,depthWrite:false}));s.position.y=-2.56;scene.add(s);f.shadow=s;}
function clearWorld(){
  [...G.fish,...G.junk,...G.sunk].forEach(f=>{scene.remove(f.mesh);if(f.shadow)scene.remove(f.shadow);});
  G.fish=[];G.junk=[];G.sunk=[];C.phase='idle';C.target=null;C.lure=null;
}
function spawn(p,mul){
  const rnd=mulberry32(hash(p.id+'layout')),N=p.solution,lurk=Math.min(2,Math.floor(N/3));G.lurk=lurk;mul*=CUR_ENV.speed||1;
  for(let i=0;i<N;i++){
    const cols=CUR_ENV.fish||FISH_COLORS,mesh=makeFish(cols[Math.floor(rnd()*cols.length)]);mesh.scale.setScalar(0.95);
    let f;
    if(i<lurk){const r=ROCKS[i];f={cx:r[0],cz:r[1],rx:0.35,rz:0.3,sp:0.5,y:-0.8,state:'hide',rock:i};}
    else{const a=rnd()*6.283,d=rnd()*2.2;f={cx:Math.cos(a)*d,cz:Math.sin(a)*d,rx:1.8+rnd()*1.8,rz:1.4+rnd()*1.6,sp:(0.35+rnd()*0.35)*(rnd()<0.5?-1:1),y:-0.55-rnd()*0.35,state:'swim'};}
    Object.assign(f,{mesh,kind:'fish',ph:rnd()*6.283,t:rnd()*20,fv:new V(),ft:0});f.sp*=mul;
    scene.add(mesh);addShadow(f);G.fish.push(f);
  }
  for(let j=0;j<Math.max(2,lurk+1);j++){
    const mesh=j%2?makeCan():makeBoot(),a=rnd()*6.283,d=1.5+rnd()*3;
    const f={mesh,kind:'junk',state:'swim',cx:Math.cos(a)*d,cz:Math.sin(a)*d,rx:0.5,rz:0.4,sp:0.25,ph:rnd()*6,t:0,y:-0.2};
    scene.add(mesh);addShadow(f);G.junk.push(f);
  }
}
function findBite(p){
  let best=null,bd=1.1+CUR_ROD.bite;
  [...G.fish,...G.junk].forEach(f=>{if(f.state!=='swim')return;const d=Math.hypot(f.mesh.position.x-p.x,f.mesh.position.z-p.z);if(d<bd){bd=d;best=f;}});
  return best;
}
let castTipSeen=(()=>{try{return localStorage.getItem('dd_cast_tip_seen')==='1';}catch(e){return false;}})();
export function doCast(){
  if(G.state!=='play'||C.phase!=='idle')return;
  if(!C.lure){
    if(G.casts<=0){setHint('Out of casts. Submit your count.');return;}
    G.casts--; // catching the junk cost a cast; throwing what's already in hand doesn't
    if(!castTipSeen){castTipSeen=true;try{localStorage.setItem('dd_cast_tip_seen','1');}catch(e){}}
  }
  const T=0.9;C.from.copy(hp);
  C.vel.set((aim.x-hp.x)/T,(-hp.y+0.5*GRAV*T*T)/T,(aim.z-hp.z)/T);
  C.phase='flight';C.t=0;C.bounced=false;C.bendV=9;C.target=null;
  bus.emit('cast',{x:+aim.x.toFixed(1),z:+aim.z.toFixed(1),castsLeft:G.casts,throwing:C.lure?'junk':'hook'});
  setHint(C.lure?'Throwing the junk...':'Casting...');updateHUD();
}
function startReel(){C.phase='reel';C.t=0;
  setHint(!C.target?'Nothing there. Reeling in...':(C.target.kind==='fish'?'Got a bite! Reeling in...':'Something heavy. Reeling in...'));}
function afterCast(){
  C.phase='idle';C.target=null;updateHUD();
  if(C.keepHint){C.keepHint=false;return;}
  setHint(C.lure?'Junk in hand. Throw it onto (or near) a rock with bubbles to scare out hiding fish -- free, no cast used.':
    (G.casts>0?(castTipSeen?'Aim and click to cast.':'Move your mouse (or finger) over the water, then click or tap to cast your line.'):'Out of casts. Submit your count when you are ready.'));
}
function landInBasket(){
  const f=C.target,m=f.mesh;f.state='caught';m.scale.setScalar(0.38);
  m.position.set(BASKET.x+(Math.random()-.5)*0.7,0.62+Math.min(G.caught,5)*0.07,BASKET.z+(Math.random()-.5)*0.6);
  m.rotation.set(0,Math.random()*6.28,(Math.random()-.5)*0.6);
  G.caught++;drawBadge(G.caught);burst(BASKET_IN,10,3,-3);C.bsV=-3.2;
  bus.emit('fish_caught',{total:G.caught});bus.emit('basket_updated',{count:G.caught});
  afterCast();setHint('Fish in the basket!','good');
}
function throwLure(){
  const j=C.lure;C.lure=null;j.state='sinking';j.vy=-0.4;j.mesh.position.copy(C.to);
  G.junk=G.junk.filter(x=>x!==j);G.sunk.push(j);
  let scared=0;
  ROCKS.forEach((r,i)=>{
    if(Math.hypot(C.to.x-r[0],C.to.z-r[1])>2.9)return;
    hidersAt(i).forEach(f=>{
      tmpA.set(r[0]-C.to.x,0,r[1]-C.to.z);if(tmpA.lengthSq()<0.01)tmpA.set(Math.random()-.5,0,Math.random()-.5);tmpA.normalize();
      tmpA.x+=(Math.random()-.5)*0.6;tmpA.z+=(Math.random()-.5)*0.6;tmpA.normalize();
      f.state='flee';f.ft=0;f.fv.set(tmpA.x*7,0,tmpA.z*7);scared++;});
  });
  burst(C.to,22,6,-14);ripples.push({x:C.to.x,z:C.to.z,age:0,amp:0.26});
  for(let k=0;k<8;k++)emitBubble(C.to.x+(Math.random()-.5)*0.5,C.to.z+(Math.random()-.5)*0.5,-0.4-Math.random()*0.6,0.05+Math.random()*0.05);
  bus.emit('junk_thrown',{x:+C.to.x.toFixed(1),z:+C.to.z.toFixed(1),scared});
  if(scared){bus.emit('fish_scared',{count:scared});setHint('Splash! '+(scared===1?'A fish darted':scared+' fish darted')+' out from under the rock. Catch '+(scared===1?'it':'them')+'!','good');}
  else{G.junkHooked++;setHint('The junk sank. Nothing was hiding close enough.','bad');}
  C.keepHint=true;C.phase='reel';C.t=0;C.target=null;
}
function stepCast(dt){
  /* rod: spring-damper bend */
  const tgt=C.phase==='bite'?0.4+0.08*Math.sin(G.t*30):((C.phase==='reel'&&C.target)?0.5:0);
  C.bendV+=((tgt-C.bend)*110-C.bendV*9)*dt;C.bend+=C.bendV*dt;
  tip.copy(tipRest);tip.y-=0.9*C.bend;tip.z+=0.6*C.bend;
  /* basket: squash spring */
  C.bsV+=(-C.bs*140-C.bsV*7)*dt;C.bs+=C.bsV*dt;basket.scale.set(1-C.bs*0.4,1+C.bs,1-C.bs*0.4);
  switch(C.phase){
    case 'idle':hp.set(tip.x-0.05+Math.sin(G.t*1.4)*0.06,tip.y-1.1,tip.z+0.05);C.sag=0;break;
    case 'flight':{
      C.t+=dt;C.vel.y-=GRAV*dt;hp.addScaledVector(C.vel,dt);C.sag=0.3;
      const rk=(C.vel.y<0&&!C.bounced)?rockAt(hp):null;
      if(rk){
        if(C.lure){C.to.set(rk.x,0,rk.z);throwLure();break;} // thrown junk lands square on the rock -- that's a direct hit, not a bounce
        C.bounced=true;tmpA.set(hp.x-rk.x,0,hp.z-rk.z);if(tmpA.lengthSq()<1e-4)tmpA.set(0,0,1);tmpA.normalize();
        hp.y=rk.top;C.vel.set(tmpA.x*2.4,3.4,tmpA.z*2.4);burst(hp,6,2,-10);bus.emit('hook_bounced',{rock:rk.i});
        setHint(hidersAt(rk.i).length?'Clunk! Hooks bounce off rocks. Bubbles say something hides under there. Throw junk at it.':'Clunk! The hook bounced off a rock.','bad');
      }else if(hp.y<=0&&C.vel.y<0){
        const d=Math.hypot(hp.x,hp.z);if(d>7.6){hp.x*=7.6/d;hp.z*=7.6/d;}
        C.to.set(hp.x,0,hp.z);
        if(C.lure){throwLure();break;}
        burst(C.to,14,5,-14);ripples.push({x:C.to.x,z:C.to.z,age:0,amp:0.16});
        bus.emit('hook_landed',{x:+C.to.x.toFixed(1),z:+C.to.z.toFixed(1)});
        C.phase='wait';C.t=0;C.by=0;C.bv=-2.8;if(!C.bounced)setHint('Waiting for a bite...');
      }
      break;}
    case 'wait':{
      /* bobber: buoyancy spring after the plunge */
      C.t+=dt;C.bv+=(-C.by*70-C.bv*4.5)*dt;C.by+=C.bv*dt;
      hp.copy(C.to);hp.y=waveH(C.to.x,C.to.z,G.t)+C.by+0.02;C.sag=0.25;
      const hit=C.t>0.2?findBite(C.to):null;
      if(hit){C.target=hit;hit.state='hooked';C.phase='bite';C.t=0;ripples.push({x:C.to.x,z:C.to.z,age:0.2,amp:0.08});
        bus.emit(hit.kind==='fish'?'fish_bite':'junk_bite',{});setHint('Bite!');}
      else if(C.t>1.1){bus.emit('cast_missed',{castsLeft:G.casts});startReel();}
      break;}
    case 'bite':{
      C.t+=dt;hp.copy(C.to);hp.y=-0.22+Math.sin(G.t*30)*0.04;C.sag=0.2;
      C.target.mesh.position.lerp(tmpA.set(C.to.x,-0.45,C.to.z),0.25);
      if(C.t>0.35)startReel();
      break;}
    case 'reel':{
      C.t+=dt;const u=Math.min(C.t/CUR_ROD.reel,1),e=u*u*(3-2*u);
      hp.lerpVectors(C.to,tip,e);hp.y+=2.2*Math.sin(Math.PI*e);C.sag=0.45*(1-e);
      if(C.target){const m=C.target.mesh;m.position.set(hp.x,hp.y-0.45,hp.z);m.rotation.y=Math.atan2(-(tip.z-hp.z),tip.x-hp.x);m.rotation.z=Math.sin(G.t*20)*0.5;}
      if(u>=1){
        if(C.target&&C.target.kind==='fish'){
          C.phase='deliver';C.t=0;const T=0.65;
          C.dvel.set((BASKET_IN.x-hp.x)/T,(BASKET_IN.y-hp.y+0.5*GRAV*T*T)/T,(BASKET_IN.z-hp.z)/T);
        }else if(C.target){
          const j=C.target;j.state='held';C.lure=j;C.target=null;C.phase='idle';updateHUD();bus.emit('junk_hooked',{});
          setHint('Old junk! It does not count, but it is now in hand -- throw it onto (or near) a rock with bubbles to scare hiding fish out. Free, no cast used.','bad');
        }else afterCast();
      }
      break;}
    case 'deliver':{
      /* caught fish: ballistic arc into the basket */
      C.t+=dt;const m=C.target.mesh;C.dvel.y-=GRAV*dt;m.position.addScaledVector(C.dvel,dt);m.rotation.y+=dt*10;m.rotation.z*=0.9;
      hp.set(tip.x,tip.y-1.1,tip.z);C.sag=0;
      if(C.t>=0.65)landInBasket();
      break;}
  }
  if(C.lure&&(C.phase==='idle'||C.phase==='flight')){const m=C.lure.mesh;m.position.set(hp.x,hp.y-0.45,hp.z);m.rotation.z=Math.sin(G.t*3)*0.25;m.rotation.y+=dt*0.8;}
  hook.position.copy(hp);updateLine(hp,C.sag);alignRod();
}
function stepFish(dt){
  const p0=tmpA,p1=tmpB;
  [...G.fish,...G.junk].forEach(f=>{
    const m=f.mesh;
    if(f.state==='swim'||f.state==='hide'){
      f.t+=dt;pathPos(f,f.t,p0);pathPos(f,f.t+0.05,p1);
      m.position.set(p0.x,f.y+0.08*Math.sin(f.t*2+f.ph),p0.z);
      if(f.kind==='fish')m.rotation.y=Math.atan2(-(p1.z-p0.z),p1.x-p0.x);
      else{m.rotation.y=f.t*0.4;m.rotation.x=Math.sin(f.t*1.3)*0.2;}
    }else if(f.state==='flee'){
      /* scared fish: impulse away from the splash, then drag slows it */
      f.ft+=dt;f.fv.multiplyScalar(Math.exp(-0.9*dt));
      m.position.x+=f.fv.x*dt;m.position.z+=f.fv.z*dt;m.position.y+=(-0.55-m.position.y)*Math.min(1,dt*3);
      const d=Math.hypot(m.position.x,m.position.z);if(d>6.8){m.position.x*=6.8/d;m.position.z*=6.8/d;f.fv.multiplyScalar(-0.4);}
      for(let i=0;i<ROCKS.length;i++){const r=rockInfo(i),dx=m.position.x-r.x,dz=m.position.z-r.z,dd=Math.hypot(dx,dz);
        if(dd<r.rad&&dd>0.01&&i!==f.rock){m.position.x=r.x+dx/dd*r.rad;m.position.z=r.z+dz/dd*r.rad;}}
      if(f.fv.lengthSq()>0.01)m.rotation.y=Math.atan2(-f.fv.z,f.fv.x);
      if(f.ft>2.6){f.state='swim';f.y=-0.55;f.rx=1.1+Math.random();f.rz=0.9+Math.random()*0.8;f.sp=0.45*SPEED_MUL[G.index]*(Math.random()<0.5?-1:1);
        f.cx=m.position.x-f.rx*Math.cos(f.t*f.sp+f.ph);f.cz=m.position.z-f.rz*Math.sin(f.t*f.sp*1.31+f.ph*1.7);}
    }
    if(f.kind==='fish'&&f.state!=='caught'){const calm=f.state==='swim'||f.state==='hide';m.userData.tail.rotation.y=Math.sin(G.t*(calm?5:24)+f.ph)*(calm?0.45:0.7);}
    if(f.shadow){const vis=f.state==='swim'||f.state==='flee'||f.state==='bite';f.shadow.visible=vis;
      if(vis){f.shadow.position.x=m.position.x+0.25;f.shadow.position.z=m.position.z+0.15;}}
  });
  G.sunk.forEach(j=>{if(j.state!=='sinking')return;
    j.vy+=(-0.9-j.vy)*2.2*dt;j.mesh.position.y+=j.vy*dt;j.mesh.rotation.x+=dt*0.8;j.mesh.rotation.z+=dt*0.5;
    if(j.mesh.position.y<-2.3){j.mesh.position.y=-2.3;j.state='rest';for(let k=0;k<4;k++)emitBubble(j.mesh.position.x,j.mesh.position.z,-2.2,0.07);}});
}

/* ---------- ui/ : HUD, overlay, input ---------- */
function applyEnv(e){scene.background.setHex(e.sky);scene.fog.color.setHex(e.sky);water.material.color.setHex(e.water);seabed.material.color.setHex(e.bed);
  seabed.material.emissiveIntensity=e.id==='night'?0.12:(e.id==='swamp'?0.15:0.3);rockMat.color.setHex(e.rock);weeds.forEach(b=>b.material.color.setHex(e.weed));
  hemi.intensity=e.light;hemi.color.setHex(e.id==='night'?0xb8c8ff:0xcfeeff);sun.intensity=e.id==='night'?0.55:0.85;sun.color.setHex(e.id==='night'?0xc8d8ff:0xffffff);sandMat.color.setHex(e.sand);grassMat.color.setHex(e.grass);treeMat.color.setHex(e.tree);padMat.color.setHex(e.pad);
  flies.forEach(f=>{f.visible=!!e.flies;});
  setOutfit(e.id);CUR_ENV=e;Object.keys(DG).forEach(k=>{DG[k].visible=ENV_DECOR[e.id].includes(k);});
  FOG_BASE=e.fog||0.022;scene.fog.density=FOG_BASE*FOG_K;rimL.intensity=e.id==='night'?1.1:0;lanLights.forEach(l=>{l.intensity=e.id==='night'?1.3:0;});
  const hb=hook.children[0].material;hb.emissive.setHex(e.id==='night'?0xff4d3d:0x000000);hb.emissiveIntensity=1.2;
  if(!hookGlow){hookGlow=addSprite(glowCanvas('rgba(255,180,160,1)','rgba(255,80,60,.5)'),hook,1.1,true);}hookGlow.visible=e.id==='night';}
export function applyGear(){const g=clientState.gear();CUR_ROD=RODS.find(r=>r.id===g.rod)||RODS[0];if(!clientState.rodOpen(CUR_ROD))CUR_ROD=RODS[0];
  rod.material.color.setHex(CUR_ROD.color);reel.material.color.setHex(CUR_ROD.wrap);applyEnv(ENVS.find(e=>e.id===g.env)||ENVS[0]);if(MENU)MENU.setRod(CUR_ROD);}
export function setHint(t,cls){const h=$('hint');h.textContent=t;h.className='hint'+(cls?' '+cls:'');}
export function updateHUD(){
  $('casts').textContent=G.casts;$('bk').textContent=G.caught;$('sc').textContent=G.score;
  $('puz').textContent='Puzzle '+(G.index+1)+' of 5';
  $('pips').innerHTML=[0,1,2,3,4].map(i=>'<i class="'+(G.results[i]?(G.results[i].ok?'ok':'no'):(i===G.index?'now':''))+'"></i>').join('');
  $('submit').disabled=!(G.state==='play'&&C.phase==='idle');
}
export async function loadPuzzle(i){
  G.state='loading';G.index=i;clearWorld();updateHUD();setHint("Loading today's puzzle...");
  let p;
  try{
    p=await getPuzzle(DAY,i);
  }catch(err){
    setHint("Couldn't load today's puzzle: "+err.message+" -- check the backend terminal, then retry.",'bad');
    G.state='menu';
    return;
  }
  G.puzzle=p;spawn(p,SPEED_MUL[i]);G.casts=p.solution+3+2*G.lurk+CUR_ROD.casts;G.caught=0;drawBadge(0);G.state='play';
  bus.emit('puzzle_loaded',{id:p.id});updateHUD();
  setHint(castTipSeen?'Catch every fish you can find. Bubbles by a rock mean something is hiding there.'
    :'Catch every fish you can find. Click or tap the water to cast your line -- bubbles by a rock mean something is hiding there.');
}
export function showOverlay(t,p,b){$('ovt').textContent=t;$('ovp').textContent=p;$('ovb').textContent=b;$('ov').hidden=false;$('ovb').focus();}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
export function ambient(){clearWorld();G.state='menu';drawBadge(0);}


/* ---------- menu/ : animated 3D main menu (fisherman in a boat, fish below) ---------- */
export function makeMenu(){
  const sc=new THREE.Scene();
  sc.background=new THREE.Color(0x9fe8e0);
  sc.fog=new THREE.Fog(0xbff3e8,45,130);
  const cam=new THREE.PerspectiveCamera(46,1,0.1,300);
  let aspect=1.6;
  sc.add(new THREE.HemisphereLight(0xffffff,0x4a86d6,1.0));
  const sunL=new THREE.DirectionalLight(0xfff0c8,0.9);sunL.position.set(-8,16,12);sc.add(sunL);
  const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,flatShading:true,roughness:0.85},o||{}));
  const D=new V(),Y=new V(0,1,0);
  function seg(m,a,b){D.subVectors(b,a);const L=D.length();m.position.copy(a).addScaledVector(D,0.5);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(Y,D.normalize());}
  function gradPlane(w,h,top,bot){
    const g=new THREE.PlaneGeometry(w,h,1,1),c=new Float32Array(12);
    [top,top,bot,bot].forEach((k,i)=>{c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b;});
    g.setAttribute('color',new THREE.BufferAttribute(c,3));
    return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,fog:false}));
  }
  const rnd=mulberry32(21);

  /* sky, sun, hills, forest, clouds */
  const sky=gradPlane(300,130,new THREE.Color(0x4fc3ea),new THREE.Color(0xd6f9ec));sky.position.set(0,32,-95);sc.add(sky);
  const sun=new THREE.Mesh(new THREE.SphereGeometry(4,16,12),new THREE.MeshBasicMaterial({color:0xfff2a0,fog:false}));sun.position.set(-34,26,-85);sc.add(sun);
  const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d');
  const gr=gx.createRadialGradient(64,64,4,64,64,64);gr.addColorStop(0,'rgba(255,244,170,.9)');gr.addColorStop(1,'rgba(255,244,170,0)');gx.fillStyle=gr;gx.fillRect(0,0,128,128);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(gc),fog:false,depthWrite:false}));glow.scale.set(34,34,1);glow.position.copy(sun.position);sc.add(glow);
  [[-50,-4,-80,18,0x56b36e],[-10,-6,-86,22,0x4aa365],[38,-5,-82,20,0x5bbd7a],[75,-6,-90,24,0x6fc9a5],[-85,-5,-90,24,0x6fc9a5]].forEach(([x,y,z,r,c])=>{
    const h=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat(c));h.scale.y=0.7;h.position.set(x,y,z);sc.add(h);});
  const land=new THREE.Mesh(new THREE.PlaneGeometry(300,50).rotateX(-Math.PI/2),mat(0x4cae5a));land.position.set(0,0.3,-55);sc.add(land);
  function pine(x,z,s){
    const g=new THREE.Group(),m1=mat(0x2f8f4a),m2=mat(0x3da35a);
    const t=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.25,1,6),mat(0x6b4423));t.position.y=0.5;g.add(t);
    [[2.0,1.8,1.4],[1.6,1.5,2.6],[1.1,1.2,3.6]].forEach(([r,h,y],i)=>{const c=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),i%2?m2:m1);c.position.y=y;g.add(c);});
    g.scale.setScalar(s);g.position.set(x,0.3,z);sc.add(g);
  }
  for(let i=0;i<70;i++)pine(-110+rnd()*220,-40-rnd()*30,1.3+rnd()*1.3);
  const clouds=[];
  for(let i=0;i<7;i++){
    const g=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:0xffffff});
    [[0,0,2.2],[2,-0.3,1.7],[-2,-0.4,1.6],[0.8,0.9,1.5]].forEach(([x,y,r])=>{const q=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),m);q.position.set(x,y,0);q.scale.y=0.7;g.add(q);});
    g.position.set(-80+i*28,12+rnd()*6,-50-rnd()*20);g.userData.sp=0.25+rnd()*0.3;sc.add(g);clouds.push(g);
  }

  /* lake surface + cross-section tank so we can see the fish below */
  const surfG=new THREE.PlaneGeometry(150,42,75,21).rotateX(-Math.PI/2);
  const surf=new THREE.Mesh(surfG,new THREE.MeshPhongMaterial({color:0x3a93f5,transparent:true,opacity:0.8,shininess:90,specular:0xcfeaff,depthWrite:false}));
  surf.position.set(0,0,-13);surf.renderOrder=1;sc.add(surf);
  const tank=new THREE.Mesh(new THREE.BoxGeometry(70,48,16),new THREE.MeshPhongMaterial({color:0x1c6bea,transparent:true,opacity:0.4,shininess:70,depthWrite:false}));
  tank.position.set(0,-24.03,0);tank.renderOrder=1;sc.add(tank);
  const wall=gradPlane(70,48,new THREE.Color(0x2f9bff),new THREE.Color(0x020a2a));wall.position.set(0,-24,-7.95);sc.add(wall);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(70,16).rotateX(-Math.PI/2),mat(0xe9cf8b));floor.position.set(0,-47,0);sc.add(floor);
  const weedsM=[];
  for(let i=0;i<14;i++){const h=1.6+rnd()*2.4,w=new THREE.Mesh(new THREE.ConeGeometry(0.16,h,5),mat(i%3?0x35b56a:0x7bd35a));w.position.set(-16+rnd()*40,-47+h/2,-6+rnd()*9);w.userData.ph=rnd()*6;sc.add(w);weedsM.push(w);}
  for(let i=0;i<6;i++){const r=new THREE.Mesh(new THREE.IcosahedronGeometry(0.6+rnd()*0.7,0),mat(i%2?0x8a7fb0:0x7a8a96));r.position.set(-14+rnd()*34,-46.8,-5+rnd()*8);sc.add(r);}
  [[3,0xff6f91],[7,0xffa94d],[-5,0xc77dff]].forEach(([x,c])=>{const k=new THREE.Mesh(new THREE.DodecahedronGeometry(0.7,0),mat(c));k.position.set(x,-46.4,-4);k.scale.y=1.4;sc.add(k);});

  /* boat */
  const boat=new THREE.Group();boat.position.set(2.0,0,0);sc.add(boat);
  {
    const sh=new THREE.Shape();sh.moveTo(-2.7,0.8);sh.quadraticCurveTo(-2.4,-0.4,-1.5,-0.7);sh.lineTo(1.6,-0.7);sh.quadraticCurveTo(2.6,-0.3,3.2,0.9);sh.lineTo(-2.7,0.8);
    const g=new THREE.ExtrudeGeometry(sh,{depth:1.7,bevelEnabled:true,bevelSize:0.07,bevelThickness:0.07,bevelSegments:1,curveSegments:8});g.translate(0,0,-0.85);
    boat.add(new THREE.Mesh(g,mat(0xa65f2c)));
    const rim=new THREE.Mesh(new THREE.BoxGeometry(5.9,0.13,1.98),mat(0xe0a866));rim.position.set(0.25,0.9,0);boat.add(rim);
    const st=new THREE.Mesh(new THREE.BoxGeometry(4.6,0.12,1.98),mat(0x2e6fd1));st.position.set(0.1,0.4,0);boat.add(st);
    const pl=new THREE.Mesh(new THREE.BoxGeometry(4.2,0.04,1.97),mat(0x6e3b19));pl.position.set(0.05,-0.12,0);boat.add(pl);
    const bench=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.14,1.5),mat(0xc98a4a));bench.position.set(-0.6,0.98,0);boat.add(bench);
    const bk=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.38,0.55,10),mat(0xc58a3d));bk.position.set(-2.0,1.2,0.1);boat.add(bk);
    const bkr=new THREE.Mesh(new THREE.TorusGeometry(0.45,0.05,6,12).rotateX(Math.PI/2),mat(0x8d5f22));bkr.position.set(-2.0,1.48,0.1);boat.add(bkr);
    [[-2.1,0.1,0.35],[-1.9,0.15,-0.2]].forEach(([x,z,r],i)=>{const f=makeFish(i?0xff8a3d:0x4cc9f0);f.scale.setScalar(0.42);f.position.set(x,1.7,z);f.rotation.z=Math.PI/2+r;boat.add(f);});
  }

  /* fisherman (original character: yellow raincoat, navy sou'wester, white moustache) */
  const man=new THREE.Group();man.position.set(-0.6,1.07,0);boat.add(man);
  {
    const coat=mat(0xf5c518),skin=mat(0xf1c9a0),navy=mat(0x1d3f8f),pants=mat(0x2b4b8c);
    const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.52,1.0,10),coat);torso.position.set(0.05,0.55,0);torso.rotation.z=-0.08;man.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.36,12,10),mat(0xf1c9a0));head.position.set(0.12,1.3,0);man.add(head);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(0.42,12,8,0,Math.PI*2,0,Math.PI/2),navy);dome.position.set(0.1,1.4,0);man.add(dome);
    const brim=new THREE.Mesh(new THREE.CylinderGeometry(0.66,0.66,0.05,18),navy);brim.position.set(0.12,1.4,0);brim.rotation.z=-0.1;man.add(brim);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(0.43,0.43,0.07,14),mat(0xffd23f));band.position.set(0.1,1.46,0);man.add(band);
    const nose=new THREE.Mesh(new THREE.SphereGeometry(0.08,8,6),mat(0xe6a981));nose.position.set(0.47,1.27,0);man.add(nose);
    [0.09,-0.09].forEach(z=>{const m=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,6),mat(0xeeeeee));m.position.set(0.44,1.17,z);m.scale.set(1.2,0.6,1);man.add(m);});
    [0.15,-0.15].forEach(z=>{const e=new THREE.Mesh(new THREE.SphereGeometry(0.045,6,5),new THREE.MeshBasicMaterial({color:0x151515}));e.position.set(0.43,1.34,z);man.add(e);});
    const mk=(r,m)=>new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,8),m);
    const A=new V(),B=new V();
    [0.42,-0.42].forEach(z=>{
      const hz=z>0?0.16:-0.04;
      const ua=mk(0.13,coat);seg(ua,A.set(0.05,0.95,z),B.set(0.5,0.7,z*1.1));man.add(ua);
      const fa=mk(0.11,coat);seg(fa,A.set(0.5,0.7,z*1.1),B.set(0.95,1.0,hz));man.add(fa);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(0.11,8,6),skin);hand.position.set(0.95,1.0,hz);man.add(hand);
    });
    [0.24,-0.24].forEach(z=>{
      const th=mk(0.16,pants);seg(th,A.set(0.05,0.15,z),B.set(0.85,0.5,z));man.add(th);
      const sh=mk(0.13,pants);seg(sh,A.set(0.85,0.5,z),B.set(1.3,-0.02,z));man.add(sh);
      const boot=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.24,0.3),mat(0x1d1d1f));boot.position.set(1.45,-0.08,z);man.add(boot);
    });
  }
  /* rod */
  const rodSegs=[];
  for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(0.055-(i+1)*0.004,0.055-i*0.004,1,6),new THREE.MeshStandardMaterial({color:0x2b1d12,roughness:0.6}));man.add(m);rodSegs.push(m);}
  const reel=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,0.16,10).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0xcfd8dc,metalness:0.5,roughness:0.3}));reel.position.set(0.85,0.85,0.2);man.add(reel);
  const P0=new V(0.95,1.0,0.12),P1=new V(2.3,1.75,0.12),P2=new V(4.0,2.7,0.12),A1=new V(),A2=new V();
  function bez(u,o){const w=1-u;o.set(w*w*P0.x+2*w*u*P1.x+u*u*P2.x,w*w*P0.y+2*w*u*P1.y+u*u*P2.y,0.12);return o;}

  /* bobber, hook, lines */
  const bobber=new THREE.Group();
  bobber.add(new THREE.Mesh(new THREE.SphereGeometry(0.22,10,8),new THREE.MeshStandardMaterial({color:0xff3b30,roughness:0.4})));
  { const cap=new THREE.Mesh(new THREE.SphereGeometry(0.15,8,6),new THREE.MeshStandardMaterial({color:0xffffff}));cap.position.y=-0.12;bobber.add(cap); }
  sc.add(bobber);
  const hookG=new THREE.Group();
  { const hk=new THREE.Mesh(new THREE.TorusGeometry(0.16,0.04,6,12,Math.PI*1.4),new THREE.MeshStandardMaterial({color:0xdfe6e9,metalness:0.6,roughness:0.3}));hk.position.y=-0.12;hookG.add(hk);
    const lure=new THREE.Mesh(new THREE.SphereGeometry(0.11,8,6),new THREE.MeshStandardMaterial({color:0xff7aa2}));lure.position.set(0.12,-0.26,0);hookG.add(lure); }
  sc.add(hookG);
  function mkLine(n){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffffff}));l.frustumCulled=false;sc.add(l);return l;}
  const lineA=mkLine(17),lineB=mkLine(2);

  /* fish */
  const cols=[0xff8a3d,0xffd23f,0x4cc9f0,0xf72585,0x80ed99,0xb5179e,0xff6b6b,0xffffff,0x9bf6ff,0xffadad];
  const fishes=[];
  for(let i=0;i<24;i++){const m=makeFish(cols[i%cols.length]);m.scale.setScalar(0.85+rnd()*0.4);sc.add(m);const deep=i>=10;
    fishes.push({m,cx:-10+rnd()*24,cz:deep?-6+rnd()*2.5:-4+rnd()*6,cy:deep?-9-rnd()*36:-1.8-rnd()*4.2,rx:3+rnd()*4,rz:deep?0.5:0.8+rnd()*1.4,sp:(0.25+rnd()*0.3)*(rnd()<0.5?-1:1),ph:rnd()*6.28,t:rnd()*30});}
  const nib=makeFish(0xffc414);nib.scale.setScalar(1.15);sc.add(nib);
  const bubM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.45}),bubs=[];
  for(let i=0;i<22;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(0.07+rnd()*0.08,6,5),bubM);b.position.set(-12+rnd()*30,-46+rnd()*46,-6+rnd()*11);b.userData.v=0.5+rnd()*0.7;sc.add(b);bubs.push(b);}
  const spl=[];
  for(let i=0;i<30;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(0.1,6,5),new THREE.MeshBasicMaterial({color:0xe9f7ff,transparent:true,opacity:0.9}));m.visible=false;sc.add(m);spl.push({m,v:new V(),life:0});}
  function splash(x,y,z){let k=0;for(const q of spl){if(q.life>0)continue;q.m.visible=true;q.m.position.set(x,y,z);q.v.set((Math.random()-0.5)*3.5,3+Math.random()*3,(Math.random()-0.5)*2);q.life=0.8;if(++k>=12)break;}}

  const BX=6.4,HY=-3.2,tipW=new V(),tmp=new V(),tmp2=new V(),hp=new V(),bp=new V(),fl={up:false,down:false};
  function orb(o,tt){o.set(BX+0.9*Math.cos(tt*1.5),-3.0+0.25*Math.sin(tt*2.3),0.5*Math.sin(tt*1.9));return o;}
  /* ===== home dockside: dock, numbered buoys on a rope, streak fish on the boat ===== */
  const dockM=new THREE.Group();sc.add(dockM);
  for(let i=0;i<10;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.16,2.2),mat(i%2?0x9a6a3a:0x8a5f34));p.position.set(-12+i*0.9,0.55,0.4);dockM.add(p);}
  [[-12.2,-0.6],[-12.2,1.4],[-7.6,-0.6],[-7.6,1.4],[-3.5,-0.6],[-3.5,1.4]].forEach(([x,z])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.16,3.4,7),mat(0x6b4423));p.position.set(x,-0.9,z);dockM.add(p);});
  const numTex={};
  function nTex(txt,hot){const k=txt+(hot?'h':'');if(numTex[k])return numTex[k];const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');
    x.fillStyle=hot?'#ffd23f':'#fff4dc';x.strokeStyle='#3a2410';x.lineWidth=6;x.beginPath();x.arc(48,48,38,0,7);x.fill();x.stroke();
    x.fillStyle='#2b170a';x.font='700 48px Fredoka, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,48,52);return numTex[k]=new THREE.CanvasTexture(c);}
  const hbuoys=[];
  for(let i=0;i<5;i++){const g=new THREE.Group(),x=-2.8+i*1.55;g.position.set(x,0,3.6);sc.add(g);
    const top=new THREE.Mesh(new THREE.SphereGeometry(0.34,12,10),mat(0xe8382b));top.scale.y=1.15;top.position.y=0.2;g.add(top);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.35,0.16,12),mat(0xffffff));band.position.y=0.2;g.add(band);
    const ant=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.5,5),mat(0x5a1208));ant.position.y=0.7;g.add(ant);
    const lab=new THREE.Sprite(new THREE.SpriteMaterial({map:nTex(String(i+1)),depthWrite:false}));lab.scale.setScalar(0.62);lab.position.y=1.25;g.add(lab);
    hbuoys.push({g,top,lab,x,ph:i*0.8,hot:false});}
  const ropeL=mkLine(5);ropeL.material.color.setHex(0xe5d3a0);
  function setBuoys(st){st.forEach((s,i)=>{const b=hbuoys[i];b.hot=s==='now';b.top.material.color.setHex(s==='done'?0x3fbf6a:0xe8382b);b.lab.material.map=nTex(s==='done'?'✓':String(i+1),b.hot);b.lab.material.needsUpdate=true;});}
  const bfish=[];
  { [-2.7,3.1].forEach(x=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.7,6),mat(0x6b4423));p.position.set(x,1.7,-0.78);boat.add(p);});
    const ln=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,5.8,4).rotateZ(Math.PI/2),mat(0xf1f7f5));ln.position.set(0.2,2.5,-0.78);boat.add(ln);
    for(let k=0;k<7;k++){const x=-2.2+k*0.78,h=new THREE.Group();h.position.set(x,2.5,-0.78);boat.add(h);
      const st=new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.01,0.3,4),mat(0xf1f7f5));st.position.y=-0.15;h.add(st);
      const f=makeFish(cols[k%cols.length]);f.scale.setScalar(0.32);f.rotation.z=-Math.PI/2;f.position.y=-0.55;f.visible=false;h.add(f);h.userData.f=f;bfish.push(h);} }
  /* ===== depth levels: surface (home) > gear locker 14 m > kelp forest 28 m (board) > sunken chest 45 m (profile) ===== */
  const LEVEL={home:0,gear:-14,board:-28,profile:-45},MAPX=18;
  let level='home',gview='rods',snapped=false,selIdx=0,envIdx=0;
  const camP=new V(),camL=new V(),tP=new V(),tL=new V();
  const C_SURF=new THREE.Color(0x9fe8e0),C_SURF_FOG=new THREE.Color(0xbff3e8),C_SHAL=new THREE.Color(0x1e7fd8),C_DEEP=new THREE.Color(0x03133a),tcol=new THREE.Color();
  const glowTex=new THREE.CanvasTexture(gc);
  /* light rays through the column */
  const rays=[];
  for(let i=0;i<8;i++){const m=new THREE.MeshBasicMaterial({color:0xcff6ff,transparent:true,opacity:0.06,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
    const r=new THREE.Mesh(new THREE.PlaneGeometry(1.2+rnd()*2.2,48),m);r.position.set(-16+i*4.5+rnd()*2,-24,-4.5+rnd()*2);r.rotation.z=0.22+rnd()*0.1;r.userData.ph=rnd()*6;sc.add(r);rays.push(r);}
  /* kelp forest rising from the floor to the leaderboard level */
  const kelps=[];
  for(let i=0;i<36;i++){
    const h=14+rnd()*12,n=7,m=mat(i%3?0x2f8f4a:0x6fbf3a),root=new THREE.Group(),parts=[];let prev=root;
    for(let s2=0;s2<n;s2++){const hold=new THREE.Group();hold.position.y=s2?h/n:0;prev.add(hold);
      const leaf=new THREE.Mesh(new THREE.BoxGeometry(0.42-s2*0.035,h/n,0.05),m);leaf.position.y=h/n/2;hold.add(leaf);parts.push(hold);prev=hold;}
    const side=rnd()<0.75;root.position.set(side?-17+rnd()*34:(rnd()<0.5?-12:12)+rnd()*3,-47,side?-6.5+rnd()*4:1+rnd()*3);
    root.userData={parts,ph:rnd()*6};sc.add(root);kelps.push(root);
  }
  /* ---- gear locker: rod rack ---- */
  const WHITE_GLOW=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,32);
    gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
  const rackLight=new THREE.PointLight(0xffffff,1.4,14,1.5);rackLight.position.set(0,LEVEL.gear+2,4);sc.add(rackLight);
  const SIL=new THREE.MeshBasicMaterial({color:0x031522}),METAL=new THREE.MeshStandardMaterial({color:0xdfe6e9,metalness:0.7,roughness:0.3});
  function rodModel(r,locked){
    const lit=c=>new THREE.MeshStandardMaterial({color:c,roughness:0.5,metalness:0,emissive:c,emissiveIntensity:0.3,fog:false});
    const g=new THREE.Group(),bm=locked?SIL:lit(r.color),wm=locked?SIL:lit(r.wrap),cm=locked?SIL:lit(r.wrap),gm=locked?SIL:METAL;
    const bl=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.15,3.3,10),bm);bl.position.y=0.65;g.add(bl);
    const ck=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,1.1,12),cm);ck.position.y=-1.55;g.add(ck);
    if(!locked){const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:WHITE_GLOW,color:r.color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.7,fog:false}));
      halo.scale.set(1.9,5.6,1);halo.material.opacity=0.95;halo.position.set(0,0.1,-0.45);g.add(halo);}
    const bt=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),wm);bt.position.y=-2.15;g.add(bt);
    const rl=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.16,16).rotateX(Math.PI/2),wm);rl.position.set(0.3,-0.85,0.05);g.add(rl);
    const rs=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.07,0.07),wm);rs.position.set(0.14,-0.85,0);g.add(rs);
    [0,0.8,1.5,2.05].forEach((y,i)=>{const gd=new THREE.Mesh(new THREE.TorusGeometry(0.08-i*0.012,0.016,6,12),gm);gd.position.set(0.11,y,0);g.add(gd);
      const w=new THREE.Mesh(new THREE.CylinderGeometry(0.06-i*0.008,0.06-i*0.008,0.1,10),wm);w.position.y=y;g.add(w);});
    const hit=new THREE.Mesh(new THREE.BoxGeometry(1.2,4.8,0.6),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=0.1;g.add(hit);
    return g;
  }
  function badgeTex(glyph){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
    const gr=x.createRadialGradient(64,64,10,64,64,64);gr.addColorStop(0,'rgba(255,210,63,.95)');gr.addColorStop(.5,'rgba(255,179,71,.45)');gr.addColorStop(1,'rgba(255,179,71,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
    x.fillStyle='#ffd23f';x.beginPath();x.arc(64,64,30,0,7);x.fill();x.lineWidth=4;x.strokeStyle='#3a2a00';x.stroke();
    x.fillStyle='#3a2a00';x.font='700 34px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(glyph,64,66);return new THREE.CanvasTexture(c);}
  const gearG=new THREE.Group();gearG.position.y=LEVEL.gear;sc.add(gearG);
  const rackG=new THREE.Group();gearG.add(rackG);const SP=1.7;
  const plank=new THREE.Mesh(new THREE.BoxGeometry(RODS.length*SP+1.4,0.45,0.5),mat(0x8a5a2b));plank.position.set((RODS.length-1)*SP/2,2.85,-0.4);rackG.add(plank);
  [-0.4,(RODS.length-1)*SP+0.4].forEach(x=>{const rope=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,12,5),mat(0xd8c48c));rope.position.set(x,9,-0.4);rackG.add(rope);});
  const selGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,depthWrite:false,transparent:true,opacity:0.55}));selGlow.scale.set(3.2,6.5,1);selGlow.position.set(0,0.3,-0.8);rackG.add(selGlow);
  let rodGs=[],rackKey='';
  function refresh(isOpen){
    const key=RODS.map(r=>isOpen(r)?1:0).join('');if(key===rackKey)return;rackKey=key;
    rodGs.forEach(g=>rackG.remove(g));
    rodGs=RODS.map((r,i)=>{const lk=!isOpen(r),g=rodModel(r,lk);g.position.set(i*SP,0.25,0);g.userData.ri=i;
      const peg=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.5,6).rotateX(Math.PI/2),METAL);peg.position.set(0,2.45,-0.1);g.add(peg);
      if(lk){const b=BADGES.find(x=>x.id===r.badge),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:badgeTex(b.g),depthWrite:false}));sp.position.set(0.6,0.7,0.35);sp.userData.badge=true;g.add(sp);}
      rackG.add(g);return g;});
  }
  /* ---- gear locker: hand-drawn island map on a stone pedestal ---- */
  const ISL=[[-2.4,-1.5],[2.3,-1.9],[-2.0,1.9],[2.3,1.7],[0.1,0.05]],MR=4.45;
  const mapG=new THREE.Group();mapG.position.set(MAPX,LEVEL.gear-0.4,0);sc.add(mapG);
  const ped=new THREE.Mesh(new THREE.CylinderGeometry(0.7,1.1,5,8),mat(0x7a8a96));ped.position.y=-3.6;mapG.add(ped);
  const mboard=new THREE.Group();mboard.rotation.x=0.85;mapG.add(mboard);
  mboard.add(new THREE.Mesh(new THREE.CylinderGeometry(4.65,4.65,0.25,40),mat(0x6b4423)));
  { const S2=1024,mc=document.createElement('canvas');mc.width=mc.height=S2;const x=mc.getContext('2d'),r2=mulberry32(5);
    x.fillStyle='#ead6a6';x.fillRect(0,0,S2,S2);
    for(let i=0;i<260;i++){x.fillStyle='rgba(120,80,30,'+(r2()*0.06)+')';x.beginPath();x.arc(r2()*S2,r2()*S2,10+r2()*60,0,7);x.fill();}
    x.strokeStyle='rgba(60,110,140,.2)';x.lineWidth=2;
    for(let yy=30;yy<S2;yy+=28){x.beginPath();for(let xx=0;xx<=S2;xx+=16)x.lineTo(xx,yy+Math.sin(xx*0.05+yy)*3);x.stroke();}
    const P=(a,b)=>[(a/MR+1)/2*S2,(b/MR+1)/2*S2];
    x.setLineDash([16,13]);x.strokeStyle='#8a3b1c';x.lineWidth=5;x.beginPath();ISL.forEach(([a,b],i)=>{const [px,py]=P(a,b);i?x.lineTo(px,py):x.moveTo(px,py);});x.stroke();x.setLineDash([]);
    ISL.forEach(([a,b],i)=>{const [px,py]=P(a,b),R0=92;x.beginPath();
      for(let k=0;k<=28;k++){const an=k/28*Math.PI*2,rr=R0*(0.88+0.16*Math.sin(an*3+i*2)+0.07*Math.sin(an*7+i));x.lineTo(px+Math.cos(an)*rr,py+Math.sin(an)*rr);}
      x.closePath();x.fillStyle='#d9c08a';x.fill();x.strokeStyle='#5a3a1a';x.lineWidth=4;x.stroke();
      x.font='900 38px Fredoka, Georgia, sans-serif';x.textAlign='center';x.lineJoin='round';
      x.lineWidth=9;x.strokeStyle='#f6e8c4';x.strokeText(ENVS[i].name,px,py+R0+50);
      x.fillStyle='#2b1608';x.fillText(ENVS[i].name,px,py+R0+50);});
    const cx=S2/2,cy=S2*0.13;x.fillStyle='#8a3b1c';x.beginPath();x.moveTo(cx,cy-55);x.lineTo(cx+14,cy);x.lineTo(cx,cy+55);x.lineTo(cx-14,cy);x.closePath();x.fill();
    x.fillStyle='#3b2412';x.font='700 34px Georgia,serif';x.textAlign='center';x.fillText('N',cx,cy-62);
    x.strokeStyle='#5a3a1a';x.lineWidth=16;x.beginPath();x.arc(S2/2,S2/2,S2/2-10,0,7);x.stroke();
    const face=new THREE.Mesh(new THREE.CircleGeometry(MR,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(mc),roughness:1}));face.position.y=0.13;mboard.add(face); }
  const islandGs=ENVS.map((e,i)=>{const g=new THREE.Group();g.position.set(ISL[i][0],0.13,ISL[i][1]);g.userData.ei=i;
    const base=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.68,0.28,7),mat(e.rock));base.position.y=0.14;g.add(base);
    const top=new THREE.Mesh(new THREE.ConeGeometry(0.42,0.65,6),mat(e.weed));top.position.y=0.6;g.add(top);
    if(e.id==='fjord'){const cap=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.28,6),mat(0xffffff));cap.position.y=0.82;g.add(cap);}
    if(e.id==='night'){const moon=new THREE.Mesh(new THREE.SphereGeometry(0.16,10,8),new THREE.MeshBasicMaterial({color:0xfff6c8}));moon.position.set(0.35,1.15,0);g.add(moon);}
    mboard.add(g);return g;});
  const flag=new THREE.Group();
  { const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1.1,6),mat(0x3b2412));pole.position.y=0.55;flag.add(pole);
    const cloth=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.3,0.03),mat(0xff3b30));cloth.position.set(0.27,0.95,0);flag.add(cloth); }
  mboard.add(flag);
  /* ---- profile: sunken chest + streak line ---- */
  const profG=new THREE.Group();profG.position.y=LEVEL.profile;sc.add(profG);
  const goldM=new THREE.MeshStandardMaterial({color:0xffc414,metalness:0.7,roughness:0.3,flatShading:true});
  const chest=new THREE.Group();chest.position.set(0,-1.45,0.9);profG.add(chest);
  chest.add(new THREE.Mesh(new THREE.BoxGeometry(2.2,1.1,1.3),mat(0x7a4a22)));
  [-0.8,0.8].forEach(x=>{const b=new THREE.Mesh(new THREE.BoxGeometry(0.16,1.14,1.34),goldM);b.position.x=x;chest.add(b);});
  const lidP=new THREE.Group();lidP.position.set(0,0.55,-0.65);lidP.rotation.x=-1.15;chest.add(lidP);
  { const lid=new THREE.Mesh(new THREE.CylinderGeometry(0.65,0.65,2.2,12,1,false,0,Math.PI),mat(0x8a5a2b));lid.rotation.z=Math.PI/2;lid.position.z=0.65;lidP.add(lid); }
  for(let i=0;i<9;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.17,0.05,10),goldM);c.position.set(-0.8+rnd()*1.6,0.5+rnd()*0.15,-0.4+rnd()*0.8);c.rotation.set(rnd(),0,rnd());chest.add(c);}
  const chestGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,depthWrite:false,transparent:true}));chestGlow.scale.set(3.4,3.4,1);chestGlow.position.y=0.9;chest.add(chestGlow);
  const anchor=new THREE.Group();anchor.position.set(-3.3,-1.6,1.2);anchor.rotation.z=0.5;profG.add(anchor);
  { const am=mat(0x55606a);const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,1.6,6),am);anchor.add(sh);
    const arc=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.08,6,12,Math.PI),am);arc.rotation.z=Math.PI;arc.position.y=-0.55;anchor.add(arc);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.18,0.05,6,10),am);ring.position.y=0.95;anchor.add(ring); }
  const sline=new THREE.Group();sline.position.set(0,0,-1.3);profG.add(sline);
  [-4.2,4.2].forEach(x=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.15,3.8,8),mat(0x6b4423));p.position.set(x,-0.1,0);sline.add(p);});
  { const ln=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,8.4,4).rotateZ(Math.PI/2),mat(0xf1f7f5));ln.position.y=1.6;sline.add(ln); }
  const sfish=[];
  for(let k=0;k<7;k++){const x=-3+k,hang=new THREE.Group();hang.position.set(x,1.6,0);sline.add(hang);
    const st=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.5,4),mat(0xf1f7f5));st.position.y=-0.25;hang.add(st);
    const hk=new THREE.Mesh(new THREE.TorusGeometry(0.1,0.025,6,10,Math.PI*1.4),METAL);hk.position.y=-0.6;hang.add(hk);
    const f=makeFish(cols[k%cols.length]);f.scale.setScalar(0.5);f.rotation.z=-Math.PI/2;f.position.y=-1.05;f.visible=false;hang.add(f);
    hang.userData.f=f;sfish.push(hang);}
  function setStreak(n){[...sfish,...bfish].forEach((h,k,arr)=>{const i=k%7;h.userData.f.visible=i<Math.min(n,7);});}
  /* ---- transition bubbles ---- */
  const tb=[];
  for(let i=0;i<40;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(0.08+rnd()*0.12,6,5),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.6}));m.visible=false;sc.add(m);tb.push({m,v:0,life:0});}
  function burst(ya,yb,x){const lo=Math.min(ya,yb),span=Math.abs(ya-yb)+2;
    tb.forEach(q=>{q.m.visible=true;q.m.position.set(x-7+Math.random()*14,lo-1+Math.random()*span,1+Math.random()*6);q.v=2+Math.random()*3;q.life=1.4+Math.random()*1.2;});}
  function goto(name){const n=LEVEL[name]!==undefined?name:'home';if(n===level)return;const y0=LEVEL[level],y1=LEVEL[n];level=n;
    if(snapped)burst(Math.min(y0,-1),Math.min(y1,-1),0);}
  const rcast=new THREE.Raycaster(),nd=new THREE.Vector2();
  function pick(cx,cy){nd.set(cx/window.innerWidth*2-1,-cy/window.innerHeight*2+1);rcast.setFromCamera(nd,cam);
    const hits=rcast.intersectObjects(gview==='map'?islandGs:rodGs,true);
    for(const h of hits){let o=h.object;while(o){if(o.userData.ri!==undefined)return{type:'rod',i:o.userData.ri};if(o.userData.ei!==undefined)return{type:'env',i:o.userData.ei};o=o.parent;}}
    return null;}
  function deepUpdate(dt,t){
    const k=Math.max(1,Math.min(2.4,1.25/aspect));
    if(level==='home'){tP.set(2.8+Math.sin(t*0.15)*1.4,1.5*k+0.2,15.5*k);tL.set(1.6+1.6/k,-1.4-2.6*(k-1),0);}
    else{const F=LEVEL[level],X=(level==='gear'&&gview==='map')?MAPX:0;tP.set(X+Math.sin(t*0.2)*0.5,F+1+0.3*(k-1),9.5*k);tL.set(X,F-1.6*k+0.4,0);}
    if(!snapped){camP.copy(tP);camL.copy(tL);snapped=true;}
    const a=1-Math.exp(-dt*2.4);camP.lerp(tP,a);camL.lerp(tL,a);cam.position.copy(camP);cam.lookAt(camL);
    if(camP.y>0.2){sc.background.copy(C_SURF);sc.fog.color.copy(C_SURF_FOG);sc.fog.near=45;sc.fog.far=130;}
    else{const d=Math.min(1,-camP.y/45);tcol.copy(C_SHAL).lerp(C_DEEP,d);sc.background.copy(tcol);sc.fog.color.copy(tcol);sc.fog.near=6;sc.fog.far=44-10*d;}
    tank.material.opacity=camP.y>0.2?0.4:0.12;
    rays.forEach(r=>{r.material.opacity=0.045+0.03*Math.sin(t*0.7+r.userData.ph);});
    kelps.forEach(g=>{const u=g.userData;u.parts.forEach((p,i)=>{p.rotation.z=Math.sin(t*0.8+u.ph+i*0.5)*0.07;p.rotation.x=Math.cos(t*0.6+u.ph+i*0.4)*0.04;});});
    rackG.position.x+=(-selIdx*SP-rackG.position.x)*Math.min(1,a*1.6);
    rodGs.forEach((g,i)=>{const on=i===selIdx,s=on?1.15:0.92;g.scale.setScalar(g.scale.x+(s-g.scale.x)*Math.min(1,a*2));g.rotation.y=on?Math.sin(t*0.9)*0.5:g.rotation.y*0.9;
      g.children.forEach(c=>{if(c.userData.badge){const p=0.85+0.15*Math.sin(t*3+i);c.scale.set(p,p,1);}});});
    selGlow.position.x=selIdx*SP;selGlow.material.opacity=0.45+0.12*Math.sin(t*2);
    islandGs.forEach((g,i)=>{const s=i===envIdx?1.25:1;g.scale.setScalar(g.scale.x+(s-g.scale.x)*Math.min(1,a*2));g.position.y=0.13+(i===envIdx?0.08+0.05*Math.sin(t*2):0);});
    const isl=islandGs[envIdx];flag.position.set(isl.position.x+0.25,isl.position.y+0.7,isl.position.z);flag.rotation.y=Math.sin(t*1.5)*0.3;
    mboard.rotation.z=Math.sin(t*0.4)*0.03;
    sfish.forEach((h,k)=>{h.rotation.z=Math.sin(t*1.1+k*0.7)*0.12;h.userData.f.rotation.x=Math.sin(t*1.7+k)*0.4;});
    chestGlow.material.opacity=0.6+0.25*Math.sin(t*1.8);
    hbuoys.forEach((b,i)=>{b.g.position.y=Math.sin(t*1.5+b.ph)*0.08-0.05;b.g.rotation.z=Math.sin(t*1.2+b.ph)*0.12;const s=b.hot?0.62+0.1*Math.sin(t*4):0.55;b.lab.scale.setScalar(s);
      ropeL.geometry.attributes.position.setXYZ(i,b.x,b.g.position.y+0.1,3.6);});ropeL.geometry.attributes.position.needsUpdate=true;
    bfish.forEach((h,k)=>{h.rotation.z=Math.sin(t*1.3+k*0.7)*0.12;});
    tb.forEach(q=>{if(q.life<=0)return;q.life-=dt;q.m.position.y+=q.v*dt;q.m.position.x+=Math.sin(t*3+q.m.position.y)*0.01;q.m.material.opacity=Math.max(0,Math.min(0.6,q.life*0.5));if(q.life<=0)q.m.visible=false;});
  }
  function update(dt,t){
    const p=surfG.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,0.13*Math.sin(x*0.32+t*1.3)*Math.cos(z*0.28+t*0.8)+0.05*Math.sin(x*0.9+t*2.1));}
    p.needsUpdate=true;surfG.computeVertexNormals();
    const T=t%9;
    const b=(T>4.2&&T<5.4)?Math.sin((T-4.2)/1.2*Math.PI):0;
    const ju=(T>=5.4&&T<6.5)?(T-5.4)/1.1:-1;
    const rc=(T>=6.5&&T<7.4)?(T-6.5)/0.9:-1;
    if(T<1){fl.up=false;fl.down=false;}
    boat.position.y=0.04+Math.sin(t*1.3)*0.1;boat.rotation.z=Math.sin(t*1.1)*0.035;boat.rotation.x=Math.sin(t*0.9)*0.02;
    man.rotation.z=-0.05-0.14*b;man.position.y=1.07+Math.sin(t*2)*0.012;
    const bend=ju>=0?0.6*(1-ju):b*(1+0.25*Math.sin(t*38))+Math.sin(t*1.7)*0.04;
    P2.set(4.0,2.7-bend*0.9,0.12);P1.set(2.3,1.75-bend*0.45,0.12);
    for(let i=0;i<10;i++){bez(i/10,A1);bez((i+1)/10,A2);seg(rodSegs[i],A1,A2);}
    boat.updateMatrixWorld(true);tipW.copy(P2);man.localToWorld(tipW);

    bp.set(BX,0.06+Math.sin(t*3)*0.04-b*0.35,0);hp.set(BX,HY+b*0.3,0);
    let face=0,pitch=0;
    if(ju>=0){
      const u=ju,fx=BX-2.2*u,fy=-3.0+24*u*(1-u),fvy=24*(1-2*u);
      nib.position.set(fx,fy,0);face=Math.PI;pitch=Math.atan2(fvy,2.2);
      hp.set(fx,fy,0);bp.set(fx,fy+0.5,0);
      if(fy>0&&u<0.5&&!fl.up){fl.up=true;splash(fx,0.1,0);}
      if(fy<0&&u>0.5&&!fl.down){fl.down=true;splash(fx,0.1,0);}
    }else if(rc>=0){
      const f0x=BX-2.2,f0y=-3.0;orb(tmp,t);
      nib.position.set(f0x+(tmp.x-f0x)*rc,f0y+(tmp.y-f0y)*rc,tmp.z*rc);
      face=Math.atan2(-tmp.z,tmp.x-f0x);
      hp.set(f0x+(BX-f0x)*rc,f0y+(HY-f0y)*rc,0);bp.set(f0x+(BX-f0x)*rc,f0y+0.5+(0.06-f0y-0.5)*rc,0);
    }else{
      const s=Math.max(0,Math.min(1,(T-4.0)/0.6));
      orb(tmp,t);orb(tmp2,t+0.05);
      nib.position.set(tmp.x+(hp.x-0.25-tmp.x)*s,tmp.y+(hp.y-tmp.y)*s,tmp.z*(1-s));
      face=Math.atan2(-(tmp2.z-tmp.z),tmp2.x-tmp.x);
    }
    nib.rotation.set(0,face,pitch);nib.userData.tail.rotation.y=Math.sin(t*(ju>=0?22:7))*0.6;
    bobber.position.copy(bp);hookG.position.copy(hp);

    const a=lineA.geometry.attributes.position;
    for(let i=0;i<=16;i++){const u=i/16;tmp.lerpVectors(tipW,bp,u);tmp.y-=0.7*Math.sin(Math.PI*u)*(ju>=0?0.2:1);a.setXYZ(i,tmp.x,tmp.y,tmp.z);}a.needsUpdate=true;
    const bq=lineB.geometry.attributes.position;bq.setXYZ(0,bp.x,bp.y,bp.z);bq.setXYZ(1,hp.x,hp.y,hp.z);bq.needsUpdate=true;

    fishes.forEach(f=>{
      f.t+=dt;const x=f.cx+f.rx*Math.cos(f.t*f.sp+f.ph),z=f.cz+f.rz*Math.sin(f.t*f.sp*1.31+f.ph*1.7);
      const t2=f.t+0.05,x2=f.cx+f.rx*Math.cos(t2*f.sp+f.ph),z2=f.cz+f.rz*Math.sin(t2*f.sp*1.31+f.ph*1.7);
      f.m.position.set(x,f.cy+0.35*Math.sin(f.t*0.9+f.ph),z);f.m.rotation.y=Math.atan2(-(z2-z),x2-x);
      f.m.userData.tail.rotation.y=Math.sin(t*6+f.ph)*0.5;
    });
    bubs.forEach(q=>{q.position.y+=q.userData.v*dt;q.position.x+=Math.sin(t+q.position.y)*0.002;if(q.position.y>-0.15){q.position.y=-46;}});
    clouds.forEach(c=>{c.position.x+=c.userData.sp*dt;if(c.position.x>95)c.position.x=-95;});
    weedsM.forEach(w=>{w.rotation.z=Math.sin(t*1.2+w.userData.ph)*0.15;});
    spl.forEach(q=>{if(q.life<=0)return;q.life-=dt;q.v.y-=12*dt;q.m.position.addScaledVector(q.v,dt);q.m.material.opacity=Math.max(0,q.life);if(q.life<=0)q.m.visible=false;});

    deepUpdate(dt,t);
  }
  function resize(a){aspect=a;cam.aspect=a;cam.updateProjectionMatrix();}
  function setRod(r){rodSegs.forEach(m=>m.material.color.setHex(r.color));reel.material.color.setHex(r.wrap);}
  return{sc,cam,update,resize,setRod,goto,setStreak,setBuoys,depth:()=>Math.max(0,Math.round(-camP.y)),
    gear:{refresh,select:i=>{selIdx=i;},view:v=>{gview=v;},env:i=>{envIdx=i;},pick}};
}

/* ---------- main loop ---------- */
let last=performance.now(),lastDepth=-1;
function frame(now){
  const dt=Math.min((now-last)/1000,0.05);last=now;G.t+=dt;
  if(G.state==='menu'){MENU.update(dt,G.t);renderer.render(MENU.sc,MENU.cam);if(curScreen){const d=MENU.depth();if(d!==lastDepth){lastDepth=d;$('depth').textContent=d+' m';}}requestAnimationFrame(frame);return;}
  updateWater(G.t,dt);stepFish(dt);stepCast(dt);updateParts(dt);updateBubbles(dt);updateDecor(dt);updateDetails(dt);updateLandmarks(dt);updateAngler(dt);ring.material.color.setHex(C.lure?0xff6b6b:0xffb347);
  weeds.forEach(b=>{b.rotation.z=Math.sin(G.t*1.1+b.userData.ph)*0.12;b.rotation.x=Math.cos(G.t*0.9+b.userData.ph)*0.08;});
  ring.visible=G.state==='play'&&C.phase==='idle';ring.position.set(aim.x,0.06,aim.z);ring.scale.setScalar(1+0.08*Math.sin(G.t*5));
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
MENU=makeMenu();MENU.resize(window.innerWidth/window.innerHeight);applyGear();
window.__game={G,C,aim,doCast};
export function initWorldDone(){ /* world.js has finished its own setup by the time this module is evaluated */ }