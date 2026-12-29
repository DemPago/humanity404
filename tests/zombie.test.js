// Quadri zombie: un tetto che cede unisce le due colonne; sotto ci sono solo tre zombie che sputano.
'use strict';
const load = require('./harness');

load().run(`for (let n = 6; n < 50; n += 10) { if (LV[n].soldati) continue;
  newGame(1, n); assert([9, 10, 11, 12, 13, 14, 15].every((c) => grid[15][c] === '='), lab(n) + ' senza tetto');
  assert(grid[15][8] === '#' && grid[15][16] === '#');
  const dentro = enemies.filter((e) => Math.abs(e.y + e.h - 18 * T) < 2 && e.x > 9 * T && e.x < 16 * T);
  assert(dentro.length === 3 && dentro.every((e) => e.t === 's'), lab(n) + ' nella casetta: ' + dentro.map((e) => e.t));
  // il tetto cede quando ci si sale, poi torna
  const p = players[0], tutti = enemies; enemies = []; p.imT = 999; p.x = 12 * T; p.y = 15 * T - p.h; p.vx = p.vy = 0;
  for (let f = 0; f < 60; f++) { updPlayer(p, 1 / 60); pedaneStep(1 / 60); }
  assert(grid[15][12] === '.' && p.y + p.h > 15 * T, lab(n) + ' il tetto non cede');
  enemies = tutti;
  for (let f = 0; f < 600; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); for (const e of enemies) assert(Number.isFinite(e.x + e.y)); }
}`);
console.log('test casetta degli zombie ok');
