// Teletrasporti: comparsa a punteggio, due volte giu' e una su nelle torri.
'use strict';
const load = require('./harness');
const { game, run } = load();

run(`for (const [n,quanti] of [[7,1],[17,2],[47,1]]) {
  newGame(quanti,n); const p=players[0]; assert(LV[n].rain && door);
  const passo=()=>{ players.forEach(q=>q.imT=99); update(1/60); draw(1); };
  p.score=4950; passo(); assert(!tp); p.score=5000; passo(); assert(tp,'niente vortice'); assert.equal(p.tpNext,10000);
  const entra=()=>{ enemies=[]; p.x=tp.x+4; p.y=tp.y+tp.h-p.h; p.vy=0; hit[CTRL[0].j]=true; passo(); delete hit[CTRL[0].j]; assert(!tp,'non entrato'); };
  // senza premere SU non succede niente
  enemies=[]; p.x=tp.x+4; p.y=tp.y+tp.h-p.h; p.vy=0; passo(); assert(tp);
  for (let giro=1; giro<=6; giro++) {
    if(!tp){ p.score=p.gift+p.tpNext; passo(); assert(tp); }
    items=[]; const prima=cp; entra();
    if(giro%3){ assert(p.y+p.h>(nr-2)*T,'non alla base'); assert.equal(items.filter(i=>i.gift).length,10);
      // raccogliere i piatti regalati non fa uscire un altro vortice
      items.forEach(it=>{p.x=it.x;p.y=(nr-1)*T-p.h; players.forEach(q=>q.imT=99); updPlayer(p,0);}); items=items.filter(i=>!i.dead); const g=p.gift; assert(g>=31000); passo(); assert(!tp,'vortice dai piatti regalati'); }
    else { const meta=prima<CPS.length?CPS[prima]:Math.min(...LV[lvl].plat.map(q=>q[0])); assert(Math.abs(p.y+p.h-meta*T)<3,'quota '+(p.y+p.h)+' attesa '+meta*T); assert.equal(items.filter(i=>i.gift).length,0); for(let f=0;f<5;f++)passo(); if(prima<CPS.length) assert.equal(cp,prima+1); }
  }
  console.log('torre',lab(n),'ok, checkpoint',cp);
}
newGame(1,0); players[0].score=5000; update(1/60); assert(tp); const q=players[0]; enemies=[]; items=[{t:'sj',x:0,y:0,w:1,h:1,vx:0,vy:0,life:99}]; q.x=tp.x+4; q.y=tp.y+tp.h-q.h; q.vy=0; q.imT=9; const x0=q.x; hit.ArrowUp=true; update(1/60); assert(!tp && items.every(i=>!i.gift));
for(let f=0;f<9;f++){} newGame(1,0); players[0].score=5000; update(1/60); for(let f=0;f<60*9;f++){players[0].imT=99; update(1/60);} assert(!tp,'doveva sparire');`);
console.log('test teletrasporto ok');
