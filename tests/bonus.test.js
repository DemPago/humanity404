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

// Humanity: chi ha preso il pugno diventa la principessa, solo per la durata del bonus.
load().run(`newGame(2, 0); const [p, q] = players; p.dark = true;
wantBonus = q; enterBonus(); bonus.intro = 0; openRoom(); assert(q.hum && !p.hum);
// un fendente trapassa la fila e elimina al primo colpo, anche le sfere; l'altro principe spara come sempre
enemies = [mkEnemy('g0', 17, 9), mkEnemy('g1', 17, 11), mkEnemy('g2', 17, 13)]; enemies[1].st = 'ball'; enemies.forEach((e) => { e.vx = 0; });
q.x = 6 * T; q.y = 18 * T - q.h; q.face = 1; q.shotCd = 0; keys.KeyW = keys.KeyF = false; keys[CTRL[1].s] = true; updPlayer(q, 1 / 60); keys[CTRL[1].s] = false;
assert(shots.length === 1 && shots[0].lance); draw(1);
const bersagli = enemies.slice(); for (let i = 0; i < 240; i++) { p.imT = q.imT = 9; update(1 / 60); draw(i / 60); if (!bonus) break; }
assert(bersagli.every((e) => e.dead), 'la lancia non ha eliminato tutto');
assert(!bonus && !q.hum && !p.hum && p.dark, 'finito il bonus tornano i principi');
wantBonus = p; enterBonus(); openRoom(); assert(p.hum); startLevel(1); assert(!p.hum);`);
console.log('test Humanity ok');
