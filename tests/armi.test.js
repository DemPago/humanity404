// Scelta dell'arma nel menu; bombe e disco congelano, il disco torna in mano.
'use strict';
const load = require('./harness');

load().run(`const premi = (k) => { hit[k] = true; menuStep(); delete hit[k]; };
state = 'title'; menu.passo = 0; premi('Digit3'); assert.equal(menu.passo, 1); draw(0); premi('Digit2'); assert.equal(menu.passo, 1); draw(0); premi('Digit2'); assert.equal(menu.passo, 2); draw(0);
premi('Escape'); premi('Escape'); premi('Escape'); assert.equal(menu.passo, 0); premi('Enter'); premi('Enter'); premi('Enter'); premi('Digit1');
assert.equal(state, 'play'); assert.deepEqual(players.map((p) => p.arma), [1, 1]);
const prova = (idx, arma, nemici) => { armi = [arma, arma]; newGame(1, 0, idx); const p = players[0]; p.imT = 999; p.x = 6 * T; p.y = 18 * T - p.h; p.face = 1; p.vy = 0; p.ground = true;
  enemies = nemici.map(([t, c]) => { const e = mkEnemy(t, 17, c); e.dir = 1; return e; }); shots = []; bombsL = []; return p; };
// bomba: una alla volta, scoppia da sola e congela tutto il gruppo senza eliminarlo
let p = prova(0, 1, [['w', 11], ['w', 12]]); spara(p); assert(p.bomb && bombsL.length === 1 && !shots.length); spara(p); assert.equal(bombsL.length, 1); draw(0);
for (let f = 0; f < 100 && p.bomb; f++) { bombaStep(p.bomb, 1 / 60); draw(f / 60); } assert(!p.bomb && enemies.every((e) => e.st === 'ball' && !e.dead), 'la bomba non congela'); draw(1); fxStep(0.1); draw(1.1);
// disco: va, congela la fila, torna in mano
p = prova(1, 1, [['w', 9], ['w', 11]]); spara(p); assert(shots.length === 1 && shots[0].disco); spara(p); assert.equal(shots.length, 1);
let avanti = 0; for (let f = 0; f < 200 && shots[0].life > 0; f++) { discoStep(shots[0], 1 / 60); avanti = Math.max(avanti, shots[0].x - p.x); draw(f / 60); }
assert(shots[0].life <= 0 && avanti > 120, 'il disco non torna: ' + avanti); assert(enemies.every((e) => e.st === 'ball'), 'il disco non congela');
// il raggio resta quello di prima
p = prova(0, 0, [['w', 9]]); spara(p); assert(shots.length === 1 && !shots[0].disco && !bombsL.length);
p.armaT = 5; p.shotCd = 0; shots = []; spara(p); assert.equal(shots.length, 2);
// contro il boss nessuna arma e' molto piu' forte del raggio
p = prova(0, 1, []); const b = mkEnemy('boss', 16, 12); b.hp = 40; enemies = [b]; congela(b, p, 4); assert.equal(b.hp, 36); congela(b, p, 2); assert.equal(b.hp, 34);
// partite intere con le seconde armi
for (const lv of [0, 9, 14, 26]) { armi = [1, 1]; newGame(2, lv); for (let f = 0; f < 1800; f++) { players.forEach((q) => { q.imT = 99; }); keys.Space = true; keys.KeyF = true; update(1 / 60); draw(f / 60); for (const e of enemies) assert(Number.isFinite(e.x + e.y)); } keys.Space = keys.KeyF = false; }`);
console.log('test armi ok');
