// Droni: percorso a quote diverse, sempre dentro l'arena.
'use strict';
const load = require('./harness');
const { game, run } = load();

run(`for (const [col,row] of [[2,9],[20,6],[12,8],[3,16]]) {
  newGame(1,0); const d=mkEnemy('d',row,col); enemies=[d]; const x0=d.x,y0=d.y; const stops=[]; let shots=0;
  for(let f=0;f<60*60;f++){players[0].imT=99; const w=d.wait; update(1/60); bolts.forEach(b=>{if(!b.s){b.s=1;shots++}});
    if(!(w>0)&&d.wait>0) stops.push([Math.round((d.x-x0)/10)?'B':'A', Math.round((y0-d.y)/32)]);
    assert(d.x>=32&&d.x+d.w<=768&&d.y>=32&&d.y+d.h<=576,'fuori arena');}
  console.log(col,row,'soste:',stops.slice(0,6).map(a=>a.join('')).join(' '),'colpi',shots);
}`);
console.log('test droni ok');
