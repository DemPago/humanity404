// Finito il bonus stage compare la schermata, poi si torna al quadro.
'use strict';
const load = require('./harness');

load().run(`for (const come of ['vinto', 'tempo']) {
  newGame(1, 2); wantBonus = players[0]; enterBonus(); bonus.intro = 0; openRoom(); introT = 0;
  if (come === 'vinto') enemies = []; else bonus.t = 0.001;
  update(1 / 60); assert(bonus && bonus.fine > 0 && bonus.vinto === (come === 'vinto'), come);
  if (come === 'vinto') assert(bonus.punti >= 5000);
  for (let f = 0; f < 60 * 3; f++) { update(1 / 60); draw(f / 60); } assert(bonus, 'la schermata dura troppo poco');
  for (let f = 0; f < 30; f++) update(1 / 60); assert(!bonus && lvl === 2 && !LV[lvl].bonus, 'non torna al quadro');
}`);
console.log('test fine bonus ok');
