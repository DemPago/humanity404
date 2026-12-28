// Cuori a meta' e principe oscuro.
'use strict';
const load = require('./harness');

load().run(`newGame(2, 0); const [p, q] = players; enemies = [];
const colpo = (dmg) => { p.inv = 0; p.imT = 0; hurt(p, dmg); };
const x = p.x; colpo(1); assert.equal(p.hp, 5); assert.equal(p.x, x, 'non deve ripartire'); hurt(p, 1); assert.equal(p.hp, 5, 'protetto dopo il colpo');
colpo(2); assert.equal(p.hp, 3);
// un colpo nemico vero toglie mezzo cuore
p.inv = 0; bolts = [{ x: p.x + 10, y: p.y + 15, vx: 0, vy: 0, life: 1, k: 'fire' }]; update(1 / 60); assert.equal(p.hp, 2);
// 5 di fila: cade il cuore nero; con 4, o dopo una pausa, no
const abbatti = (n) => { for (let i = 0; i < n; i++) killBot(mkEnemy('w', 5, 8), { owner: p, chain: 0, vx: 0 }); };
items = []; abbatti(4); assert(!items.some((i) => i.t === 'dk')); p.serieT = 0; abbatti(1); assert(!items.some((i) => i.t === 'dk'), 'la serie era scaduta');
abbatti(4); const c = items.find((i) => i.t === 'dk'); assert(c, 'niente cuore nero'); draw(1); assert(!p.dark, 'si trasforma solo se lo raccoglie');
p.x = c.x; p.y = c.y; updPlayer(p, 0); assert(p.dark); assert(!q.dark);
// sfere di oscurita': un colpo solo
const e = mkEnemy('w', 5, 8); shotHit(e, { o: p, dark: true, vx: 1, x: 0, y: 0 }); assert.equal(e.st, 'ball');
shots = []; p.shotCd = 0; keys.Space = true; updPlayer(p, 1 / 60); keys.Space = false; assert(shots[0] && shots[0].dark); draw(2);
// ogni colpo vale un cuore; la forma dura finche' non finiscono i cuori
p.hp = 4; colpo(1); assert.equal(p.hp, 2); assert(p.dark); startLevel(1); assert(p.dark, 'resta nel quadro dopo');
colpo(1); assert(p.out && !p.dark && p.cont === 9); draw(3);
hit.Digit1 = true; contStep(0.01); assert(!p.out && p.hp === 6 && !p.dark);
for (const n of ['dadam', 'dsal']) for (const r of [1, 2, 3]) assert(SP[n + r] && SP[n + r].cols === 8);`);
console.log('test cuori e principe oscuro ok');
