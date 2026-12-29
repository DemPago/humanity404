// I quadri ridisegnati: passaggio obliquo del 2-5, nastri del 4-4, molle del 3-5; nessun nemico parte in aria.
'use strict';
const load = require('./harness');

load().run(`for (const n of [14, 24, 33, 40]) {
  newGame(1, n); const inizio = enemies.map((e) => ({ e, y: e.y }));
  for (const { e } of inizio) { if (['d', 'a'].includes(e.t)) continue; const piedi = e.y + e.h, r = Math.round(piedi / T), c = Math.floor((e.x + e.w / 2) / T); assert(tile(c, r) !== '.', lab(n) + ' nemico in aria ' + e.t + ' ' + [c, r]); }
  for (let f = 0; f < 3600; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); for (const e of enemies) assert(Number.isFinite(e.x + e.y) && e.x > -60 && e.x < W + 60 && e.y > -200 && e.y < nr * T + 60, lab(n) + ' fuori ' + e.t + ' ' + [e.x, e.y]); if (state !== 'play') break; }
}
assert.equal(pedane.length, 1);
newGame(1, 33); assert.equal(pedane.filter((q) => q.tipo === 'nastro').length, 6);
newGame(1, 24); assert.equal(pedane.filter((q) => q.tipo === 'molla').length, 4);
// 2-5: principe e mini-boss cadono in basso a destra e riappaiono in alto a sinistra
newGame(1, 14); const p = players[0], boss = enemies.find((e) => e.t === 'c'); enemies = [];
assert(grid[nr - 1][17] === '.' && grid[0][6] === '.' && grid[0][17] === '#' && grid[nr - 1][6] === '#');
for (const b of [p, boss]) {
  b.x = 18 * T - b.w / 2; b.y = (nr - 1) * T - b.h; b.vx = b.vy = 0; b.rampa = null; let su = false;
  for (let f = 0; f < 90 && !su; f++) { b.vy = Math.min(700, b.vy + G / 60); moveBody(b, 1 / 60); if (b.y < 3 * T) su = true; }
  const c = (b.x + b.w / 2) / T; assert(su && c >= 5 && c <= 9, lab(14) + ' non rientra in alto a sinistra: ' + c);
}`);
console.log('test quadri ridisegnati ok');
