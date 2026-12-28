// Quadro 3: le scale portano su a piedi, ogni piattaforma e' raggiungibile, tre pezzi speciali e solo quattro rampe.
'use strict';
const load = require('./harness');

load().run(`for (const z of [0, 1, 2, 3, 4]) {
  const n = z * 10 + 2, L = LV[n]; newGame(1, n); const p = players[0]; enemies = []; p.imT = 999;
  assert.equal(L.rampe.length, 4); assert.deepEqual(pedane.map((q) => q.tipo).sort(), ['friabile', 'molla', 'nastro']);
  // le due scale: partendo dal pavimento e camminando si arriva in cima
  for (const r of L.rampe.filter((q) => q.tipo === 'scala')) {
    const su = Math.sign(r.xt - r.xb), tasto = su > 0 ? CTRL[0].r : CTRL[0].l;
    startLevel(n); enemies = []; p.imT = 999; p.x = r.xb - su * 20 - p.w / 2; p.y = 18 * T - p.h; p.vx = p.vy = 0; p.rampa = null; keys[tasto] = true;
    let f = 0; while (f++ < 400 && (p.x + p.w / 2 - r.xt) * su < 16) updPlayer(p, 1 / 60);
    keys[tasto] = false; assert(Math.abs(p.y + p.h - r.yt) < 2, lab(n) + ' scala che non porta su: ' + (p.y + p.h) / T);
  }
  // con i salti (3 righe, 3 caselle di vuoto) e le scale si arriva ovunque
  const presi = [[18, 1, 23]]; let cambiato = true;
  while (cambiato) { cambiato = false; for (const s of L.plat) {
    if (presi.includes(s)) continue; const [r, a, b] = s;
    if (presi.some(([r2, c, d]) => r2 - r <= 3 && a - d <= 4 && c - b <= 4)) { presi.push(s); cambiato = true; }
  } }
  assert.equal(presi.length, L.plat.length + 1, lab(n) + ' piattaforme irraggiungibili');
}`);
console.log('test giro del quadro 3 ok');
