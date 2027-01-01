// La barra di caricamento: conta tutti i disegni, va avanti anche se uno manca, poi si gioca.
'use strict';
const load = require('./harness');

load().run(`assert(carico.pronto, 'senza decode si parte subito'); assert.equal(carico.fatti, carico.totale); assert(carico.totale > 40);
const da = []; for (const im of [...Object.values(IMG), ...BG, BONUS_BG, GIARDINO_BG]) im.decode = () => ({ then(si, no) { da.push(da.length === 3 ? no : si); } });
precarica(); assert(!carico.pronto && carico.fatti === 0); drawCarico(); da.slice(0, 10).forEach((f) => f()); assert.equal(carico.fatti, 10); drawCarico(); da.slice(10).forEach((f) => f()); assert(carico.pronto);`);
console.log('test caricamento ok');
