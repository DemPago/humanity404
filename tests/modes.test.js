// Menu', 20 Coin e Time Mode.
'use strict';
const load = require('./harness');

const { game, run } = load();
const memoria = {}; game.localStorage = { getItem: (k) => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; } };
run(`inizioVisto = true; const premi = (k) => { hit[k] = true; update(1 / 60); delete hit[k]; };
state = 'title'; draw(0); premi('Digit2'); assert.equal(state, 'title'); draw(0); premi('Escape'); assert.equal(menu.passo, 0);
premi('Digit2'); premi('Digit1'); premi('Digit2'); assert.equal(state, 'play'); assert.equal(modo, 'coin'); assert.equal(players.length, 1); assert.equal(players[0].idx, 1); assert.equal(lvl, 0);
// da solo Salomon usa anche le frecce
const p = players[0]; const x = p.x; keys.ArrowLeft = true; updPlayer(p, 0.1); keys.ArrowLeft = false; assert(p.x < x);
// 20 gettoni, poi basta
const muori = (q) => { q.inv = q.imT = 0; q.hp = 1; hurt(q, 1); };
for (let i = 0; i < 20; i++) { muori(p); assert(p.cont > 0, 'gettone ' + i); draw(1); premi('Digit1'); assert(!p.out); }
assert.equal(gettoni, 0); muori(p); assert.equal(p.cont, 0); premi('Digit1'); assert(p.out); update(1 / 60); assert.equal(state, 'over'); draw(1); premi('KeyZ'); timer = 2; premi('Enter'); assert.equal(state, 'title');
// in due il salvadanaio e' uno
menu.passo = 0; premi('Digit3'); premi('Digit1'); premi('Digit2'); assert.equal(players.length, 2); muori(players[0]); muori(players[1]); gettoni = 1; premi('Digit1'); assert(!players[0].out && players[1].cont === 0);
// Time: tempo e gettoni per mondo, record salvato
state = 'title'; menu.passo = 0; premi('Digit1'); premi('Digit1'); premi('Digit3'); assert.equal(modo, 'time');
enemies = []; bolts = []; const q = players[0]; q.imT = 0; muori(q); premi('Digit1'); assert.equal(gettoniMondo, 1);
startLevel(9); for (let f = 0; f < 120; f++) { q.imT = 9; update(1 / 60); } assert(tempoMondo > 1.9);
state = 'frag'; timer = 3; const t = tempoMondo; update(1 / 60); draw(1);
assert(mondi[0] && mondi[0].g === 1 && mondi[0].t === t && mondi[0].record); assert.equal(tempoMondo, 0); assert.equal(gettoniMondo, 0);
assert.equal(leggiRecord().tempi.adam[0].g, 1);
// un tempo peggiore non lo sostituisce
azzeraModi(); tempoMondo = t + 50; chiudiMondo(); assert(!mondi[0].record); assert.equal(leggiRecord().tempi.adam[0].t, t);
// arcade: gettoni infiniti
state = 'title'; menu.passo = 0; premi('Enter'); premi('Enter'); assert.equal(menu.modo, 2, 'ricorda la scelta precedente'); menu.modo = 0; premi('Enter'); assert.equal(modo, 'arcade'); for (let i = 0; i < 25; i++) { muori(players[0]); premi('Digit1'); } assert(!players[0].out);
state = 'title'; menu.passo = 2; draw(1); menu.passo = 1; menu.quale = 0; draw(1); assert.equal(fmt(83.46), '1:23.5');`);
console.log('test modalita ok');
