// Mini-boss: si cade dai varchi e si rientra dall'alto. Boss finali: niente varchi, piattaforme basse, boss sempre inquadrato.
'use strict';
const load = require('./harness');

load().run(`for (let n = 0; n < 50; n++) {
  const L = LV[n]; if (L.boss) {
    assert(!L.buchi && L.plat.every(([r]) => r >= 9), lab(n) + ' varchi o piattaforme alte');
    newGame(1, n); const e = enemies[0];
    for (let f = 0; f < 3600; f++) { players[0].imT = 99; if (f % 300 === 0) { players[0].x = (f % 600 ? 3 : 20) * T; players[0].y = 9 * T - players[0].h; } update(1 / 60); draw(f / 60);
      if (state !== 'play' || e.dead) break; assert(e.y + e.h - BOSSES[zoneOf(n)].th >= 31, lab(n) + ' boss fuori inquadratura: ' + (e.y + e.h - BOSSES[zoneOf(n)].th)); }
    continue;
  }
  if (!L.mini || L.salto) continue;   // il passaggio obliquo ha la sua prova
  newGame(1, n); const p = players[0], boss = enemies.find((e) => e.t === 'boss' || e.t === 'c'); p.imT = 999;
  assert(L.buchi.length === 2 && grid[nr - 1][L.buchi[0][0]] === '.' && grid[0][L.buchi[0][0]] === '.', lab(n) + ' senza varchi');
  // il boss parte sulla terraferma
  for (let f = 0; f < 30; f++) { boss.vy = Math.min(700, boss.vy + G / 60); moveBody(boss, 1 / 60); } assert(boss.ground, lab(n) + ' il boss parte nel vuoto');
  for (const [a, b] of L.buchi) for (const corpo of [p, boss]) {
    corpo.x = (a + b + 1) / 2 * T - corpo.w / 2; corpo.y = (nr - 1) * T - corpo.h; corpo.vx = corpo.vy = 0; corpo.rampa = null;
    let alto = false; for (let f = 0; f < 90 && !alto; f++) { corpo.vy = Math.min(700, corpo.vy + G / 60); moveBody(corpo, 1 / 60); if (corpo.y < 4 * T) alto = true; }
    assert(alto, lab(n) + ' non rientra dall\\'alto: ' + (corpo === p ? 'principe' : 'boss largo ' + corpo.w));
  }
  newGame(1, n); for (let f = 0; f < 3600; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60);
    for (const e of enemies) assert(Number.isFinite(e.x + e.y) && e.x > -200 && e.x < W + 200 && e.y > -300 && e.y < nr * T + 300, lab(n) + ' fuori schermo ' + e.t + ' ' + [e.x, e.y]);
    if (state !== 'play') break; }
}`);
console.log('test varchi delle arene ok');
