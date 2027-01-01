// Il menu offre CONTINUA solo dopo aver superato il primo quadro, e riparte da li' in arcade.
'use strict';
const load = require('./harness');

load().run(`inizioVisto = true; let salvato = null; localStorage.getItem = (k) => (k === 'h404' ? salvato : null); localStorage.setItem = (k, v) => { if (k === 'h404') salvato = v; };
const premi = (k) => { hit[k] = true; menuStep(); delete hit[k]; };
assert.equal(vociModo().length, 3);
newGame(1, 0); startLevel(14); assert.equal(savedBest(), 14);
state = 'title'; menu.passo = 2; menu.modo = 1; assert.equal(vociModo().length, 4); drawMenu();
premi('Digit4'); assert.equal(lvl, 14); assert.equal(modo, 'arcade'); assert.equal(state, 'play');
state = 'title'; menu.passo = 2; menu.modo = 0; premi('Digit1'); assert.equal(lvl, 0); assert.equal(savedBest(), 14);
Q.set('lvl', '5-1'); startLevel(40); assert.equal(savedBest(), 14, 'i link di prova non salvano il progresso');`);
console.log('test continua ok');
