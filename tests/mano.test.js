// Il principe oscuro usa la mano d'ombra, qualunque arma abbia scelto: un tocco e il nemico e' una sfera nera.
'use strict';
const load = require('./harness');

load().run(`for (const [idx, arma] of [[0, 0], [0, 1], [1, 1]]) {
  armi = [arma, arma]; newGame(1, 0, idx); const p = players[0]; p.dark = true; p.imT = 999; p.x = 6 * T; p.y = 18 * T - p.h; p.face = 1;
  const e = mkEnemy('w', 17, 9); enemies = [e]; shots = []; bombsL = []; spara(p);
  assert(shots.length === 1 && shots[0].dark && !shots[0].disco && !bombsL.length); draw(0);
  for (let f = 0; f < 40 && e.st !== 'ball'; f++) { update(1 / 60); draw(f / 60); } assert(e.st === 'ball' && e.oscura, 'la mano non chiude il nemico');
  draw(1); e.st = 'roll'; e.vx = 300; draw(1.1);
}
const n = mkEnemy('w', 17, 9); for (let i = 0; i < 3; i++) shotHit(n, { o: players[0], vx: 1, x: 0, y: 0 }); assert(n.st === 'ball' && !n.oscura);`);
console.log('test mano oscura ok');
