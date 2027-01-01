// La sfera si scalda con strada e nemici travolti: accelera, sfonda le corazze, picchia doppio e alla fine si consuma.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); const p = players[0];
const lancia = () => { const e = mkEnemy('w', 17, 3); enemies = [e, mkEnemy('w', 3, 12)]; e.st = 'held'; p.hold = e; p.x = 3 * T; p.y = 18 * T - p.h; p.face = 1; throwBall(p); return e; };
let e = lancia(); updEnemy(e, 1 / 60); assert.equal(e.calore, 0); assert.equal(Math.abs(e.vx), VEL_SFERA);
const gradi = new Set(); let max = 0; for (let f = 0; f < 60 * 12 && !e.dead; f++) { p.imT = 99; updEnemy(e, 1 / 60); gradi.add(e.calore); max = Math.max(max, Math.abs(e.vx)); draw(f / 60); }
assert(gradi.has(1), 'la strada da sola deve scaldarla'); assert(e.dead, 'la sfera non finisce mai');
e = lancia(); e.chain = 2; updEnemy(e, 1 / 60); assert.equal(e.calore, 1, 'due nemici: calda'); assert(Math.abs(e.vx) > VEL_SFERA);
e.chain = 4; updEnemy(e, 1 / 60); assert.equal(e.calore, 2, 'quattro nemici: infuocata');
const duro = mkEnemy('w', 17, 3); duro.corazza = CORAZZA; duro.x = e.x; duro.y = e.y; enemies.push(duro); const punti = p.score; updEnemy(e, 1 / 60); assert(duro.dead, 'la corazza doveva cedere'); assert(p.score - punti >= 3200, 'punti doppi');
const b = mkEnemy('c', 17, 3); b.x = e.x; b.y = e.y + e.h - b.h; enemies.push(b); const vita = b.hp; updEnemy(e, 1 / 60); assert.equal(vita - b.hp, COLPO * 2, 'doppio danno');
e = lancia(); e.chain = 4; for (let f = 0; f < 60 * DURATA_FUOCO + 5; f++) updEnemy(e, 1 / 60); assert(e.dead, 'il fuoco non si consuma');
assert.equal(lancia().calore, 0, 'ogni lancio riparte freddo');`);
console.log('test sfera infuocata ok');
