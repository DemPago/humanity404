// Lettere B-O-S-S e quadro segreto.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); const p = players[0];
// una lettera nei quadri 2, 4, 6, 8 del primo mondo, e solo li'
assert.deepEqual(LV.map((_, i) => letteraDi(i)).map((k, i) => (k >= 0 ? i + ':' + k : '')).filter(Boolean), ['1:0', '3:1', '5:2', '7:3']);
for (const [n, k] of [[1, 0], [3, 1], [5, 2], [7, 3]]) {
  startLevel(n); enemies = []; items = []; dropItem(p.x + 10, p.y + 15); const it = items.find((i) => i.t === 'let'); assert(it && it.k === k); draw(1);
  p.x = it.x; p.y = it.y; updPlayer(p, 0); assert(lettere[k]);
}
// dopo il quadro 8 si entra nel giardino, poi si torna al 9 vero
const vero = LV[8]; startLevel(7); avanza(); assert(LV[lvl].segreto && lvl === 8);
assert.deepEqual(enemies.map((e) => e.t), ['din', 'don', 'vic']); draw(1);
for (let f = 0; f < 1500; f++) { p.imT = 9; update(1 / 60); draw(f / 60); for (const o of [...enemies, ...bolts]) assert(Number.isFinite(o.x + o.y)); }
assert(state === 'play' && enemies.some((e) => e.t === 'din'), 'il quadro non deve finire da solo');
// bombe e fulmine non rompono nulla
zap(p); assert(enemies.some((e) => e.t === 'din'));
enemies.filter((e) => e.t === 'din' || e.t === 'don').forEach((e) => colpisciVicino(e, 99, p)); enemies = enemies.filter((e) => !e.dead); update(1 / 60);
const v = enemies.find((e) => e.t === 'vic'); assert(v, 'Mister Perbene non arriva'); draw(2);
for (let f = 0; f < 900; f++) { p.imT = 9; v.hp = v.maxHp; update(1 / 60); draw(f / 60); assert(v.x >= T - 1 && v.x + v.w <= W - T + 1); }
for (let i = 0; i < 60; i++) shotHit(v, { o: p, big: false }); assert(v.dead);
for (let f = 0; f < 60 * 20 && lvl === 8 && LV[8].segreto; f++) { p.imT = 9; p.x = v.x + 12; p.y = v.y; update(1 / 60); }
assert(LV[8] === vero && lvl === 8 && state === 'play', 'deve tornare al quadro 9: ' + lvl + ' ' + state);
// senza una lettera niente giardino; e una nuova partita azzera tutto
newGame(1, 0); lettere = [true, true, true, false]; startLevel(7); avanza(); assert(!LV[lvl].segreto && lvl === 8);
entraGiardino(8); newGame(1, 0); assert(LV[8] === vero && !lettere.some(Boolean));
// zig-zag: camminando dal basso si sale
entraGiardino(8); enemies = []; const q = players[0]; q.imT = 99; const r = LV[8].rampe.find((x) => x.xb === 3 * T && x.yb === 18 * T);
q.x = r.xb - q.w - 2; q.y = 18 * T - q.h; q.vy = 0; keys.ArrowRight = true; for (let f = 0; f < 80; f++) updPlayer(q, 1 / 60); keys.ArrowRight = false;
assert(q.y + q.h < 16 * T, 'non sale la siepe in pendenza: ' + (q.y + q.h));`);
load('?boss=1').run(`newGame(2, 0); assert(LV[lvl].segreto && players.length === 2 && truccato());`);
console.log('test giardino ok');
