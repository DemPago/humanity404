// Quadro 3: dal pavimento, camminando soltanto, si sale con le due scale e si scende dallo scivolo.
'use strict';
const load = require('./harness');

load().run(`for (let z = 0; z < 5; z++) {
  newGame(1, z * 10 + 2); const p = players[0], specchio = z % 2 === 1; enemies = []; p.imT = 999;
  const avanti = specchio ? CTRL[0].l : CTRL[0].r;
  p.x = (specchio ? 25 - 2.5 : 2.5) * T - p.w / 2; p.y = 18 * T - p.h; p.vx = p.vy = 0; keys[avanti] = true;
  let alto = p.y; for (let f = 0; f < 600; f++) { updPlayer(p, 1 / 60); alto = Math.min(alto, p.y); }
  keys[avanti] = false;
  assert(alto + p.h <= 6 * T + 2, lab(lvl) + ' non arriva in cima: ' + (alto + p.h));
  assert(Math.abs(p.y + p.h - 18 * T) < 2, lab(lvl) + ' non torna a terra: ' + (p.y + p.h));
}`);
console.log('test giro del quadro 3 ok');
