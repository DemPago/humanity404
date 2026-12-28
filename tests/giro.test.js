// Quadri 2 e 3: le scale portano su a piedi, ogni piattaforma e' raggiungibile, pochi pezzi speciali e poche rampe.
'use strict';
const load = require('./harness');

load().run(`for (let z = 0; z < 5; z++) for (const q3 of [false, true]) {
  const n = z * 10 + (q3 ? 2 : 1), L = LV[n]; newGame(1, n); const p = players[0]; enemies = []; p.imT = 999;
  assert.equal(L.rampe.length, q3 ? 4 : 2); if (q3) assert.deepEqual(pedane.map((q) => q.tipo).sort(), ascensori.length ? ['molla', 'molla', 'nastro', 'nastro'] : ['friabile', 'molla', 'nastro']); else assert.equal(pedane.length, 1);
  // le scale: partendo dal piede e camminando si arriva in cima
  for (const r of L.rampe.filter((q) => q.tipo === 'scala')) {
    const su = Math.sign(r.xt - r.xb), tasto = su > 0 ? CTRL[0].r : CTRL[0].l;
    startLevel(n); enemies = []; p.imT = 999; p.x = r.xb - su * 20 - p.w / 2; p.y = r.yb - p.h; p.vx = p.vy = 0; p.rampa = null; keys[tasto] = true;
    let f = 0; while (f++ < 400 && (p.x + p.w / 2 - r.xt) * su < 16) updPlayer(p, 1 / 60);
    keys[tasto] = false; assert(Math.abs(p.y + p.h - r.yt) < 2, lab(n) + ' scala che non porta su: ' + (p.y + p.h) / T);
  }
  // con i salti (3 righe, 3 caselle di vuoto) e le scale si arriva ovunque
  const A = L.ascensore, piani = L.plat.concat(A ? [[A.basso, A.a, A.b], [A.alto, A.a, A.b]] : []);
  const presi = [[18, 1, 23]]; let cambiato = true;
  while (cambiato) { cambiato = false; for (const s of piani) {
    if (presi.includes(s)) continue; const [r, a, b] = s;
    const sale = A && r === A.alto && a === A.a && presi.some(([r2, c]) => r2 === A.basso && c === A.a);
    const scala = L.rampe.some((q) => q.tipo === 'scala' && q.yt === r * T && q.xt >= a * T && q.xt <= (b + 1) * T && presi.some(([r2]) => r2 * T === q.yb));
    if (sale || scala || presi.some(([r2, c, d]) => r2 - r <= 3 && a - d <= (q3 ? 4 : 3) && c - b <= (q3 ? 4 : 3))) { presi.push(s); cambiato = true; }
  } }
  assert.equal(presi.length, piani.length + 1, lab(n) + ' piattaforme irraggiungibili');
}`);
// al centro si sale dritti, un piano alla volta
load().run(`for (const n of [11, 31]) { newGame(1, n); const p = players[0]; enemies = []; p.imT = 999; p.x = 11 * T; p.y = 15 * T - p.h; p.vx = p.vy = 0;
  for (const riga of [12, 9]) { for (let f = 0; f < 20; f++) updPlayer(p, 1 / 60); hit[CTRL[0].j] = true; keys[CTRL[0].j] = true; for (let f = 0; f < 60; f++) { updPlayer(p, 1 / 60); delete hit[CTRL[0].j]; } delete keys[CTRL[0].j];
    assert(Math.abs(p.y + p.h - riga * T) < 2, lab(n) + ' non sale al centro: ' + (p.y + p.h) / T); p.x = 11 * T; p.nastro = 0; } }`);
console.log('test giro del quadri 2 e 3 ok');
