// Nastro, molla e pedana che si sbriciola.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); const p = players[0];
startLevel(0); assert(!pedane.length);
const tipi = new Set(); let con = 0;
LV.forEach((L, i) => { startLevel(i); if (L.boss || L.mini) assert(L.rain || i === 4 || i === 24 || !pedane.length, 'pedane nel quadro ' + i); if (!L.rain && i !== 4 && i !== 24 && i !== 33 && i % 10 !== 2 && i < 50) assert(pedane.length <= (L.zombie ? 2 : 1), 'troppe pedane nel quadro ' + i); if (pedane.length) con++; pedane.forEach((q) => tipi.add(q.tipo)); draw(1); });
assert(con >= 20 && tipi.size === 3, con + ' ' + [...tipi]);
const trova = (t) => { for (let i = 1; i < LV.length; i++) { startLevel(i); const q = pedane.find((x) => x.tipo === t); if (q) { enemies = []; items = []; p.imT = 999; p.x = (q.a + q.b + 1) / 2 * T - p.w / 2; p.y = q.r * T - p.h; p.vy = 0; p.rampa = null; return q; } } };
const passo = (n) => { for (let f = 0; f < n; f++) { updPlayer(p, 1 / 60); pedaneStep(1 / 60); } };
let q = trova('nastro'); passo(2); const x0 = p.x; passo(30); assert((p.x - x0) * q.dir > 25, 'il nastro non trascina');
q = trova('molla'); const y0 = p.y; p.y -= 40; p.ground = false; let alto = p.y; for (let f = 0; f < 40; f++) { passo(1); alto = Math.min(alto, p.y); } assert(y0 - alto > 150, 'la molla non lancia: ' + (y0 - alto));
q = trova('friabile'); draw(1); q.t = 0.5; draw(1.1); q.t = 0.2; draw(1.2); q.via = 3.2; draw(1.3); q.via = 1.5; draw(1.4); q.via = 0.2; draw(1.5); q.via = 0; q.t = null;
q = trova('friabile'); passo(20); assert(grid[q.r][q.a] === '='); passo(40); assert(grid[q.r][q.a] === '.' && p.y + p.h > q.r * T, 'non crolla'); draw(2); passo(260); assert(grid[q.r][q.a] === '=', 'non ritorna');`);
console.log('test pedane ok');

// primo mini-boss: due nastri a meta' altezza, con un robottino ciascuno che ci viene trascinato
load().run(`newGame(1, 4); assert.equal(pedane.filter((q) => q.tipo === 'nastro' && q.r === 9).length, 2); assert.equal(enemies.filter((e) => e.t === 'w').length, 4);
for (let f = 0; f < 120; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); }`);
console.log('test nastri del mini-boss ok');

// ogni pezzo speciale si vede: la molla e il nastro disegnano il loro sprite in ogni quadro che li ha
load().run(`let visti = []; const vero = spr; spr = (k, ...a) => { visti.push(k); return vero(k, ...a); };
const veroNastro = drawNastro; drawNastro = (...a) => { visti.push('nastro'); return veroNastro(...a); };
newGame(1, 0); for (let i = 1; i < LV.length; i++) {
  startLevel(i); visti = []; camY = 0; drawPedane();
  for (const q of pedane) if (q.tipo !== 'friabile') { if (q.tipo === 'molla') assert(visti.includes('molla' + (zoneOf(i) + 1)), 'molla invisibile in ' + lab(i)); else assert(visti.includes('nastro'), 'nastro invisibile in ' + lab(i)); }
}`);
console.log('test pezzi visibili ok');
