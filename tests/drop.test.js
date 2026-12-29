// Due volte giu': si scende di un piano.
'use strict';
const load = require('./harness');

load().run(`newGame(2, 0);
for (const i of [0, 1]) {
  startLevel(0); enemies = []; const p = players[i], k = CTRL[i];
  // una piattaforma sottile qualsiasi, non all'ultimo piano
  const [r, a] = LV[0].plat.find(([y]) => y < nr - 1);
  const su = () => { p.x = a * T + 4; p.y = r * T - p.h; p.vx = p.vy = 0; p.tapGiu = p.giuT = 0; for (let f = 0; f < 5; f++) updPlayer(p, 1 / 60); assert(p.ground); };
  const tocco = () => { hit[k.d] = true; updPlayer(p, 1 / 60); delete hit[k.d]; };
  const passa = (n) => { for (let f = 0; f < n; f++) updPlayer(p, 1 / 60); };
  su(); tocco(); passa(60); assert.equal(p.y + p.h, r * T, 'un solo tocco non deve far scendere');
  su(); tocco(); passa(40); tocco(); passa(5); assert.equal(p.y + p.h, r * T, 'due tocchi lenti non contano');
  su(); tocco(); passa(4); tocco(); passa(90); assert(p.y + p.h > r * T + 8 && p.ground, 'non e\\' sceso: ' + (p.y + p.h));
  assert.equal(p.armaT > 0, false); assert(!p.bomb);
}
// dal pavimento non si esce dallo schermo
const p = players[0]; startLevel(0); enemies = []; p.x = 5 * T; p.y = (nr - 1) * T - p.h; p.vy = 0; updPlayer(p, 1 / 60);
for (let t = 0; t < 2; t++) { hit[CTRL[0].d] = true; updPlayer(p, 1 / 60); delete hit[CTRL[0].d]; }
for (let f = 0; f < 60; f++) updPlayer(p, 1 / 60); assert.equal(p.y + p.h, (nr - 1) * T);
// dalla scala mobile si puo' scendere
startLevel(1); enemies = []; const q = LV[1].rampe[0], x = (q.xt + q.xb) / 2; p.x = x - p.w / 2; p.y = rampY(q, x) - p.h; p.vy = 0; p.tapGiu = p.giuT = 0; updPlayer(p, 1 / 60); assert(p.rampa);
for (let t = 0; t < 2; t++) { hit[CTRL[0].d] = true; updPlayer(p, 1 / 60); delete hit[CTRL[0].d]; }
for (let f = 0; f < 60; f++) updPlayer(p, 1 / 60); assert(!p.rampa && p.y + p.h > rampY(q, x) + 8);`);
console.log('test discesa ok');
