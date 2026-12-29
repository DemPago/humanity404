// Scale e scivoli devono toccare un piano vero sia in cima sia in fondo; gli scivoli hanno piano anche sotto la parte bassa.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); let quante = 0;
for (let n = 0; n < LV.length; n++) {
  startLevel(n); for (const q of (LV[n].rampe || []).filter((r) => r.tipo !== 'pendio')) {
    quante++;
    for (const [x, y] of [[q.xt, q.yt], [q.xb, q.yb]]) { const r = y / T, c = x / T; assert(grid[r] && (grid[r][c] !== '.' || grid[r][c - 1] !== '.'), 'attacco nel vuoto nel ' + lab(n) + ': ' + [q.tipo, c, r]); }
    if (q.tipo === 'scivolo') { const d = Math.sign(q.xt - q.xb), c = q.xb / T - (d < 0 ? 1 : 0); for (const k of [0, 1]) assert(grid[q.yb / T][c + d * k] !== '.', 'sotto lo scivolo manca il piano nel ' + lab(n)); }
  }
}
assert(quante > 20);`);
console.log('test attacchi ok');
