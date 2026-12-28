// Lancio: la sfera di qualunque nemico, lanciata da una piattaforma, resta su quella piattaforma.
'use strict';
const load = require('./harness');
const { run } = load();

run(`const tipi = ['w','j','s','a','f','m','n','k','r','t','y','g','h','v','x','q','d','p','g0','g1'], giu = [];
for (const t of tipi) for (const face of [-1, 1]) {
  newGame(1, 0); const p = players[0]; const [r, a, b] = LV[0].plat[0];
  p.x = (a + b) / 2 * T; p.y = r * T - p.h; p.face = face; p.ground = true;
  const e = mkEnemy(t, 3, 3); e.st = 'held'; e.owner = p; p.hold = e; enemies = [e];
  throwBall(p); for (let f = 0; f < 12; f++) updEnemy(e, 1 / 60);
  if (e.y + e.h > r * T + 1) giu.push(t + ' alto ' + e.h);
}
assert.deepStrictEqual([...new Set(giu)], [], 'cadono attraverso la piattaforma');`);
console.log('test lancio ok');
