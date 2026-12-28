// Torri: una diversa per mondo, ogni piattaforma raggiungibile, un terzo che cede, bandiere su appoggi solidi.
'use strict';
const load = require('./harness');

load().run(`const torri = LV.filter((L) => L.rain);
assert.equal(new Set(torri.map((L) => JSON.stringify(L.plat))).size, 5);
for (let n = 7; n < 50; n += 10) {
  newGame(1, n); const L = LV[n];
  for (const [r, a, b] of L.plat) if (r < 42) assert(L.plat.some(([s, c, d]) => s === r + 3 && c - b <= 4 && a - d <= 4), lab(n) + ' irraggiungibile: ' + [r, a, b]);
  for (const r of [...CPS, 6]) assert(!pedane.some((q) => q.tipo === 'friabile' && q.r === r), lab(n) + ' bandiera su pedana che cede');
  const cede = pedane.filter((q) => q.tipo === 'friabile'); assert.equal(cede.length, 9);
  for (const q of cede) { const [, a, b] = L.plat.find(([r, c, d]) => r === q.r && q.a >= c && q.b <= d); assert(q.b - q.a + 1 < b - a + 1); }
  assert(L.plat.some(([r, a, b]) => r === 6 && L.door[1] >= a && L.door[1] <= b), lab(n) + ' porta nel vuoto');
  // la parte che cede e' esattamente uno dei moduli disegnati
  for (const q of cede) { const [, a, b] = L.plat.find(([r, c, d]) => r === q.r && q.a >= c && q.b <= d); assert(moduli(a, b).some(([c, passo]) => c === q.a && passo === q.b - q.a + 1), lab(n) + ' modulo storto: ' + [q.r, a, b, q.a, q.b]); }
  for (let f = 0; f < 600; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); }
}`);
console.log('test torri ok');
