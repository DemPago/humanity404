// L'inizio si racconta alla prima partita (e si salta con ESC); dopo l'ultimo boss c'e' il finale, poi la vittoria.
'use strict';
const load = require('./harness');

load().run(`const premi = (k) => { hit[k] = true; update(1 / 60); delete hit[k]; };
const scorri = () => { for (let i = 0; i < 40; i++) { update(1 / 60); draw(i / 60); } premi('Enter'); };
state = 'title'; menu.passo = 0; premi('Enter'); premi('Enter'); premi('Enter'); assert.equal(state, 'storia');
for (let i = 0; i < INIZIO.length; i++) { assert.equal(state, 'storia'); draw(i); scorri(); } assert.equal(state, 'play'); assert.equal(lvl, 0);
state = 'title'; menu.passo = 0; premi('Enter'); premi('Enter'); premi('Enter'); assert.equal(state, 'play', 'l\\u2019inizio non si ripete');
inizioVisto = false; state = 'title'; menu.passo = 0; premi('Enter'); premi('Enter'); premi('Enter'); premi('Escape'); assert.equal(state, 'play', 'ESC salta');
const fine = LV.findIndex((v) => v.final); assert(fine === 59); startLevel(fine); state = 'play'; players.forEach((p) => { p.imT = 999; });
bossDown(enemies[0], players[0]); assert.equal(state, 'frag'); for (let i = 0; i < 60 * 5; i++) update(1 / 60); assert.equal(state, 'storia'); assert.equal(storia.pagine, FINALE);
for (let i = 0; i < FINALE.length; i++) { draw(i); scorri(); } assert.equal(state, 'win'); draw(9); update(1 / 60);`);
console.log('test storia ok');
