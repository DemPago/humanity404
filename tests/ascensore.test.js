// Terzo quadro dei mondi 1, 3 e 5: l'ascensore porta su e giu', in alto completa il piano; due nastri contrari e due molle.
'use strict';
const load = require('./harness');

load().run(`for (const n of [2, 22, 42]) {
  newGame(1, n); const p = players[0], q = ascensori[0]; enemies = []; p.imT = 999;
  const nastri = pedane.filter((x) => x.tipo === 'nastro'); assert.equal(nastri.length, 2); assert(nastri[0].dir === -nastri[1].dir, 'nastri nello stesso verso');
  p.x = 12 * T; p.y = q.yt - p.h; p.vx = p.vy = 0; p.rampa = null;
  const passo = () => { updPlayer(p, 1 / 60); pedaneStep(1 / 60); draw(1); assert(Math.abs(p.y + p.h - q.yt) < 6, lab(n) + ' non resta sull\\'ascensore: ' + [p.y + p.h, q.yt]); };
  let su = false, giu = false; for (let f = 0; f < 600; f++) { passo(); if (q.yt === q.alto) su = true; if (su && q.yt === q.basso) giu = true; }
  assert(su && giu, lab(n) + ' non fa su e giu\\'');
  // in cima si cammina sul piano unito e ci si resta
  while (q.yt !== q.alto) passo();
  keys[CTRL[0].r] = true; for (let f = 0; f < 80 && p.x + p.w / 2 < 18 * T; f++) { updPlayer(p, 1 / 60); pedaneStep(1 / 60); } keys[CTRL[0].r] = false;
  for (let f = 0; f < 300; f++) { updPlayer(p, 1 / 60); pedaneStep(1 / 60); }
  assert(Math.abs(p.y + p.h - 3 * T) < 2, lab(n) + ' non resta in alto: ' + (p.y + p.h) / T);
  newGame(1, n); for (let f = 0; f < 1200; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); for (const e of enemies) assert(Number.isFinite(e.x + e.y)); if (state !== 'play') break; }
}
startLevel(1); assert.equal(ascensori.length, 0);`);
console.log('test ascensore ok');
