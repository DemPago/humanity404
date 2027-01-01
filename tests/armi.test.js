// Scelta dello stile nel menu (classica con le bombe su C, o Bomb Mode); bombe e disco stordiscono e poi spaccano, il disco torna in mano; i corazzati reggono di piu'.
'use strict';
const load = require('./harness');

load().run(`inizioVisto = true; const premi = (k) => { hit[k] = true; menuStep(); delete hit[k]; };
state = 'title'; menu.passo = 0; premi('Digit3'); assert.equal(menu.passo, 1); draw(0); premi('Digit2'); assert.equal(menu.passo, 2); draw(0);
premi('Escape'); premi('Escape'); assert.equal(menu.passo, 0); premi('Enter'); premi('Enter'); premi('Digit1');
assert.equal(state, 'play'); assert.deepEqual(players.map((p) => p.arma), [1, 1]);
// classica: 3 bombe speciali su C, il bonus ne aggiunge e si accumulano senza limite
armi = [0, 0]; newGame(1, 0); { const q = players[0]; q.imT = 999; enemies = []; assert.equal(q.bombs, 3);
  const tira = () => { q.bomb = null; bombsL = []; hit.KeyC = true; updPlayer(q, 1 / 60); delete hit.KeyC; };
  for (let i = 0; i < 4; i++) tira(); assert.equal(q.bombs, 0); assert(!q.bomb);
  for (let i = 0; i < 3; i++) { items = [{ t: 'bm', x: q.x, y: q.y, w: 18, h: 18, vx: 0, vy: 0, life: 9 }]; updPlayer(q, 0); draw(1); } assert.equal(q.bombs, 9); assert(!(q.armaT > 0)); tira(); assert.equal(q.bombs, 8); assert(q.bomb); draw(2); }
armi = [1, 1]; newGame(1, 0); assert.equal(players[0].bombs, 0);
const prova = (idx, arma, nemici) => { armi = [arma, arma]; newGame(1, 0, idx); const p = players[0]; p.imT = 999; p.x = 6 * T; p.y = 18 * T - p.h; p.face = 1; p.vy = 0; p.ground = true;
  enemies = nemici.map(([t, c]) => { const e = mkEnemy(t, 17, c); e.dir = 1; return e; }); shots = []; bombsL = []; return p; };
// bomba: una alla volta, scoppia da sola e congela tutto il gruppo senza eliminarlo
let p = prova(0, 1, [['w', 11], ['w', 12]]); spara(p); assert(p.bomb && bombsL.length === 1 && !shots.length); spara(p); assert.equal(bombsL.length, 1); draw(0);
for (let f = 0; f < 100 && p.bomb; f++) { bombaStep(p.bomb, 1 / 60); draw(f / 60); } assert(!p.bomb && enemies.every((e) => e.st === 'walk' && e.stordito > 0 && !e.dead), 'la prima bomba deve stordire'); draw(1); fxStep(0.1); draw(1.1);
assert.equal(p.shotCd, ATTESA);
const x0 = enemies[0].x; updEnemy(enemies[0], 0.1); assert.equal(enemies[0].x, x0, 'lo stordito si muove');
p.imT = 0; p.inv = 0; const vita = p.hp; p.x = enemies[0].x; updPlayer(p, 1 / 60); assert.equal(p.hp, vita, 'lo stordito fa male'); p.imT = 999;
const punti = p.score, tutti = enemies.slice(); items = []; p.shotCd = 0; spara(p); detonate(Object.assign(p.bomb, { x: 11.5 * T, y: 17 * T }), p);
assert(tutti.every((e) => e.dead), 'la seconda bomba deve spaccare'); assert.equal(p.score - punti, 200); assert(!items.some((i) => i.t === 'food'), 'niente cibo');
// se si aspetta troppo si riprende
const r = mkEnemy('w', 17, 8); stordisci(r, p, 6); for (let f = 0; f < 60 * 3.2; f++) updEnemy(r, 1 / 60); assert(!(r.stordito > 0) && !r.dead);
// disco: va, stordisce la fila, e tornando la spacca
p = prova(1, 1, [['w', 9], ['w', 11]]); spara(p); assert(shots.length === 1 && shots[0].disco); spara(p); assert.equal(shots.length, 1);
let avanti = 0; for (let f = 0; f < 200 && shots[0].life > 0; f++) { discoStep(shots[0], 1 / 60); avanti = Math.max(avanti, shots[0].x - p.x); draw(f / 60); }
assert(shots[0].life <= 0 && avanti > 120, 'il disco non torna: ' + avanti); assert(enemies.every((e) => e.dead), 'preso all\\'andata e al ritorno va in pezzi');
// se al ritorno ti sposti e non lo riprendi, resta stordito; il mini-boss perde vita una volta sola per lancio
p = prova(1, 1, [['w', 9]]); spara(p); for (let f = 0; f < 200 && shots[0].life > 0; f++) { if (shots[0].torna) p.y = 4 * T; discoStep(shots[0], 1 / 60); } assert(enemies[0].stordito > 0 && !enemies[0].dead, 'senza ripresa resta stordito');
p = prova(1, 1, [['c', 9]]); spara(p); const hp0 = enemies[0].hp; for (let f = 0; f < 200 && shots[0].life > 0; f++) discoStep(shots[0], 1 / 60); assert.equal(hp0 - enemies[0].hp, 6);
// corazzati: tre colpi di raggio solo per la corazza, poi i soliti tre; una bomba la toglie
const c = mkEnemy('w', 17, 8); c.corazza = CORAZZA; const q = players[0];
for (let i = 0; i < 3; i++) shotHit(c, { o: q, vx: 1, x: 0, y: 0 }); assert(c.corazza === 0 && !c.ch && c.st === 'walk');
for (let i = 0; i < 3; i++) shotHit(c, { o: q, vx: 1, x: 0, y: 0 }); assert.equal(c.st, 'ball');
const d = mkEnemy('w', 17, 8); d.corazza = CORAZZA; stordisci(d, q, 6); assert(d.corazza === 0 && !(d.stordito > 0)); stordisci(d, q, 6); assert(d.stordito > 0);
{ const a = mkEnemy('w', 17, 8), s = mkEnemy('w', 17, 8); a.corazza = CORAZZA; s.st = 'roll'; s.vx = 200; s.owner = q; s.rollT = 3; enemies = [s, a]; updEnemy(s, 1 / 60); assert(!a.dead && a.corazza === 0 && s.dead, 'la sfera deve rompere solo la corazza');
  const s2 = mkEnemy('w', 17, 8); s2.st = 'roll'; s2.vx = 200; s2.owner = q; s2.rollT = 3; enemies = [s2, a]; updEnemy(s2, 1 / 60); assert(a.dead, 'senza corazza la sfera lo butta giu'); }
for (const [n, k] of [[0, 0], [1, 0], [2, 1], [4, 0], [9, 0], [22, 2]]) { startLevel(n); assert.equal(enemies.filter((e) => e.corazza > 0 && e.t !== 'mt' && e.t !== 'a').length, k, 'corazzati nel quadro ' + lab(n)); }
// il raggio resta quello di prima
p = prova(0, 0, [['w', 9]]); spara(p); assert(shots.length === 1 && !shots[0].disco && !bombsL.length);
p.armaT = 5; p.shotCd = 0; shots = []; spara(p); assert.equal(shots.length, 2);
// contro il boss nessuna arma e' molto piu' forte del raggio
p = prova(0, 1, []); const b = mkEnemy('boss', 16, 12); b.hp = 40; enemies = [b]; stordisci(b, p, 6); assert.equal(b.hp, 34); assert(!(b.stordito > 0));
// musica: boss e mini-boss hanno la loro
assert(SONGS.some((q) => q.nome === 'boss'));
// partite intere con le seconde armi
for (const lv of [0, 9, 14, 26]) { armi = [1, 1]; newGame(2, lv); for (let f = 0; f < 1800; f++) { players.forEach((q) => { q.imT = 99; }); keys.Space = true; keys.KeyF = true; update(1 / 60); draw(f / 60); for (const e of enemies) assert(Number.isFinite(e.x + e.y)); } keys.Space = keys.KeyF = false; }`);
console.log('test armi ok');
