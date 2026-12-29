// Un nemico tenuto sopra la testa non finisce mai oltre il soffitto quando si risveglia o quando il principe viene colpito.
'use strict';
const load = require('./harness');

load().run(`for (let n = 0; n < 50; n++) {
  if (LV[n].rain) continue;
  for (const come of ['risveglio', 'colpito']) {
    newGame(1, n); const p = players[0], e = enemies.find((q) => q.t !== 'c' && q.t !== 'boss'); if (!e) continue; enemies = [e];
    p.x = 12 * T; p.y = 2 * T - p.h; p.vy = 0; p.imT = 0; p.inv = 0;
    e.st = 'held'; e.owner = p; p.hold = e; e.ballT = 5; updEnemy(e, 1 / 60); assert(e.y < T, lab(n) + ' premessa ' + e.t + ' y=' + e.y + ' h=' + e.h + ' ph=' + p.h);
    if (come === 'risveglio') { e.ballT = 0.01; updEnemy(e, 1 / 60); } else { hurt(p, 1); }
    assert(!p.hold && e.y >= T, lab(n) + ' ' + come + ': nemico sopra il soffitto, y=' + e.y);
  }
}`);
console.log('test soffitto ok');
