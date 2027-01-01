// Le molle scattano solo se ci cadi sopra; i nastri ti buttano giu' dal bordo; lo scivolo lancia in volo; la scala e' veloce.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); const p = players[0];
const prova = (pezzi, x, y) => { startLevel(0); enemies = []; bolts = []; pedane = pezzi; for (let r = 1; r < nr - 1; r++) for (let c = 1; c < COLS - 1; c++) grid[r][c] = r === 12 && c >= 5 && c <= 15 ? '=' : '.'; Object.assign(p, { x, y, vx: 0, vy: 0, ground: false, slancio: 0, nastro: 0, imT: 999 }); };
const passo = (n, fai) => { for (let f = 0; f < n; f++) { updPlayer(p, 1 / 60); pedaneStep(1 / 60); if (fai) fai(f); } };
// molla: camminandoci sopra non scatta, cadendoci si'
const unaMolla = () => [{ tipo: 'molla', r: 12, a: 9, b: 10, t: 0, via: 0 }];
prova(unaMolla(), 6 * T, 12 * T - p.h); passo(5); keys.ArrowRight = true; let alto = p.y; passo(60, () => { alto = Math.min(alto, p.y); }); keys.ArrowRight = false;
assert(alto > 12 * T - p.h - 3 && p.x > 11 * T, 'camminando la molla non deve scattare: ' + [alto, p.x]);
prova(unaMolla(), 9.6 * T, 9 * T); alto = p.y; passo(60, () => { alto = Math.min(alto, p.y); }); assert(alto < 8 * T, 'cadendo sulla molla si deve rimbalzare: ' + alto);
// nastro: preso anche col bordo, porta fino in fondo e butta giu'
for (const dir of [1, -1]) { prova([{ tipo: 'nastro', r: 12, a: 5, b: 15, dir, t: null, via: 0 }], dir > 0 ? 5 * T - p.w + 3 : 16 * T - 3, 12 * T - p.h);
  passo(60 * 4); assert(p.y > 12 * T, 'il nastro lascia sul bordo, verso ' + dir + ': ' + [p.x / T, p.y / T]); }
// nastro contro il muro: gira al contrario
startLevel(0); for (let c = 1; c <= 8; c++) grid[12][c] = '='; pedane = [{ tipo: 'nastro', r: 12, a: 1, b: 8, dir: -1 }]; viaDaiMuri(); assert.equal(pedane[0].dir, 1);
// scivolo: accelera e in fondo si vola
prova([], 0, 0); for (let c = 5; c <= 15; c++) grid[12][c] = '.'; LV[0].rampe = [{ tipo: 'scivolo', xt: 5 * T, yt: 12 * T, xb: 12 * T, yb: 17 * T }]; Object.assign(p, { x: 5.5 * T, y: 11 * T });
let volo = 0, corsa = 0, prima = p.x; passo(120, () => { corsa = Math.max(corsa, (p.x - prima) * 60); prima = p.x; if (p.vy < -300) volo = Math.max(volo, p.slancio); }); delete LV[0].rampe;
assert(corsa > 380, 'scivolo lento: ' + corsa); assert(volo > 300, 'in fondo non vola');
assert(VEL_RAMPA.scala >= 140 && VEL_RAMPA.scala < 165, 'la scala e\\' veloce ma si puo\\' ancora scendere');`);
console.log('test spinte ok');
