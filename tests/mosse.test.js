// Ogni mini-boss ha una seconda mossa, il laser colpisce, e chi si rifugia in alto viene raggiunto.
'use strict';
const load = require('./harness');

load().run(`const mini = (n, dove, secondi, guarda) => { newGame(1, n); const p = players[0], b = enemies.find((e) => e.t === 'c' || e.t === 'boss'); const [col, riga] = dove(b);
  for (let f = 0; f < 60 * secondi; f++) { p.imT = 99; p.x = col * T; p.y = riga * T - p.h; p.vy = 0; b.hp = b.maxHp; update(1 / 60); draw(f / 60); guarda(b, p, f); } };
const inBasso = () => [3, 18], inCima = () => { const s = [...LV[lvl].plat].sort((a, c) => a[0] - c[0])[0]; return [Math.floor((s[1] + s[2]) / 2), s[0]]; };
for (const [n, nuova, dove] of [[4, 'jump', inCima], [14, 'ingranaggi', inCima], [24, 'semafori', inBasso], [34, 'jump', inBasso], [44, 'charge', () => [12, 18]]]) {
  const viste = new Set(); mini(n, dove, 30, (b) => { if (b.act) viste.add(b.act); }); assert(viste.has(nuova), lab(n) + ' non fa ' + nuova + ': ' + [...viste]);
}
// chi sta in cima viene raggiunto
for (const n of [4, 19, 34]) { let minimo = 1e9; mini(n, inCima, 20, (b, p) => { if (b.ground) minimo = Math.min(minimo, b.y + b.h - p.y - p.h); }); assert(minimo <= 5, lab(n) + ' non sale: ' + minimo); }
// il laser colpisce chi sta sullo stesso piano
{ newGame(1, 24); const p = players[0], b = enemies.find((e) => e.t === 'c'); enemies = [b]; p.x = 3 * T; b.cd = 0; b.giro = 0; let y = null;
  for (let f = 0; f < 240 && y == null; f++) { p.imT = 99; update(1 / 60); const q = bolts.find((x) => x.k === 'laser'); if (q) y = b.y + b.h - q.y; } assert(y != null && y - 5 < p.h, 'il laser passa sopra la testa: ' + y); }`);
console.log('test mosse ok');
