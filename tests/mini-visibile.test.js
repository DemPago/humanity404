// Il mini-boss non sale mai sotto la barra dei punti (tranne mentre rientra cadendo dal varco in alto).
'use strict';
const load = require('./harness');

load().run(`for (let n = 4; n < 50; n += 10) {
  newGame(1, n); const e = enemies.find((q) => q.t === 'c'), p = players[0];
  for (let f = 0; f < 60 * 90 && !e.dead && state === 'play'; f++) {
    p.imT = 99; if (f % 240 === 0) { const [r, a] = LV[n].plat[Math.floor(f / 240) % LV[n].plat.length]; p.x = (a + 1) * T; p.y = r * T - p.h; }
    update(1 / 60);
    if (e.ground) assert(e.y + e.h - 120 >= 31, lab(n) + ' mini-boss fermo troppo in alto: ' + (e.y + e.h - 120));
    if (e.vy < 0) assert(e.y + e.h - 120 >= 31, lab(n) + ' mini-boss salta troppo in alto');
  }
}`);
console.log('test mini-boss visibile ok');
