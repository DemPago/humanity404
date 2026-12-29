// Musica per zona, poteri del bonus stage, pausa al cambio finestra.
'use strict';
const load = require('./harness');
const { game, run } = load();

game.press = (c) => game.fire('keydown', { code: c });
run(`press('KeyZ');
for(let z=0;z<5;z++){ newGame(1,z*10); const n0=audio.notes; for(let f=0;f<60*40;f++){clock.currentTime+=1/60; musicTick();} const n=audio.notes-n0; console.log(SONGS[z].nome, Math.round(n/40),'suoni/s'); assert(n>100); assert.equal(MU.song,z);
  for(const x of [E_BASS,E_SEQ,R_MEL]) x.forEach(b=>b.forEach(q=>assert(q.i<16 && Number.isFinite(q.m)))); J_MEL.forEach(b=>b.forEach(q=>assert(q.i<12&&Number.isFinite(q.m)))); [...P_MEL,...C_MEL].forEach(b=>b.forEach(q=>assert(q.i<8&&Number.isFinite(q.m)))); }
let n0=audio.notes; musicOn=false; for(let f=0;f<120;f++){clock.currentTime+=1/60; musicTick();} assert.equal(audio.notes,n0); musicOn=true;
// il bonus stage ha la sua musica
newGame(1,0); wantBonus=players[0]; enterBonus(); clock.currentTime+=1; musicTick(); assert.equal(MU.song,5); update(2); draw(1); bonus=null;
// bonus: finito = tutti i poteri, colpito = senza poteri
const prova=(colpito)=>{ newGame(2,0); const [a,b]=players; a.armaT=2; a.sjT=9; b.sbT=7; wantBonus=a; enterBonus(); update(2);
  if(colpito){ a.inv=0; a.imT=0; hurt(a); } else enemies=[]; update(1/60); for(let f=0;f<240&&bonus;f++) update(1/60); assert(!bonus); return players; };
let [a,b]=prova(false); for(const p of [a,b]) assert(p.sjT>14&&p.sbT>14&&p.oneT>11&&p.imT>19&&p.armaT>14&&p.hp===6);
[a,b]=prova(true); assert(!a.sjT&&!a.sbT&&!a.imT&&!a.oneT&&!(a.armaT>0)&&a.hp===6); assert(b.sbT>6);
newGame(1,0); keys.ArrowLeft=true;`);
game.fire('blur');
run(`assert(!keys.ArrowLeft && paused); paused=false; players[0].hold={}; startLevel(1); assert.equal(players[0].hold,null);`);
console.log('test musica, bonus e correzioni ok');
