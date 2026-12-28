// Piatti: punti crescenti nelle serie di uccisioni con la sfera.
'use strict';
const load = require('./harness');
const { game, run } = load();

run(`newGame(1,0); const ball = mkEnemy('w',5,5); ball.st='roll'; ball.owner=players[0]; ball.chain=0;
  const got=[]; for(let i=0;i<7;i++){ items.length=0; Math.random=()=>0.99; killBot(mkEnemy('w',5,8), ball); const f=items.find(x=>x.t==='food'); got.push(f?f.pts:0); draw(1); }
  if (JSON.stringify(got)!=='[0,500,1000,2000,4000,8000,8000]') throw new Error(got);
  items.length=0; killBot(mkEnemy('w',5,8), {owner:players[0],chain:3,vx:0}); if(items.some(x=>x.t==='food')) throw new Error('bomba non deve dare piatti');
  items.length=0; enemies.length=0; const p=players[0]; p.imT=99; items.push({t:'food',f:2,pts:8000,x:p.x,y:p.y,w:18,h:18,vx:0,vy:0,life:9}); const sc=p.score; update(1/60);
  if(p.score!==sc+8000+500) throw new Error('punti '+(p.score-sc));`);
console.log('test piatti ok');
