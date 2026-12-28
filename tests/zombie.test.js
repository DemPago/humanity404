// Quadri zombie: un tetto unisce le due colonne e sotto ci sono tre zombie in piu', senza pedane speciali sopra.
'use strict';
const load = require('./harness');

load().run(`for (let n = 6; n < 50; n += 10) {
  newGame(1, n); assert([9, 10, 11, 12, 13, 14, 15].every((c) => grid[15][c] === '='), lab(n) + ' senza tetto');
  assert(grid[15][8] === '#' && grid[15][16] === '#');
  assert(enemies.filter((e) => Math.abs(e.y + e.h - 18 * T) < 2 && e.x > 9 * T && e.x < 16 * T).length >= 3, lab(n) + ' casetta vuota');
  assert(!pedane.some((q) => q.r === 15));
  for (let f = 0; f < 600; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); for (const e of enemies) assert(Number.isFinite(e.x + e.y)); }
}`);
console.log('test casetta degli zombie ok');
