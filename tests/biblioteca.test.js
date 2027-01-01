// Mondo 6: dieci quadri, sei personaggi corazzati che attaccano ognuno a modo suo, la fuga dal 5-10 e la battaglia finale.
'use strict';
const load = require('./harness');

load().run(`assert.equal(LV.length, 60); assert(LV[49].fuga && !LV[49].final); assert(LV[59].final && LV[59].boss); assert.equal(LV.filter((v) => v.final).length, 1);
const visti = new Set();
for (let n = 50; n < 59; n++) {
  newGame(2, n); for (const e of enemies) {
    const r = Math.round((e.y + e.h) / T); assert(grid[r] && grid[r][Math.floor((e.x + e.w / 2) / T)] !== '.' || e.t === 'v' || e.t === 'd', 'nemico nel vuoto nel ' + lab(n) + ': ' + e.t);
    if (NUOVI[e.t]) { assert(NUOVI[e.t].speciale && e.corazza === CORAZZA, 'speciale senza corazza'); visti.add(e.t); }
  }
  assert(pedane.length || LV[n].mini, 'nessun pezzo speciale nel ' + lab(n)); for (const q of pedane) { for (let c = q.a; c <= q.b; c++) assert(grid[q.r][c] === '=', 'pezzo senza piano nel ' + lab(n) + ': ' + [q.tipo, q.r, c]); assert(IMG[(q.tipo === 'friabile' ? 'trap' : q.tipo) + '6']); } for (let f = 0; f < 900; f++) { players.forEach((p) => { p.imT = 99; }); update(1 / 60); draw(f / 60); for (const o of enemies) assert(Number.isFinite(o.x + o.y), lab(n)); }
}
assert.equal(visti.size, 6, 'mancano personaggi: ' + [...visti]);
const q6 = LV.slice(50, 59); assert(q6.filter((v) => v.buchi).length >= 3); assert(q6.filter((v) => v.rampe).length >= 3); assert(q6.filter((v) => v.pedane.some((q) => q.tipo === 'molla')).length >= 3); q6.filter((v) => !v.rain && !v.mini).forEach((v) => assert.equal(new Set(v.pedane.map((q) => q.tipo)).size, 1, 'un solo tipo di pezzo per quadro'));
for (const t of Object.keys(CLASSICI)) {
  newGame(1, 50); const p = players[0]; const e = mkEnemy(t, 17, 13); e.cd = 0; enemies = [e]; bolts = []; let colpito = false, attacchi = new Set(), spinta = 0;
  for (let f = 0; f < 60 * 12; f++) { p.x = (t === 'lu' ? 11 : 10) * T; p.y = 18 * T - p.h; p.inv = 0; p.imT = 0; if (p.hp < 3) p.hp = 6; const h = p.hp; update(1 / 60); draw(f / 60); if (e.act) attacchi.add(e.act); if (p.hp < h) colpito = true; }
  assert(attacchi.has('wind') && attacchi.has('colpo'), t + ' non attacca'); assert(colpito, t + ' non colpisce');
  const s = mkEnemy(t, 17, 13); s.corazza = CORAZZA; enemies = [s]; for (let i = 0; i < 3; i++) shotHit(s, { o: p, vx: 1, x: 0, y: 0 }); assert(!s.corazza && s.st === 'walk'); for (let i = 0; i < 6; i++) shotHit(s, { o: p, vx: 1, x: 0, y: 0 }); assert.equal(s.st, 'ball'); draw(1);
}
// il mini-boss del 6-5: tre mosse, mai piu' di quattro pulcini, la furia, e un pulcino lanciato gli fa male
{ assert(LV[54].mini); newGame(1, 54); const p = players[0], b = enemies.find((e) => e.t === 'c'), mosse = new Set(); let libri = 0, visti = 0;
  for (let f = 0; f < 60 * 30; f++) { p.imT = 99; update(1 / 60); draw(f / 60); if (b.act) mosse.add(b.act); const n = enemies.filter((e) => e.t === 'pc' && !e.dead).length; assert(n <= PULCINI_MAX, 'troppi pulcini'); visti = Math.max(visti, n); libri += bolts.some((q) => q.k === 'libro') ? 1 : 0; }
  assert(['wind', 'slam', 'pulcini', 'libri'].every((m) => mosse.has(m)), 'mosse: ' + [...mosse]); assert(visti > 0 && libri > 0); assert(enemies.every((e) => e.t === 'c' || e.t === 'pc'), 'non deve chiamare altri robot');
  b.hp = b.maxHp / 2; b.act = null; for (let f = 0; f < 120 && !b.furioso; f++) { p.imT = 99; update(1 / 60); } assert(b.furioso);
  const pc = mkEnemy('pc', 1, 1); enemies.push(pc); pc.st = 'roll'; pc.owner = p; pc.rollT = 3; pc.chain = 0; pc.x = b.x; pc.y = b.y + 30; pc.vx = 10; const prima = b.hp; updEnemy(pc, 1 / 60); assert(b.hp < prima, 'il pulcino lanciato non fa male');
  capoDown(b, p); assert(b.dead && enemies.every((e) => e.dead)); }
// la torre del 6-8: si sale fino alla porta, con le ondate
{ const t = LV[57]; assert(t.rain && t.rows === 46 && t.door); newGame(1, 57); assert.equal(nr, 46); for (let f = 0; f < 900; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); } assert(enemies.length > 0, 'nessuna ondata'); }
// al 5-10 A.I.D.A. resta angelo e poi scappa; al 6-10 e' gia' nera
startLevel(49); let b = enemies[0]; b.form = 2; assert.equal(bossSheet(b), 'aid2'); state = 'play'; bossDown(b, players[0]); assert.equal(state, 'frag');
for (let i = 0; i < 300; i++) update(1 / 60); assert.equal(state, 'storia'); assert.equal(storia.pagine, FUGA);
for (let i = 0; i < FUGA.length; i++) { draw(i); hit.Escape = true; update(1 / 60); delete hit.Escape; if (state !== 'storia') break; }
assert.equal(state, 'play'); assert.equal(lvl, 50);
startLevel(59); b = enemies[0]; assert.equal(bossSheet(b), 'aid3'); for (let f = 0; f < 1200; f++) { players[0].imT = 99; update(1 / 60); draw(f / 60); }`);
console.log('test biblioteca ok');

// il mondo 6 e' pieno quanto serve, e anche la torre chiama i classici
load().run(`const pieni = [50, 51, 52, 53, 55, 56, 58].map((n) => LV[n].en.length); assert(pieni.every((q) => q >= 6 && q <= 7), 'nemici nel mondo 6: ' + pieni);
newGame(1, 57); const visti = new Set(); for (let i = 0; i < 400 && visti.size < 2; i++) { rainT = 0; rainN = 0; enemies = []; rainStep(0.1); enemies.forEach((e) => { if (CLASSICI[e.t]) visti.add(e.t); }); } assert(visti.size >= 2, 'la torre non chiama i classici');`);
