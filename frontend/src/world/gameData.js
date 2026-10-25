/* ---------- gameData.js : visuals + rules-ish data shared across the 3D world and UI ---------- */
export const BADGES=[
  {id:'first',name:'First Dive',desc:'Finish your first Daily Dive.',g:'★',test:u=>u.played>=1},
  {id:'sharp',name:'Sharp Eyes',desc:'Get all 5 puzzles right in one day.',g:'✦',test:(u,d)=>d.correct===5},
  {id:'clean',name:'Clean Catch',desc:'Finish a day without wasting a junk throw.',g:'◆',test:(u,d)=>d.junk===0},
  {id:'never',name:'Never Miss',desc:'Solve a puzzle without wasting a cast.',g:'●',test:(u,d)=>d.neverMiss},
  {id:'roll',name:'On a Roll',desc:'Reach a 3-day streak.',g:'▲',test:u=>u.best>=3},
  {id:'week',name:'Week Warrior',desc:'Reach a 7-day streak.',g:'⬢',test:u=>u.best>=7},
  {id:'cent',name:'Centurion',desc:'Score 500 points in total.',g:'✚',test:u=>u.total>=500}
];
/* ---------- gear/ : environments + rods (rods unlock from badges) ---------- */
export const ENVS=[
  {id:'pond',name:'Village Pond',desc:'Ducks, a windmill and a cottage.',bg:0x0a3340,water:0x3aa6c4,bed:0x185a63,rock:0x66777a,weed:0x3fae6b,light:0.95,sky:0xa8dfe6,sand:0xd9c48a,grass:0x5aa14f,tree:0x2f8f4a,pad:0x4f9a3a,fog:0.022},
  {id:'reef',name:'Coral Reef',desc:'An open-sea atoll with breaking waves.',bg:0x0b4a6e,water:0x37d0e0,bed:0xe9cf8b,rock:0xff8f7a,weed:0xff6fa8,light:1.05,sky:0x8fe0f5,sand:0xf3e3b5,grass:0x7fcf6a,tree:0x3fae6b,pad:0x5fbf6a,fog:0.016,fish:[0xff7a1a,0x2f6bff,0xffe23f,0xff4fa0,0x3fe0d0,0xffffff]},
  {id:'fjord',name:'Frozen Fjord',desc:'Fish through a hole in thick ice.',bg:0x1d3550,water:0x9fd8f0,bed:0x4a6f8a,rock:0xe8f4ff,weed:0x7fc8c0,light:1.0,sky:0xd6e6f2,sand:0xe9f1f7,grass:0xf4f8fb,tree:0x2d5a4a,pad:0xeef6fb,fog:0.026,speed:0.8,fish:[0x5a6a7a,0x7a8a96,0x3e5a70,0x8fa3b0,0x506070]},
  {id:'swamp',name:'Mangrove Swamp',desc:'Mangrove roots, hanging moss and a lazy croc.',bg:0x1f2e1a,water:0x7fa04a,bed:0x4a3f28,rock:0x6a6050,weed:0x9ac05a,light:1.05,sky:0xa8b88a,sand:0x7a6440,grass:0x5f8a36,tree:0x2f4a22,pad:0x6a8a2a,flies:true,fog:0.014,fish:[0x8a7a3a,0x6b8a3a,0xa0804a,0x5a6a2a,0xc0a050]},
  {id:'night',name:'Moonlit Lake',desc:'A lantern festival on dark water.',bg:0x0a0f2a,water:0x3560b8,bed:0x22305e,rock:0x5a6088,weed:0x3a8068,light:0.85,sky:0x141d42,sand:0x3a4262,grass:0x1f3d34,tree:0x16362a,pad:0x356a42,fog:0.018}
];
export const RODS=[
  {id:'bamboo',name:'Bamboo Rod',badge:null,color:0xc8a060,wrap:0x6b3d1a,bite:0,casts:0,reel:1.0,perk:'Starter rod. No bonus.'},
  {id:'drift',name:'Driftwood Rod',badge:'first',color:0x8a5a2b,wrap:0xffd23f,bite:0,casts:0,reel:0.9,perk:'Reels in 10% faster.'},
  {id:'reef',name:'Reef Runner',badge:'clean',color:0x2ec4b6,wrap:0xff6fa8,bite:0.15,casts:0,reel:1.0,perk:'Slightly wider hook zone.'},
  {id:'needle',name:'Needle Point',badge:'never',color:0xe5e5e5,wrap:0x4cc9f0,bite:0.1,casts:0,reel:0.85,perk:'Wider zone, faster reel.'},
  {id:'eagle',name:'Eagle Eye',badge:'sharp',color:0xffd23f,wrap:0x14307a,bite:0,casts:1,reel:1.0,perk:'+1 cast every puzzle.'},
  {id:'ember',name:'Ember Rod',badge:'roll',color:0xff6b3d,wrap:0x2a1a05,bite:0.1,casts:0,reel:0.8,perk:'Wider zone, 20% faster reel.'},
  {id:'storm',name:'Storm Caller',badge:'week',color:0x5b6cff,wrap:0xe8f4ff,bite:0.15,casts:1,reel:0.9,perk:'+1 cast and a wider zone.'},
  {id:'gold',name:'Golden Leviathan',badge:'cent',color:0xffc414,wrap:0xb5179e,bite:0.2,casts:2,reel:0.75,perk:'+2 casts, widest zone, fastest reel.'}
];
export const hex=n=>'#'+n.toString(16).padStart(6,'0');
export const NAMES=['Nimali','Kasun','Dilshan','Ayesha','Tharindu','Sanduni','Ravindu','Hiruni'];
