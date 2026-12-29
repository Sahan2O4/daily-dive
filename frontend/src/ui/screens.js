import * as THREE from 'three';
import { bus } from '../core/eventBus.js';
import { $, el } from './dom.js';
import { hash } from '../utils/rng.js';
import { clientState } from '../state/clientState.js';
import { BADGES, RODS, ENVS } from '../world/gameData.js';
import { DAY, addDays } from '../utils/day.js';
import { drawSpotCards } from './spotCards.js';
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
  setCurScreen(name);$('scr').hidden=!name;$('scr').classList.add('clear');$('depth').hidden=!name;
  if(name){MENU.goto({gear:'gear',spot:'gear',board:'board',profile:'profile'}[name]||'home');MENU.gear.view(name==='spot'?'spots':'rods');}
  SCREENS.forEach(n=>{$('s-'+n).hidden=(n!==name);});
  $('nav').hidden=!(name==='home'||name==='board'||name==='profile'||name==='gear');
  document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===name?'page':'false'));
  document.querySelector('.hud').hidden=!!name;
  if(name==='home')renderHome();if(name==='board')renderBoard();if(name==='profile')renderProfile();if(name==='gear')renderGear();if(name==='spot')renderSpot();
}
function renderHome(){
  const u=clientState.current();if(!u)return show('login');
  const t=u.days[DAY];
  $('hi').textContent='Hi, '+u.name;
  const sk=clientState.streakNow(u);renderFishLine(sk);MENU.setStreak(sk);
  $('h-today').textContent=t?t.score+' pts':'Not played';
  $('h-badges').textContent=Object.keys(u.badges).length+' / '+BADGES.length;
  $('path').innerHTML='';
  for(let k=0;k<3;k++){const b=el('div','buoy'+(t?' done':(k===0?' now':'')),t?'✓':String(k+1));$('path').appendChild(b);}
  MENU.setBuoys([0,1,2].map(k=>t?'done':(k===0?'now':'')));
  $('h-note').textContent=t?'Today’s set is done ('+t.correct+' of 3 correct). Come back tomorrow, or run an unscored practice dive.':'Three puzzles, the same set for everyone today. Fish speed up a little with each one.';
  {const g=clientState.gear(),r=RODS.find(x=>x.id===g.rod)||RODS[0],e=ENVS.find(x=>x.id===g.env)||ENVS[0];
   $('h-gear').textContent='Rod: '+r.name+' · Last spot: '+e.name;}
  $('start-l').textContent='Start dive';
  $('start').querySelector('.thint').textContent=t?'Practice run, nothing is saved':'Spin the wheel to dive, or tap';
}
const AV=['#ff6b6b','#ffa94d','#ffd43b','#69db7c','#4dabf7','#9775fa','#f783ac','#38d9a9'];
function avatar(name,cls){
  const c=AV[hash(name)%AV.length],l=(name.charAt(0).toUpperCase().match(/[A-Z0-9]/)||['?'])[0],s=el('span',cls||'fav');s.setAttribute('aria-hidden','true');
  s.innerHTML='<svg viewBox="0 0 64 40"><path d="M16 20 2 7v26z" fill="'+c+'" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/><ellipse cx="37" cy="20" rx="24" ry="15" fill="'+c+'" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/><circle cx="51" cy="16" r="3.4" fill="#fff"/><circle cx="52" cy="16" r="1.7" fill="#111"/><text x="33" y="25.5" text-anchor="middle" font-size="15" font-weight="700" fill="#1d1a3a" font-family="Fredoka,sans-serif">'+l+'</text></svg>';
  return s;}
let lastBoardRows=[];
function renderBoard(){
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===boardMode)));
  clientState.board(boardMode).then(rows=>{lastBoardRows=rows;if(curScreenIs('board')&&boardModeAt===boardMode)paintBoard(rows);});
  paintBoard(lastBoardRows);
}
function paintBoard(rows){
  const pod=$('podium'),list=$('rows');pod.innerHTML='';list.innerHTML='';
  if(!rows.length)return;
  const STONES=[4,3,2];
  [1,0,2].forEach(idx=>{const r=rows[idx];if(!r)return;
    const c=el('div','pillar p'+(idx+1)+(r.you?' you':''));
    const f=avatar(r.name,'fav big');f.style.animationDelay=(idx*0.4)+'s';c.appendChild(f);
    const sg=el('div','plank sign');sg.appendChild(el('b','nm',r.you?r.name+' (you)':r.name));sg.appendChild(el('span','pts',String(r.score)));c.appendChild(sg);
    const rk=el('div','rocks');for(let i=0;i<STONES[idx];i++){const st=el('span','stone');st.style.width=(70+((hash(r.name+i))%5)*7)+'%';rk.appendChild(st);}
    rk.appendChild(el('span','stamp',String(idx+1)));c.appendChild(rk);pod.appendChild(c);});
  rows.slice(3).forEach((r,k)=>{
    const li=el('li','tag'+(r.you?' you':''));
    li.innerHTML='<svg class="hook" viewBox="0 0 16 22" aria-hidden="true"><path d="M8 0v12a4 4 0 1 1-5 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const b=el('div','tagbody');b.appendChild(el('span','hole'));b.appendChild(el('span','stamp',String(k+4)));b.appendChild(avatar(r.name));
    b.appendChild(el('span','nm',r.you?r.name+' (you)':r.name));
    const sc=el('span','sc');sc.appendChild(el('small','','Score'));sc.appendChild(el('b','',String(r.score)));b.appendChild(sc);li.appendChild(b);list.appendChild(li);});
  const u=clientState.current();
  $('b-note').textContent=(boardMode==='today'&&u&&!u.days[DAY])?'Finish today’s dive to get your own catch tag on this list.':'';
}
function renderProfile(){
  const u=clientState.current();if(!u)return show('login');
  const sk=clientState.streakNow(u);MENU.setStreak(sk);
  $('p-name').textContent=u.name;$('p-streak').textContent=sk+(sk===1?' day':' days');$('p-best').textContent=u.best;$('p-played').textContent=u.played;$('p-total').textContent=u.total;
  const acc=u.puzzles?Math.round(100*u.correct/u.puzzles):null;$('p-acc').textContent=acc===null?'No dives yet':acc+'% correct';
  requestAnimationFrame(()=>{$('p-needle').style.transform='rotate('+(-90+180*(acc||0)/100)+'deg)';$('p-tube').style.height=Math.min(100,sk/7*100)+'%';});
  const bg=$('p-badges');bg.innerHTML='';
  BADGES.forEach(b=>{const on=!!u.badges[b.id],w=el('div','coinw'+(on?'':' lock'));w.appendChild(el('div','coin '+(on?'gold':'rust'),b.g));w.appendChild(el('b','',b.name));w.appendChild(el('small','',b.desc));bg.appendChild(w);});
  $('p-daynote').textContent='Server date: '+DAY+'. Debug tool: jumping a day lets you test streaks and the 3-day and 7-day badges.';
}
/* streak as fish hung on a line (7 hooks) */
const FISH_SVG='<svg viewBox="0 0 20 32" aria-hidden="true"><path d="M10 31c-7-5-8-16-2-23L3 2h14l-5 6c6 7 5 18-2 23z"/><circle cx="10" cy="25" r="1.6" fill="#07262f"/></svg>';
const HOOK_SVG='<svg viewBox="0 0 20 32" aria-hidden="true"><path d="M10 0v19a5 5 0 1 1-6 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
function renderFishLine(n){
  const l=$('h-line');l.innerHTML='';
  for(let k=0;k<7;k++){const d=el('span','fl '+(k<n?'on':'off'));d.innerHTML=k<n?FISH_SVG:HOOK_SVG;l.appendChild(d);}
  $('h-sl').textContent='Streak: '+n+(n===1?' day':' days');
}
/* gear locker: rod rack + island map, both live in the 3D world */
let gearView='rods',gearPreview=null,gaugeEls=null;const dotPrev={rods:-1,map:-1,spot:-1};
function setGauges(r){
  if(!gaugeEls){const box=$('g-gauges');box.innerHTML='';
    gaugeEls=['Reach','Reel','Casts'].map(n=>{const d=el('div','gauge');
      d.innerHTML='<svg viewBox="0 0 80 46" aria-hidden="true"><path d="M8 42a32 32 0 0 1 64 0" fill="none" stroke="rgba(58,38,6,.3)" stroke-width="6" stroke-linecap="round"/><path class="gv" d="M8 42a32 32 0 0 1 64 0" fill="none" stroke="#2e6b3a" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/><g class="nd" style="transform:rotate(-90deg)"><line x1="40" y1="42" x2="40" y2="14" stroke="#7a120c" stroke-width="2.6" stroke-linecap="round"/></g><circle cx="40" cy="42" r="4.5" fill="#3a2606"/></svg>';
      d.appendChild(el('b','',n));const sm=el('small','');d.appendChild(sm);box.appendChild(d);return{d,sm};});}
  const v=[0.2+0.8*r.bite/0.2,0.2+0.8*(1-r.reel)/0.25,0.2+0.8*r.casts/2];
  const t=[r.bite?'+'+Math.round(r.bite*100)+'% zone':'Standard',r.reel<1?Math.round((1/r.reel-1)*100)+'% faster':'Standard',r.casts?'+'+r.casts+' per puzzle':'Standard'];
  requestAnimationFrame(()=>gaugeEls.forEach((g,i)=>{const x=Math.min(1,v[i]);g.d.querySelector('.nd').style.transform='rotate('+(-90+180*x)+'deg)';g.d.querySelector('.gv').setAttribute('stroke-dasharray',(x*100)+' 100');g.sm.textContent=t[i];}));
}
function renderDots(n,i,isOff,key){
  const dots=$('g-dots'),prev=dotPrev[key];dots.innerHTML='';
  for(let k=0;k<n;k++)dots.appendChild(el('span','dot'+(k===i?' on':'')+(isOff&&isOff(k)?' off':'')+(k===prev&&prev!==i?' pop':'')));
  dotPrev[key]=i;
}
function renderGear(){
  const u=clientState.current();if(!u)return show('login');
  const g=clientState.gear();if(!gearPreview)gearPreview=g.rod;
  MENU.gear.refresh(r=>clientState.rodOpen(r,u));MENU.gear.view(gearView);
  document.querySelectorAll('[data-gv]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gv===gearView)));
  const gd=$('g-desc');
  if(gearView==='rods'){
    const i=Math.max(0,RODS.findIndex(r=>r.id===gearPreview)),pr=RODS[i],open=clientState.rodOpen(pr,u),equipped=pr.id===g.rod;
    MENU.gear.select(i);
    $('g-name').textContent=(open?'':'🔒 ')+pr.name+(open&&equipped?' · equipped':'');
    if(open){gd.textContent='';gd.className='';}
    else{const bd=BADGES.find(b=>b.id===pr.badge);gd.textContent='Earn the '+bd.name+' badge to unlock. '+bd.desc;gd.className='lockmsg';}
    $('g-gauges').hidden=false;setGauges(pr);
    const eqBtn=$('g-equip');eqBtn.hidden=!open||equipped;eqBtn.textContent='Equip '+pr.name;
    renderDots(RODS.length,i,k=>!clientState.rodOpen(RODS[k],u),'rods');
    $('g-count').textContent='Rods unlocked: '+RODS.filter(r=>clientState.rodOpen(r,u)).length+' of '+RODS.length+'. Swipe the rack or tap a rod, then Equip to use it.';
  }else{
    const i=Math.max(0,ENVS.findIndex(e=>e.id===g.env)),e=ENVS[i];
    MENU.gear.env(i);
    $('g-name').textContent=e.name;gd.textContent=e.desc;gd.className='';$('g-gauges').hidden=true;
    $('g-equip').hidden=true;
    renderDots(ENVS.length,i,null,'map');
    $('g-count').textContent='Tap an island on the map to fish there.';
  }
  gd.hidden=!gd.textContent;
}
let spotSwiped=false; // a swipe ends with a click on a card; ignore that click
function renderSpot(){
  if(!clientState.current())return show('login');
  const g=clientState.gear(),i=Math.max(0,ENVS.findIndex(e=>e.id===g.env)),e=ENVS[i];
  MENU.gear.view('spots');drawSpotCards(i,k=>{if(!spotSwiped)pickSpot(k);});
  $('s-name').textContent=e.name;$('s-desc').textContent=e.desc;
  const dots=$('s-dots'),prev=dotPrev.spot;dots.innerHTML='';
  ENVS.forEach((x,k)=>dots.appendChild(el('span','dot'+(k===i?' on':'')+(k===prev&&prev!==i?' pop':''))));dotPrev.spot=i;
  $('s-go').textContent=clientState.hasPlayed(DAY)?'Practice here':'Dive here';
}
function pickSpot(i){const e=ENVS[i];if(e.id!==clientState.gear().env){clientState.setGear({env:e.id});bus.emit('spot_chosen',{env:e.id});}renderSpot();}
function spotStep(d){const i=ENVS.findIndex(e=>e.id===clientState.gear().env);pickSpot((i+d+ENVS.length)%ENVS.length);}
function pickRod(i){const r=RODS[i];gearPreview=r.id;renderGear();} // browsing only previews -- equip is explicit now
function equipPreviewedRod(){
  const r=RODS.find(x=>x.id===gearPreview);if(!r)return;
  if(clientState.rodOpen(r)&&r.id!==clientState.gear().rod){clientState.setGear({rod:r.id});bus.emit('gear_changed',{rod:r.id});applyGear();}
  renderGear();
}
function pickEnv(i){const e=ENVS[i];if(e.id!==clientState.gear().env){clientState.setGear({env:e.id});bus.emit('gear_changed',{env:e.id});}renderGear();}
function gearStep(d){
  if(gearView==='rods'){const i=RODS.findIndex(r=>r.id===gearPreview);pickRod((i+d+RODS.length)%RODS.length);}
  else{const i=ENVS.findIndex(e=>e.id===clientState.gear().env);pickEnv((i+d+ENVS.length)%ENVS.length);}
}
function renderSummary(info){
  {const w=$('s-summary');w.classList.remove('open');void w.offsetWidth;w.classList.add('open');}
  $('sum-score').textContent=info.score;
  $('sum-line').textContent=info.practice?info.correct+' of 3 correct. Practice run, so nothing was saved.':info.correct+' of 3 correct. Streak: '+info.streak+(info.streak===1?' day.':' days.');
  const f=$('sum-fresh');f.innerHTML='';
  info.fresh.forEach(b=>f.appendChild(el('div','','Badge unlocked: '+b.name+'. '+b.desc)));
  (info.rods||[]).forEach(r=>f.appendChild(el('div','','New rod unlocked: '+r.name+'. '+r.perk+' Equip it in Gear.')));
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
$('u').addEventListener('input',()=>{const n=$('u').value.trim();$('lic-txt').textContent=n;$('lic-no').textContent=n?String(hash(n.toLowerCase())%9000+1000):'0000';});
$('g-prev').addEventListener('click',()=>gearStep(-1));$('g-next').addEventListener('click',()=>gearStep(1));
$('g-equip').addEventListener('click',equipPreviewedRod);
document.querySelectorAll('[data-gv]').forEach(b=>b.addEventListener('click',()=>{gearView=b.dataset.gv;renderGear();}));
{ let hx=null;const hit=$('hit');
  hit.addEventListener('pointerdown',e=>{hx=e.clientX;});
  hit.addEventListener('pointercancel',()=>{hx=null;});
  hit.addEventListener('pointerup',e=>{if(hx===null)return;const dx=e.clientX-hx;hx=null;
    if(Math.abs(dx)>40){gearStep(dx<0?1:-1);return;}
    const p=MENU.gear.pick(e.clientX,e.clientY);if(!p)return;if(p.type==='rod')pickRod(p.i);else pickEnv(p.i);});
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