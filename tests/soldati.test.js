// Il posto di blocco: quattro tipi di soldato, ognuno spara il suo colpo dopo aver preso la mira.
'use strict';
const load = require('./harness');

load().run(`const L = LV[26]; assert(L.soldati && !L.zombie);
newGame(1, 26); assert.deepEqual([...new Set(enemies.map((e) => e.t))].sort(), ['b', 'i', 'l', 'u']);
for (const e of enemies) assert(tile(Math.floor((e.x + e.w / 2) / T), Math.round((e.y + e.h) / T)) !== '.', 'soldato in aria ' + e.t);
for (const [t, k, n] of [['u', 'palla', 1], ['i', 'palla', 3], ['b', 'rocket', 1], ['l', 'palla', 1]]) {
  newGame(1, 0); const e = mkEnemy(t, 17, 6), p = players[0]; enemies = [e]; bolts = []; e.cd = 0; e.ground = true; p.x = 14 * T; p.y = 18 * T - p.h; p.imT = 999;
  updEnemy(e, 1 / 60); assert(e.act === 'mira' && e.dir === 1, t + ' non mira'); assert(!bolts.length); draw(1);
  for (let f = 0; f < 90 && !bolts.length; f++) { updEnemy(e, 1 / 60); draw(f / 60); }
  assert(bolts.length === n && bolts.every((b) => b.k === k && b.vx > 0 && BOLT[b.k]), t + ' colpi ' + bolts.map((b) => b.k)); draw(2);
  e.ch = 1; e.chT = 3; e.cd = 0; const prima = bolts.length; updEnemy(e, 1 / 60); assert(bolts.length === prima && !e.act && !e.vx, t + ' colpito spara ancora');
}
newGame(1, 0); const u = mkEnemy('u', 17, 6), p = players[0]; enemies = [u]; bolts = []; u.cd = 0; u.ground = true; p.x = 10 * T; p.y = 9 * T;
updEnemy(u, 1 / 60); assert(u.act === 'lancia'); for (let f = 0; f < 60; f++) updEnemy(u, 1 / 60); assert(bolts.some((b) => b.k === 'bomb' && b.g));
newGame(2, 26); for (let f = 0; f < 3600; f++) { players.forEach((q) => { q.imT = 99; }); update(1 / 60); draw(f / 60); for (const e of enemies) assert(Number.isFinite(e.x + e.y) && e.x > 0 && e.x < W); }`);
console.log('test soldati ok');
