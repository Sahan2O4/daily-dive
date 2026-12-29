import * as THREE from 'three';
import { bus } from '../core/eventBus.js';
import { $, el } from './dom.js';
import { hash } from '../utils/rng.js';
import { clientState } from '../state/clientState.js';
import { BADGES, RODS, ENVS } from '../world/gameData.js';
import { DAY, addDays } from '../utils/day.js';
import { showGoogle } from './googleLogin.js';
import { drawSpotCards } from './spotCards.js';
import { avatarSvg, sardine } from './tin.js';
import { medal, progress } from './badgeArt.js';
import {
  G, C, MENU, applyGear, ambient, setHint, updateHUD, loadPuzzle,
  CUR_ROD, aim, doCast, canvas, camera, setCurScreen, getCurScreen, V, showOverlay, aimHeight
} from '../world/world.js';

function curScreenIs(n){ return getCurScreen()===n; }
let boardModeAt = 'today';

/* ---------- screens/ : login, home, summary, leaderboard, profile ---------- */
const SCREENS=['login','home','summary','board','profile','gear','spot'];
let boardMode='today';
// boardModeAt mirrors boardMode so a slow leaderboard fetch never paints the wrong tab
const syncBoardModeAt=()=>{boardModeAt=boardMode;};
function show(name){
  setCurScreen(name);$('scr').hidden=!name;$('scr').classList.add('clear');$('scr').dataset.at=name||'';
  if(name){MENU.goto({gear:'gear',spot:'gear',board:'board',profile:'profile'}[name]||'home');MENU.gear.view(name==='spot'?'spots':'rods');}
  SCREENS.forEach(n=>{$('s-'+n).hidden=(n!==name);});
  $('nav').hidden=!(name==='home'||name==='board'||name==='profile'||name==='gear');
  document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===name?'page':'false'));
  document.querySelector('.hud').hidden=!!name;
  if(name==='login')showGoogle(()=>{gearPreview=null;$('lerr').textContent='';$('pw').value='';goHome();});
  if(name==='home')renderHome();if(name==='board')renderBoard();if(name==='profile')renderProfile();if(name==='gear')renderGear();if(name==='spot')renderSpot();
}
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
function avatar(name,cls){const s=el('span',cls||'av');s.innerHTML=avatarSvg(hash(name));return s;}   // drawn only from numbers, never from the name itself
function renderHome(){
  const u=clientState.current();if(!u)return show('login');
  const t=u.days[DAY],sk=clientState.streakNow(u);
  $('hi').textContent=u.name;$('h-av').replaceChildren(avatar(u.name));
  $('h-badges').textContent=Object.keys(u.badges).length+' of '+BADGES.length+' badges';
  $('h-today').textContent=t?plural(t.score,'point')+' today':'Three puzzles are waiting';
  $('h-note').textContent=t?'You got '+t.correct+' of 3 right. New puzzles arrive tomorrow. Until then you can practise, but it won’t be saved.':'Everyone gets the same three today, and you can only dive once.';
  fishLine($('h-line'),sk);$('h-sl').textContent=sk?plural(sk,'day')+' in a row':'Dive today to start a streak';
  MENU.setStreak(sk);MENU.setBuoys([0,1,2].map(k=>t?'done':(k===0?'now':'')));
  {const g=clientState.gear(),r=RODS.find(x=>x.id===g.rod)||RODS[0];$('h-gear').textContent='Fishing with the '+r.name;}
  $('start-l').textContent=t?'Practise':'Start dive';
}
/* streak: seven fish, one for each day in a row */
function fishLine(box,n){box.innerHTML=Array.from({length:7},(_,k)=>'<svg class="'+(k<n?'on':'')+'" viewBox="-15 -48 30 96">'+sardine(k<n?'#ff7a45':'#c3d3e2')+'</svg>').join('');}
let lastBoardRows=[];
function renderBoard(){
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===boardMode)));
  clientState.board(boardMode).then(rows=>{lastBoardRows=rows;if(curScreenIs('board')&&boardModeAt===boardMode)paintBoard(rows);});
  paintBoard(lastBoardRows);
}
function paintBoard(rows){
  const pod=$('podium'),list=$('rows');pod.innerHTML='';list.innerHTML='';
  const u=clientState.current(),nm=r=>r.you?r.name+' (you)':r.name;
  pod.hidden=!rows.length;
  [1,0,2].forEach(idx=>{const r=rows[idx];if(!r)return;
    const c=el('div','pod p'+(idx+1)+(r.you?' you':''));
    c.append(avatar(r.name),el('b','nm',nm(r)),el('span','pts',String(r.score)),el('div','step',String(idx+1)));pod.appendChild(c);});
  rows.slice(3).forEach((r,k)=>{const li=el('li',r.you?'you':'');
    li.append(el('span','rk',String(k+4)),avatar(r.name),el('span','nm',nm(r)),el('b','',String(r.score)));list.appendChild(li);});
  const played=u&&u.days[DAY];
  $('b-note').textContent=!rows.length?'Nobody has finished today’s dive yet. Be the first on the board.'
    :boardMode==='today'&&!played?'Finish today’s dive to get your name on this list.'
    :rows.length<4?'There is room for more players here. Invite a friend.':'';
  $('b-note').hidden=!$('b-note').textContent;
}
function renderProfile(){
  const u=clientState.current();if(!u)return show('login');
  const sk=clientState.streakNow(u);MENU.setStreak(sk);
  $('p-av').replaceChildren(avatar(u.name));$('p-name').textContent=u.name;
  $('p-streak').textContent=sk;$('p-streakl').textContent=sk===1?'day in a row':'days in a row';fishLine($('p-line'),sk);
  $('p-best').textContent=u.best?'Longest streak: '+plural(u.best,'day'):'Finish a dive to start your first streak.';
  $('p-total').textContent=u.total;$('p-played').textContent=u.played;$('p-playedl').textContent=u.played===1?'dive':'dives';
  const acc=u.puzzles?Math.round(100*u.correct/u.puzzles):0;$('p-acc').textContent=acc+'%';$('p-ring').style.strokeDasharray=acc+' 100';
  $('p-bcount').textContent=Object.keys(u.badges).length+' of '+BADGES.length;
  $('p-badges').replaceChildren(...BADGES.map(b=>{const on=!!u.badges[b.id],li=el('li',on?'on':''),m=el('div','m'),p=!on&&progress(b.id,u);
    m.innerHTML=medal(b.id,on);li.append(m,el('b','',b.name),el('small','',b.desc));
    if(p){const bar=el('div','bar'),fill=el('i');fill.style.width=100*p[0]/p[1]+'%';bar.append(fill);li.append(bar,el('span','prog',p[0]+' of '+p[1]));}
    return li;}));
  $('p-daynote').textContent='Server date: '+DAY+'. For testing only.';
}
/* gear locker: rod rack + island map, both live in the 3D world */
let gearView='rods',gearPreview=null;const dotPrev={spot:-1};
/* three stats, five segments each */
function setGauges(r){
  const rows=[['Hook reach',1+Math.round(r.bite/0.05),r.bite?'+'+Math.round(r.bite*100)+'%':'Normal'],['Reel speed',1+Math.round((1-r.reel)/0.0625),r.reel<1?'+'+Math.round((1/r.reel-1)*100)+'%':'Normal'],['Extra casts',1+r.casts*2,r.casts?'+'+r.casts:'None']];
  $('g-gauges').replaceChildren(...rows.map(([n,v,t])=>{const d=el('div','gauge'),s=el('div','seg5');for(let i=0;i<5;i++)s.appendChild(el('i',i<v?'on':''));d.append(el('span','',n),s,el('b','',t));return d;}));
}
const hex=n=>'#'+n.toString(16).padStart(6,'0');
function rodStrip(sel,u,equipped){
  $('g-dots').replaceChildren(...RODS.map((r,k)=>{const open=clientState.rodOpen(r,u),b=el('button','rodth'+(k===sel?' sel':'')+(open?'':' shut')+(r.id===equipped?' eq':''));b.type='button';
    b.setAttribute('aria-label',r.name+(open?'':', locked'));b.setAttribute('aria-pressed',String(k===sel));
    b.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 40 39 7" stroke="'+hex(r.color)+'" stroke-width="5" stroke-linecap="round"/><path d="M9 40l8-9" stroke="'+hex(r.wrap)+'" stroke-width="8" stroke-linecap="round"/><path d="M39 7q3 12-1 21" fill="none" stroke="#0d2746" stroke-width="1.6"/><circle cx="38" cy="31" r="3.4" fill="#ef4a34"/><circle cx="21" cy="33" r="5" fill="#e6eef5" stroke="#0d2746" stroke-width="2"/></svg>'+(open?'':'<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor"/></svg>');
    b.addEventListener('click',()=>pickRod(k));return b;}));
  const t=$('g-dots').children[sel];if(t)$('g-dots').scrollLeft=t.offsetLeft-$('g-dots').clientWidth/2+t.offsetWidth/2;
}
function renderGear(){
  const u=clientState.current();if(!u)return show('login');
  const g=clientState.gear();if(!gearPreview)gearPreview=g.rod;
  MENU.gear.refresh(r=>clientState.rodOpen(r,u));MENU.gear.view(gearView);
  const i=Math.max(0,RODS.findIndex(r=>r.id===gearPreview)),pr=RODS[i],open=clientState.rodOpen(pr,u),equipped=pr.id===g.rod;
  MENU.gear.select(i);$('g-name').textContent=pr.name;setGauges(pr);rodStrip(i,u,g.rod);
  const bd=BADGES.find(b=>b.id===pr.badge);
  $('g-desc').textContent=open?pr.perk:'Locked. Earn the '+bd.name+' badge: '+bd.desc.charAt(0).toLowerCase()+bd.desc.slice(1);
  const eq=$('g-equip');eq.disabled=!open||equipped;eq.textContent=equipped?'Equipped':open?'Equip':'Locked';
  $('g-count').textContent=RODS.filter(r=>clientState.rodOpen(r,u)).length+' of '+RODS.length+' rods unlocked';
}
let spotSwiped=false; // a swipe ends with a click on a card; ignore that click
function renderSpot(){
  if(!clientState.current())return show('login');
  const g=clientState.gear(),i=Math.max(0,ENVS.findIndex(e=>e.id===g.env)),e=ENVS[i];
  MENU.gear.view('spots');drawSpotCards(i,k=>{if(!spotSwiped)pickSpot(k);});
  $('s-name').textContent=e.name;$('s-desc').textContent=e.desc;
  const dots=$('s-dots'),prev=dotPrev.spot;dots.innerHTML='';
  ENVS.forEach((x,k)=>dots.appendChild(el('span','dot'+(k===i?' on':'')+(k===prev&&prev!==i?' pop':''))));dotPrev.spot=i;
  $('s-go').textContent=clientState.hasPlayed(DAY)?'Practise here':'Dive here';
}
function pickSpot(i){const e=ENVS[i];if(e.id!==clientState.gear().env){clientState.setGear({env:e.id});bus.emit('spot_chosen',{env:e.id});}renderSpot();}
function spotStep(d){const i=ENVS.findIndex(e=>e.id===clientState.gear().env);pickSpot((i+d+ENVS.length)%ENVS.length);}
function pickRod(i){const r=RODS[i];gearPreview=r.id;renderGear();} // browsing only previews -- equip is explicit now
function equipPreviewedRod(){
  const r=RODS.find(x=>x.id===gearPreview);if(!r)return;
  if(clientState.rodOpen(r)&&r.id!==clientState.gear().rod){clientState.setGear({rod:r.id});bus.emit('gear_changed',{rod:r.id});applyGear();}
  renderGear();
}
function gearStep(d){const i=RODS.findIndex(r=>r.id===gearPreview);pickRod((i+d+RODS.length)%RODS.length);}
function renderSummary(info){
  $('sum-title').textContent=info.practice?'Practice complete':info.correct===3?'Perfect dive!':'Dive complete';
  $('sum-score').textContent=info.score;
  $('sum-line').textContent=info.correct+' of 3 puzzles right. '+(info.practice?'Practice runs aren’t saved.':info.streak?'You are on a '+info.streak+'-day streak.':'This dive could not be saved.');
  const f=$('sum-fresh');f.replaceChildren();
  info.fresh.forEach(b=>{const d=el('div'),m=el('span','m');m.innerHTML=medal(b.id,true);const t=el('span');t.append(el('b','','New badge: '+b.name),el('small','',b.desc));d.append(m,t);f.appendChild(d);});
  (info.rods||[]).forEach(r=>{const d=el('div'),t=el('span');t.append(el('b','','New rod: '+r.name),el('small','',r.perk+' Find it in Gear.'));d.append(t);f.appendChild(d);});
}
function goHome(){ambient();show('home');}
function startDive(){
  G.score=0;G.results=[];G.answers=[];G.spareCasts=0;G.junkHooked=0;G.neverMiss=false;G.practice=clientState.hasPlayed(DAY);
  applyGear();show(null);bus.emit('dive_started',{practice:G.practice,rod:CUR_ROD.id,env:clientState.gear().env});loadPuzzle(0);
}
async function finishDay(){
  const correct=G.results.filter(r=>r&&r.ok).length,info={score:G.score,correct,practice:G.practice,streak:null,fresh:[]};
  if(!G.practice){
    setHint('Saving your dive...');
    try{
      const g=clientState.gear();
      const r=await clientState.record(DAY,{answers:G.answers,spareCasts:G.spareCasts,junkWasted:G.junkHooked,neverMiss:G.neverMiss,envId:g.env,rodId:CUR_ROD.id});
      info.score=r.score;info.correct=r.correct;info.streak=r.streak;info.fresh=r.fresh;info.rods=r.rods;
      r.rods.forEach(x=>bus.emit('rod_unlocked',{rod:x.id}));bus.emit('streak_updated',{streak:r.streak});r.fresh.forEach(b=>bus.emit('badge_unlocked',{badge:b.id}));
    }catch(err){setHint(err.message,'bad');}
  }
  bus.emit('dive_finished',info);
  ambient();renderSummary(info);show('summary');
}

$('lf').addEventListener('submit',async e=>{
  e.preventDefault();
  try{await clientState.login($('u').value,$('pw').value);}
  catch(err){$('lerr').textContent=err.message;return;}
  $('lerr').textContent='';$('pw').value='';goHome();
});
$('lf').addEventListener('submit',()=>{gearPreview=null;});
$('reg').addEventListener('click',async ()=>{gearPreview=null;
  try{await clientState.register($('u').value,$('pw').value);}
  catch(err){$('lerr').textContent=err.message;return;}
  $('lerr').textContent='';$('pw').value='';goHome();
});
{ const T=$('start'),whl=$('tl-wheel');let rot=0,drag=false,moved=false,busy=false,startAng=0,startRot=0;
  const setR=r=>{rot=r;whl.setAttribute('transform','rotate('+r.toFixed(1)+' 100 100)');};
  const angAt=e=>{const r=T.querySelector('svg').getBoundingClientRect(),cx=r.left+r.width*0.5,cy=r.top+r.height*0.5;
    return Math.atan2(e.clientX-cx,cy-e.clientY)*180/Math.PI;};
  function tween(to,ms,done){const from=rot,t0=performance.now();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){setR(to);if(done)done();return;}
    (function f(now){const u=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-u,3);setR(from+(to-from)*e);if(u<1)requestAnimationFrame(f);else if(done)done();})(t0);}
  function fire(){if(busy)return;busy=true;const from=rot;
    tween(from+360,420,()=>{setR(0);T.classList.add('ring');bus.emit('telegraph_rung',{order:'dive'});
      setTimeout(()=>{T.classList.remove('ring');show('spot');busy=false;},300);});}
  T.addEventListener('pointerdown',e=>{if(busy)return;drag=true;moved=false;startAng=angAt(e);startRot=rot;try{T.setPointerCapture(e.pointerId);}catch(_){}});
  T.addEventListener('pointermove',e=>{if(!drag)return;const a=angAt(e),d=a-startAng;if(Math.abs(d)>4)moved=true;if(moved)setR(startRot+d);});
  T.addEventListener('pointerup',()=>{if(!drag)return;drag=false;if(!moved||Math.abs(rot-startRot)>50)fire();else tween(startRot,300);});
  T.addEventListener('pointercancel',()=>{drag=false;tween(startRot,300);});
  T.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fire();}}); }
$('g-prev').addEventListener('click',()=>gearStep(-1));$('g-next').addEventListener('click',()=>gearStep(1));
$('g-equip').addEventListener('click',equipPreviewedRod);
document.querySelectorAll('[data-to]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.to)));
{ let hx=null;const hit=$('hit');
  hit.addEventListener('pointerdown',e=>{hx=e.clientX;});
  hit.addEventListener('pointercancel',()=>{hx=null;});
  hit.addEventListener('pointerup',e=>{if(hx===null)return;const dx=e.clientX-hx;hx=null;
    if(Math.abs(dx)>40){gearStep(dx<0?1:-1);return;}
    const p=MENU.gear.pick(e.clientX,e.clientY);if(!p)return;if(p.type==='rod')pickRod(p.i);});
  let hx2=null;const hit2=$('hit2');
  hit2.addEventListener('pointerdown',e=>{hx2=e.clientX;spotSwiped=false;});hit2.addEventListener('pointercancel',()=>{hx2=null;});
  hit2.addEventListener('pointerup',e=>{if(hx2===null)return;const dx=e.clientX-hx2;hx2=null;
    if(Math.abs(dx)>40){spotSwiped=true;spotStep(dx<0?1:-1);}});
  $('s-prev').addEventListener('click',()=>spotStep(-1));$('s-next').addEventListener('click',()=>spotStep(1));
  $('s-go').addEventListener('click',startDive);$('s-back').addEventListener('click',()=>show('home'));
  document.addEventListener('keydown',e=>{if(getCurScreen()==='spot'){if(e.key==='ArrowLeft')spotStep(-1);if(e.key==='ArrowRight')spotStep(1);if(e.key==='Enter'&&e.target.tagName!=='BUTTON')startDive();return;}
    if(getCurScreen()!=='gear')return;if(e.key==='ArrowLeft')gearStep(-1);if(e.key==='ArrowRight')gearStep(1);}); }
$('menu').addEventListener('click',goHome);
$('sum-home').addEventListener('click',goHome);
$('sum-board').addEventListener('click',()=>{boardMode='today';syncBoardModeAt();show('board');});
document.querySelectorAll('#nav button').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.go==='board'){boardMode='today';syncBoardModeAt();}show(b.dataset.go);}));
document.querySelectorAll('.seg button').forEach(b=>b.addEventListener('click',()=>{boardMode=b.dataset.mode;syncBoardModeAt();renderBoard();}));
// the day-jump tool is for testing only: with "npm run dev", add ?debug to the address to see it. It is never in the built game
if(import.meta.env.DEV&&new URLSearchParams(location.search).has('debug')){$('p-day').hidden=false;$('p-daynote').hidden=false;}
$('p-out').addEventListener('click',()=>{gearPreview=null;clientState.logout();show('login');});
$('p-day').addEventListener('click',()=>{addDays(1);bus.emit('day_changed',{day:DAY});ambient();renderProfile();});

$('submit').addEventListener('click',()=>{
  if(G.state!=='play'||C.phase!=='idle')return;
  G.state='over';const sol=G.puzzle.solution,ok=G.caught===sol,pts=ok?100+G.casts*15:0;
  if(ok&&G.casts>=3)G.neverMiss=true;
  G.score+=pts;G.results[G.index]={ok,pts};G.answers[G.index]=G.caught;G.spareCasts+=ok?G.casts:0;updateHUD();
  bus.emit('answer_submitted',{count:G.caught,correct:ok});
  showOverlay(ok?'Correct!':'Not quite',
    ok?'You found all '+sol+' fish with '+G.casts+' casts to spare. +'+pts+' points.':'You caught '+G.caught+'. There were '+sol+'. Some hide under the rocks and weeds.',
    G.index<2?'Next puzzle':'See today’s score');
});
$('ovb').addEventListener('click',()=>{
  $('ov').hidden=true;
  if(G.index<2)loadPuzzle(G.index+1);else finishDay();
});

const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),wplane=new THREE.Plane(new V(0,1,0),0),hitP=new V();
function updateAim(ev){
  const r=canvas.getBoundingClientRect();
  ndc.set(((ev.clientX-r.left)/r.width)*2-1,-((ev.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,camera);
  wplane.constant=-aimHeight();
  if(ray.ray.intersectPlane(wplane,hitP)){
    const d=Math.hypot(hitP.x,hitP.z);if(d>7.4){hitP.x*=7.4/d;hitP.z*=7.4/d;}
    if(hitP.z>6.2)hitP.z=6.2;aim.copy(hitP);
  }
}
canvas.addEventListener('pointermove',updateAim);
canvas.addEventListener('pointerdown',e=>{updateAim(e);doCast();});


export { show };

clientState.init().then(()=>{
  ambient(); updateHUD();
  show(clientState.current() ? 'home' : 'login');
});