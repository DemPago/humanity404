// Il potere preso compare in grande e poi sparisce.
'use strict';
const load = require('./harness');

load().run(`newGame(2, 0); const p = players[1];
for (const t of Object.keys(POTERI)) {
  items = [{ t, x: p.x, y: p.y, w: 18, h: 18, vx: 0, vy: 0, life: 5 }]; updPlayer(p, 0);
  const a = fx.filter((f) => f.k === 'ann'); assert(a.length === 1 && a[0].t === t && a[0].chi === 1, t); draw(1);
}
for (let f = 0; f < 150; f++) fxStep(1 / 60);
assert(!fx.some((f) => f.k === 'ann'));`);
console.log('test annuncio ok');
