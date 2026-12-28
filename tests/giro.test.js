// Quadro 3: dal pavimento, camminando soltanto, si sale con quattro scale e si scende con quattro scivoli.
'use strict';
const load = require('./harness');

load().run(`for (const z of [0, 1, 2, 3, 4]) {
  newGame(1, z * 10 + 2); const p = players[0], specchio = (z >> 1) % 2 === 1; enemies = []; p.imT = 999;
  const col = (c) => (specchio ? 25 - c : c), x = () => (p.x + p.w / 2) / T;
  p.x = col(11) * T - p.w / 2; p.y = 18 * T - p.h; p.vx = p.vy = 0;
  // cammina verso la colonna data finche' non ci arriva alla riga attesa
  const va = (c, riga) => {
    const meta = col(c), tasto = meta > x() ? CTRL[0].r : CTRL[0].l; keys[tasto] = true;
    let f = 0; while (f < 400 && !(Math.abs(p.y + p.h - riga * T) < 2 && Math.abs(x() - meta) < 0.6)) { updPlayer(p, 1 / 60); f++; }
    keys[tasto] = false; assert(f < 400, lab(lvl) + ' non arriva a ' + [c, riga] + ': ' + [x(), (p.y + p.h) / T]);
  };
  va(2, 15); va(10, 12); va(2, 9); va(10, 6);   // su con le scale
  va(22.8, 9); va(15, 12); va(22.8, 15); va(13, 18);   // giu' con gli scivoli
}`);
console.log('test giro del quadro 3 ok');
