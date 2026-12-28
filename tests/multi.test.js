// Uccisioni multiple: nome giusto e voce una volta sola.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); const p = players[0], by = { owner: p, chain: 0, vx: 0 };
const nomi = [];
for (let i = 1; i <= 6; i++) {
  const e = mkEnemy('w', 5, 5 + i); enemies.push(e); killBot(e, by);
  const m = fx.filter((f) => f.k === 'multi'); if (i === 1) assert(!m.length); else { assert(m.length === 1 && m[0].n === i); nomi.push(multiDi(i)[0]); }
  draw(1);
}
assert.deepEqual(nomi, ['DOPPIO CRASH!', 'TRIPLO BUG!', 'BLACKOUT!', 'ERRORE 404!', 'ERRORE 404!']);
for (let f = 0; f < 150; f++) fxStep(1 / 60);
assert(!fx.some((f) => f.k === 'multi'));
// ogni modalita' ha quattro diciture sue, tutte diverse
assert.deepEqual(Object.keys(MULTI), MODI.map((m) => m.id));
assert.equal(new Set(Object.values(MULTI).flat().map((x) => x[0])).size, 12);
modo = 'time'; assert.equal(multiDi(3)[0], 'TRIPLO TURBO!'); modo = 'coin'; assert.equal(multiDi(9)[0], 'BANCO SBANCATO!');
assert.equal(daLeggere('JACKPOT!'), 'gèc pot!'); assert.equal(daLeggere('ERRORE 404!'), 'errore quattro zero quattro!');`);
console.log('test multi ok');
