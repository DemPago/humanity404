// Quadro 3: dal pavimento, camminando soltanto, si sale con le due scale e si scende dallo scivolo.
'use strict';
const load = require('./harness');

load().run(`for (const z of [0, 2, 4]) {
  newGame(1, z * 10 + 2); const p = players[0], specchio = (z >> 1) % 2 === 1; enemies = []; p.imT = 999;
  const destra = specchio ? CTRL[0].l : CTRL[0].r, sinistra = specchio ? CTRL[0].r : CTRL[0].l;
  p.x = (specchio ? 25 - 12.5 : 12.5) * T - p.w / 2; p.y = 18 * T - p.h; p.vx = p.vy = 0; keys[sinistra] = true;
  let alto = p.y; for (let f = 0; f < 240; f++) { updPlayer(p, 1 / 60); alto = Math.min(alto, p.y); }
  keys[sinistra] = false; assert(Math.abs(p.y + p.h - 12 * T) < 2, lab(lvl) + ' non arriva al pianerottolo: ' + (p.y + p.h));
  keys[destra] = true; for (let f = 0; f < 420; f++) { updPlayer(p, 1 / 60); alto = Math.min(alto, p.y); }
  keys[destra] = false;
  assert(alto + p.h <= 6 * T + 2, lab(lvl) + ' non arriva in cima: ' + (alto + p.h));
  assert(Math.abs(p.y + p.h - 18 * T) < 2, lab(lvl) + ' non torna a terra: ' + (p.y + p.h));
}`);
console.log('test giro del quadro 3 ok');
