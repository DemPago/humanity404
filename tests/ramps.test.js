// Scale mobili e scivoli: almeno uno di ciascuno per mondo; la scala porta su, lo scivolo porta giu', si puo' saltare.
'use strict';
const load = require('./harness');

load().run(`for (let z = 0; z < 5; z++) for (const [q, tipo] of [[1, 'scala'], [2, 'scivolo']]) {
  const n = z * 10 + q, L = LV[n]; assert(L.rampe && L.rampe[0].tipo === tipo, lab(n) + ' senza ' + tipo);
  const r = L.rampe[0];
  newGame(1, n); const p = players[0]; p.imT = 999; enemies = [];
  // fermo sulla rampa, senza toccare i tasti
  const via = tipo === 'scala' ? 0.85 : 0.15, x = r.xt + (r.xb - r.xt) * via;
  p.x = x - p.w / 2; p.y = rampY(r, x) - p.h; p.vy = 0; const y0 = p.y;
  let salita = 0; for (let f = 0; f < 200; f++) { updPlayer(p, 1 / 60); salita = Math.max(salita, y0 - p.y); }
  if (tipo === 'scala') { assert(p.y + p.h <= r.yt + 1, lab(n) + ' non arriva in cima: ' + (p.y + p.h) + ' / ' + r.yt); }
  else assert(p.y + p.h >= r.yb - 1, lab(n) + ' non scende in fondo: ' + (p.y + p.h) + ' / ' + r.yb);
  // dalla rampa si salta
  p.x = (r.xt + r.xb) / 2 - p.w / 2; p.y = rampY(r, (r.xt + r.xb) / 2) - p.h; p.vy = 0; updPlayer(p, 1 / 60); assert(p.ground, 'non appoggiato');
  const prima = p.y; hit[CTRL[0].j] = true; for (let f = 0; f < 10; f++) { updPlayer(p, 1 / 60); delete hit[CTRL[0].j]; } assert(prima - p.y > 60, lab(n) + ' non salta: ' + (prima - p.y));
  // 40 secondi di gioco con nemici e oggetti
  newGame(1, n); for (let f = 0; f < 2400; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); for (const o of [...enemies, ...items]) assert(Number.isFinite(o.x + o.y)); if (state !== 'play') break; }
}`);
console.log('test rampe ok');

// disegni: una scala e uno scivolo per ogni mondo, e si disegnano in tutti i quadri con rampa
require('./harness')().run(`newGame(1, 0);
for (let z = 1; z <= 5; z++) { assert(SP['scala' + z]); assert.equal(SP['scivolo' + z].cols, 4); }
LV.forEach((L, i) => { if (L.rampe) { startLevel(i); draw(1); } });`);

// in cima alla scala si deve restare sulla piattaforma: fermi o camminando, da qualunque punto si parta
require('./harness')().run(`let cadute = [];
for (let z = 0; z < 5; z++) { const n = z * 10 + 1; newGame(1, n); const r = LV[n].rampe[0], p = players[0], su = Math.sign(r.xt - r.xb);
  for (const cammina of [0, 1]) for (let k = 0; k < 20; k++) {
    startLevel(n); enemies = []; p.imT = 999; const x = r.xt - su * (50 + k * 0.37);
    p.x = x - p.w / 2; p.y = rampY(r, x) - p.h; p.vx = p.vy = 0; p.rampa = null;
    keys[su > 0 ? CTRL[0].r : CTRL[0].l] = !!cammina;
    for (let f = 0; f < 120 && (p.x + p.w / 2 - r.xt) * su < 16; f++) updPlayer(p, 1 / 60);
    keys[CTRL[0].r] = keys[CTRL[0].l] = false; for (let f = 0; f < 30; f++) updPlayer(p, 1 / 60);
    if (Math.abs(p.y + p.h - r.yt) > 1) cadute.push(lab(n) + (cammina ? ' camminando' : ' fermo'));
  }
}
assert.equal(cadute.length, 0, 'cade in cima alla scala ' + cadute.length + ' volte su 200, es. ' + cadute[0]);`);
console.log('test cima scala ok');

// sotto una rampa: al massimo due caselle di appoggio, e solo in fondo
require('./harness')().run(`LV.forEach((L, i) => { if (!L.rampe) return; startLevel; newGame(1, i);
  const q = L.rampe[0], r = q.yt / T, da = Math.min(q.xt, q.xb) / T, a = Math.max(q.xt, q.xb) / T;
  let sotto = 0; for (let y = r + 1; y <= Math.min(r + 3, 17); y++) for (let c = da; c < a; c++) if (grid[y][c] === '=') { sotto++; assert.equal(y, r + 3, lab(i) + ' piattaforma a meta\\' sotto la rampa'); }
  assert(sotto <= 2, lab(i) + ' troppe piattaforme sotto: ' + sotto);
});`);
console.log('test sotto le rampe ok');
