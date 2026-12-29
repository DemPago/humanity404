// Quadro 6: ogni varco porta al suo gemello; sullo stesso muro si esce camminando al contrario.
'use strict';
const load = require('./harness');

load().run(`const viste = new Set();
for (let n = 5; n < 50; n += 10) {
  const L = LV[n]; viste.add(JSON.stringify(L.portali));
  for (let id = 1; id <= 4; id++) {
    newGame(1, n); const p = players[0]; enemies = []; p.imT = 999;
    const destra = id % 2 === 0, [a, b] = L.varchi[(id - 1) >> 1], verso = gemello(id), [c, d] = L.varchi[(verso - 1) >> 1];
    p.x = destra ? W - p.w - 2 : 2; p.y = (b + 1) * T - p.h; p.vx = p.vy = 0;
    const tasto = destra ? CTRL[0].r : CTRL[0].l; keys[tasto] = true; const x0 = p.x;
    let f = 0; while (f++ < 60 && Math.abs(p.x - x0) < 6 + W / 2 && !p.capovolto && Math.abs(p.y + p.h - (b + 1) * T) < 40) updPlayer(p, 1 / 60);
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    assert((verso % 2 === 0) === cx > W / 2, lab(n) + ' dal varco ' + id + ' esce dal muro sbagliato: ' + cx);
    assert(cy > c * T - 20 && cy < (d + 1) * T + 20, lab(n) + ' dal varco ' + id + ' esce alla quota sbagliata: ' + cy / T);
    // tenendo premuto ci si allontana dal muro; lasciando, il tasto torna normale
    const x1 = p.x; for (let k = 0; k < 8; k++) updPlayer(p, 1 / 60);
    assert(verso % 2 === 0 ? p.x < x1 : p.x > x1, lab(n) + ' varco ' + id + ': torna subito indietro');
    keys[tasto] = false; updPlayer(p, 1 / 60); assert(!p.capovolto);
  }
  newGame(1, n); for (let f = 0; f < 2400; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60);
    for (const o of [...enemies, ...items]) assert(o.x + o.w / 2 >= -1 && o.x + o.w / 2 <= W + 1 && Number.isFinite(o.y), lab(n) + ' fuori dal quadro'); if (state !== 'play') break; }
}
assert.equal(viste.size, 3);`);
console.log('test portali ok');
