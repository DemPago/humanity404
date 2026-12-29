// Tornando dal quadro bonus devono esserci ancora ascensore, molle, nastri e piattaforme che crollano.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); for (const n of [2, 22, 42]) {
  startLevel(n); const asc = JSON.stringify(ascensori), ped = JSON.stringify(pedane); assert(ascensori.length === 1 && pedane.length, 'quadro senza pezzi ' + lab(n));
  wantBonus = players[0]; enterBonus(); openRoom(); assert.equal(ascensori.length, 0); enemies = []; exitBonus(); draw(1);
  assert.equal(lvl, n); assert.equal(JSON.stringify(ascensori), asc, 'ascensore perso nel ' + lab(n)); assert.equal(JSON.stringify(pedane), ped, 'pedane perse nel ' + lab(n));
}`);
console.log('test ritorno dal bonus ok');
