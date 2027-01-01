// I boss sono grandi e lanciano sottoposti, senza superare il massimo.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0); const p = players[0];
const casi = LV.map((L, i) => (L.mini || L.boss ? i : -1)).filter((i) => i >= 0);
assert(casi.length === 12);
for (const i of casi) {
  startLevel(i); const boss = enemies.find((e) => e.t === 'c' || e.t === 'boss'), max = i === 54 ? PULCINI_MAX : boss.t === 'c' ? 2 : 4;   // il papero spara pulcini
  enemies = [boss]; let lanciati = 0;
  for (let f = 0; f < 60 * 25; f++) {
    p.imT = 9; boss.hp = boss.maxHp; const prima = enemies.length; update(1 / 60); draw(f / 60);
    if (enemies.length > prima) lanciati += enemies.length - prima;
    assert(enemies.length - 1 <= max, 'troppi sottoposti nel quadro ' + i);
    for (const o of [...enemies, ...bolts]) assert(Number.isFinite(o.x + o.y), 'quadro ' + i);
    assert(boss.x >= -boss.w && boss.x <= W && boss.y + boss.h / 2 <= nr * T + 1, 'boss fuori nel quadro ' + i);
  }
  assert(lanciati >= 2, 'nessun lancio nel quadro ' + i);
  assert(enemies.filter((e) => e !== boss).every((e) => !e.volo), 'sottoposto sospeso nel quadro ' + i);
}`);
console.log('test lancio ok');
