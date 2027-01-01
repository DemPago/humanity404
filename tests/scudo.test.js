// Lo scudo si rompe in tre colpi, anche di fronte; poi il robot e' indifeso.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); const p = players[0]; const a = mkEnemy('a', 17, 8); a.dir = -1; enemies = [a]; a.corazza = CORAZZA;
for (let i = 0; i < 3; i++) shotHit(a, { o: p, vx: 1, x: 0, y: 0 }); assert(a.senza && !a.corazza, 'lo scudo doveva rompersi'); assert(fx.some((f) => f.k === 'pezzi' && f.key === 'scudoc'));
assert.equal(sprDef(a).k, 'scudono'); draw(1); shotHit(a, { o: p, vx: 1, x: 0, y: 0 }); assert.equal(a.ch, 1, 'senza scudo il colpo di fronte entra');
const d = mkEnemy('a', 17, 8); d.dir = -1; d.corazza = CORAZZA; enemies = [d]; stordisci(d, p, 6, 1); assert(d.senza, 'il disco di fronte rompe lo scudo'); stordisci(d, p, 6, 1); assert(d.stordito > 0);
let visti = 0; for (let n = 0; n < LV.length; n++) { newGame(1, n); if (LV[n].zombie) continue; for (const e of enemies) if (e.t === 'a') { visti++; assert.equal(e.corazza, CORAZZA, 'scudo non rompibile nel ' + lab(n)); } } assert(visti > 0);`);
console.log('test scudo ok');
