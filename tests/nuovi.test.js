// I sei nemici nuovi: sparsi a caso nei quadri, ognuno attacca a modo suo, si congela, stordisce e disegna.
'use strict';
const load = require('./harness');

load().run(`newGame(1, 0, 0); const visti = new Set();
for (let g = 0; g < 30; g++) for (let n = 0; n < LV.length; n++) {
  startLevel(n); const nuovi = enemies.filter((e) => NUOVI[e.t] && !NUOVI[e.t].speciale), v = LV[n];
  if (n < 1 || v.boss || v.mini || v.bonus || v.segreto || v.zombie || v.soldati) assert.equal(nuovi.length, 0, 'non qui: ' + lab(n));
  else assert(nuovi.length <= 3);
  if (zoneOf(n) === 5) continue;
  assert(enemies.filter((e) => e.t === 'mt').length <= 1); nuovi.forEach((e) => visti.add(e.t));
}
assert.equal(visti.size, 6, 'non escono tutti: ' + [...visti]);
for (const t of Object.keys(NUOVI).filter((k) => !NUOVI[k].speciale)) {
  startLevel(0); const p = players[0]; p.imT = 0; p.x = 8 * T; p.y = 18 * T - p.h; const e = mkEnemy(t, 17, 13); e.cd = 0; e.dir = -1; enemies = [e]; bolts = []; fx = [];
  const vita = () => p.hp + (p.cont || 0) * 0; let colpito = false, atti = new Set();
  for (let f = 0; f < 60 * 8; f++) { const h = p.hp; update(1 / 60); draw(f / 60); if (e.act) atti.add(e.act); if (p.hp < h || p.out) colpito = true; p.x = 8 * T; p.y = 18 * T - p.h; if (p.hp < 3) p.hp = 6; p.inv = 0; p.imT = 0; }
  assert(atti.has('wind'), t + ' non attacca'); assert(colpito, t + ' non colpisce');
  if (t === 'rb') { assert(e.dead, 'la bomba non esplode'); continue; }
  const a = mkEnemy(t, 17, 13); enemies = [a]; for (let i = 0; i < 6; i++) shotHit(a, { o: p, vx: 1, x: 0, y: 0 }); assert.equal(a.st, 'ball', t + ' non si congela'); draw(1);
  const b = mkEnemy(t, 17, 13); enemies = [b]; stordisci(b, p, 6); updEnemy(b, 0.1); draw(1.2); stordisci(b, p, 6); assert(b.dead, t + ' non si spacca');
}`);
console.log('test nemici nuovi ok');
