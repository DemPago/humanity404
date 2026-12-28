// Arene dei boss: piattaforme fino in alto, tutte raggiungibili salendo di 3 righe alla volta.
'use strict';
const load = require('./harness');

load().run(`for (const [i, L] of LV.entries()) {
  if (!L.mini && !L.boss) continue;
  assert(Math.min(...L.plat.map((p) => p[0])) === 3, 'arena bassa: ' + i);
  for (const [r, a, b] of L.plat) if (r < 15) assert(L.plat.some(([s, c, d]) => s === r + 3 && c - b <= 4 && a - d <= 4), 'piattaforma irraggiungibile ' + i + ': ' + [r, a, b]);
}`);
console.log('test arene ok');
