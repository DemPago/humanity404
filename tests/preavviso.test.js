// Chi spara a tempo avvisa prima; i soldati compaiono in piu' quadri; l'A.I.D.A. finale cancella piattaforme ed evoca i classici.
'use strict';
const load = require('./harness');

load().run(`for (const t of ['s', 't', 'h', 'q', 'd', 'y', 'v']) {
  newGame(1, 0); const p = players[0]; const e = mkEnemy(t, 17, 13); enemies = [e]; bolts = []; let avviso = 0, colpi = 0;
  for (let f = 0; f < 60 * 15; f++) { p.imT = 99; p.x = 4 * T; p.y = 18 * T - p.h; const prima = bolts.length, era = avviso; update(1 / 60); draw(f / 60);
    if (bolts.length > prima) { assert(era >= 15, t + ' spara senza avviso (' + era + ')'); colpi++; avviso = 0; } if (inMira(e)) avviso++; else if (bolts.length <= prima) avviso = 0; }
  assert(colpi > 0, t + ' non spara');
}
const conSoldati = LV.filter((v) => (v.en || []).some((q) => SOLDATI[q[0]])); assert(conSoldati.length >= 6, 'soldati solo in ' + conSoldati.length);
startLevel(59); assert(LV[59].final); const b = enemies[0], p = players[0]; let cancellate = 0, evocati = 0, piene = grid.map((r) => r.join('')).join();
for (let f = 0; f < 60 * 60; f++) { p.imT = 99; b.hp = b.maxHp; update(1 / 60); draw(f / 60); cancellate = Math.max(cancellate, pedane.length); const n = enemies.filter((o) => EVOCATI.includes(o.t) && !o.dead).length; assert(n <= 2); evocati = Math.max(evocati, n); }
assert(cancellate > 0, 'non cancella mai'); assert(evocati > 0, 'non evoca mai');
// le pagine tornano come prima
b.dead = true; enemies = [{ dead: false, x: 0, y: 0, w: 1, h: 1, st: 'x' }]; enemies = [mkEnemy('w', 17, 12)]; for (let f = 0; f < 60 * 6; f++) { p.imT = 99; update(1 / 60); } assert.equal(pedane.length, 0); assert.equal(grid.map((r) => r.join('')).join(), piene);
startLevel(49); assert.equal(bossArt().ai, aida, 'al 5-10 niente mosse nuove');`);
console.log('test preavviso ok');
