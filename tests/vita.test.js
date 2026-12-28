// I boss cadono con il numero di sfere lanciate deciso: mini 3, finale 10, gemelli 2, Perbene 5.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); const p = players[0];
const lanci = (e) => { let n = 0; while (!e.dead && n < 40) { n++; const b = mkEnemy('w', 5, 5); b.st = 'roll'; b.owner = p; b.vx = 0; b.x = e.x + 5; b.y = e.y + 5; e.act = null; enemies = [e, b]; updEnemy(b, 0); state = 'play'; } return n; };
for (const [n, quante] of [[4, 3], [14, 3], [44, 3], [9, 10], [49, 10]]) { startLevel(n); assert.equal(lanci(enemies[0]), quante, lab(n)); }
entraGiardino(8);
for (const e of enemies.slice()) assert.equal(lanci(e), e.t === 'vic' ? 5 : 2, e.t);
// con i soli spari servono quattro volte tanto
startLevel(9); const boss = enemies[0]; let colpi = 0; while (!boss.dead) { shotHit(boss, { o: p, vx: 1 }); colpi++; } assert.equal(colpi, 40);`);
console.log('test vita dei boss ok');
