// Quadri passanti: buchi e varchi.
'use strict';
const load = require('./harness');
const { game, run } = load();

run(`let n=0;
for(let i=0;i<50;i++){ const L=LV[i]; if(!(L.buchi||L.varchi)||L.boss||L.mini) continue; /* le arene dei boss hanno la loro prova */ n++; assert(!L.rain);
  newGame(1,i); const p=players[0]; p.imT=999;
  // nessuno nasce sopra un buco
  assert(tile(2,nr-1)==='#' && tile(22,nr-1)==='#', lab(i)+' partenza sul vuoto');
  const tieni=enemies; enemies=[{dead:false}]; enemies=[];
  if(L.buchi){ p.x=(L.buchi[0][0]+1)*T; p.y=(nr-1)*T-p.h; p.vy=0; let su=false; for(let f=0;f<40;f++){ const py=p.y; updPlayer(p,1/60); if(p.y<py-200) su=true; } assert(su, lab(i)+' non rientra dall\\'alto'); }
  if(L.varchi&&!L.portali){ p.x=T+2; p.y=L.varchi[L.varchi.length-1][0]*T+1; p.vy=0; keys.ArrowLeft=true; let dx=false; for(let f=0;f<40;f++){ updPlayer(p,1/60); if(p.x>W/2) dx=true; } keys.ArrowLeft=false; assert(dx, lab(i)+' non esce a sinistra: '+p.x); }
  // 60 secondi di gioco: tutto resta dentro il quadro
  newGame(1,i); for(let f=0;f<3600;f++){ players[0].imT=99; update(1/60); draw(f/60); for(const o of [...enemies,...players,...items]) assert(o.x+o.w/2>=-1&&o.x+o.w/2<=W+1&&o.y+o.h/2>=-1&&o.y+o.h/2<=nr*T+1&&Number.isFinite(o.x+o.y), lab(i)+' fuori '+o.x+' '+o.y+' tipo '+o.t+' st '+o.st+' vx '+o.vx+' f '+f); if(state!=='play') break; }
  // una sfera non rotola per sempre
  newGame(1,i); const e=enemies[0]; e.st='held'; players[0].hold=e; e.owner=players[0]; throwBall(players[0]); for(let f=0;f<60*7;f++){ players[0].imT=99; update(1/60); } assert(e.dead, lab(i)+' sfera eterna');
}
assert.equal(n,15); for (const k of ['buchi','varchi']) assert.equal(new Set(LV.slice(0,50).filter(L=>L[k]&&!L.boss&&!L.mini).map(L=>JSON.stringify(L[k]))).size, 5, 'mondi con le stesse aperture: '+k); console.log('quadri passanti ok:',n);`);
