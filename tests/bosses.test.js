// Boss: tutte le mosse scattano, restano nell'arena, si stordiscono e si sconfiggono.
'use strict';
const load = require('./harness');
const { game, run } = load();

run(`for (let z=0; z<5; z++) for (const form of (z===4?[0,1,2]:[0])) {
  newGame(1, z*10+9); const e=enemies[0], a=BOSSES[z], seen={}; if(form) { e.hp = e.maxHp*(form===1?0.5:0.2); }
  for (const [sh,f] of [a.idle,a.hit,a.dead,...a.walk,...Object.values(a.acts)]) { const k=a.key+(sh||form+1); assert(SP[k] && f<SP[k].cols, 'posa mancante '+k+' '+f); }
  let shots=0;
  for(let f=0;f<60*60;f++){ const p=players[0]; p.imT=99; if(f%420<2){p.x=(Math.floor(f/420)%2)?120:660;p.y=546;} if(f%900>780){p.x=Math.max(40,Math.min(730,e.x+(f%1800>900?-60:e.w+40)));p.y=546;}
    if(a.key==='cerb' && !e.act && f%90===0){p.x=e.x+e.w/2-e.dir*60-10;p.y=546;}
    update(1/60); draw(f/60); bolts.forEach(b=>{if(!b.n){b.n=1;shots++; assert(BOLT[b.k]||b.slime===false||b.slime, 'colpo senza aspetto '+b.k)}}); if(e.act) seen[e.act]=1;
    assert(e.x>=31&&e.x+e.w<=769&&e.y+e.h-BOSSES[z].th>=31&&e.y+e.h<=576.5, z+' fuori arena '+e.x+' '+e.y+' '+e.act); }
  const manca=Object.keys(a.acts).filter(k=>!seen[k] && !(z===4 && k==='leap' && form!==1) && !(z===4&&k==='stun'&&!seen.charge));
  console.log('zona',z+1,z===4?'forma '+(form+1):'','mosse ok, colpi',shots, manca.length?'MAI: '+manca:''); assert(!manca.length);
  const ball=mkEnemy('w',5,5); ball.st='roll'; ball.owner=players[0]; ball.vx=0; e.act=null; ball.x=e.x+20; ball.y=e.y+30; enemies=[e,ball]; const hp=e.hp; updEnemy(ball,0); assert(e.hp<hp && e.act==='stun');
  e.hp=1; shotHit(e,{o:players[0],vx:1}); assert.equal(state, z===4?'win':'frag'); draw(1);
}`);
console.log('test boss ok');
