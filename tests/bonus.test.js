// Bonus stage: una volta per mondo, mai in due quadri di seguito; ?bonus=1 vale solo per il primo quadro.
'use strict';
const load = require('./harness');

load().run(`for (let prova = 0; prova < 40; prova++) {
  newGame(1, 0); const quando = [];
  for (let n = 0; n < 50; n++) {
    startLevel(n); items = [];
    const p = players[0];
    for (let k = 0; k < 6; k++) {
      dropItem(p.x + 10, p.y + 15);
      const pugno = items.find((i) => i.t === 'pg');
      // ogni tanto il pugno non viene raccolto: deve ricomparire piu' avanti
      if (pugno && Math.random() < 0.3) { pugno.dead = true; items = []; continue; }
      if (pugno) { wantBonus = p; enterBonus(); quando.push(n); bonus = null; }
      items = [];
    }
  }
  const mondi = quando.map(zoneOf);
  assert.equal(new Set(mondi).size, mondi.length, 'due volte nello stesso mondo: ' + quando);
  assert.equal(mondi.length, 5, 'un mondo senza bonus: ' + quando);
  assert(quando.every((n, i) => !i || n - quando[i - 1] > 1), 'due quadri di seguito: ' + quando);
  assert(quando.every((n) => !LV[n].boss && !LV[n].mini), 'in un quadro boss: ' + quando);
}`);

load('?bonus=1').run(`newGame(1, 0); assert(items.some((i) => i.t === 'pg')); startLevel(1); assert(!items.some((i) => i.t === 'pg'), 'il parametro di prova vale solo al primo quadro');`);
console.log('test bonus ok');
