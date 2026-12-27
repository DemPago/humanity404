'use strict';
// HUMANITY 404 — prototipo. Grafica provvisoria disegnata a codice: gli sprite veri si agganciano dopo.
(() => {
const T = 32, COLS = 25, ROWS = 19, W = T * COLS, H = T * ROWS, G = 1600;
const cv = document.getElementById('c'), ctx = cv.getContext('2d'); cv.width = W; cv.height = H;
const Q = new URLSearchParams(location.search);
const keys = {}, hit = {};
addEventListener('keydown', (e) => { if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (!keys[e.code]) hit[e.code] = true; keys[e.code] = true; });
addEventListener('keyup', (e) => { keys[e.code] = false; });
const CTRL = [{ l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', s: 'Space' }, { l: 'KeyA', r: 'KeyD', j: 'KeyW', s: 'KeyF' }];
const rnd = (a, b) => a + Math.random() * (b - a);
const IMG = {}; for (const k in window.SP) { const im = new Image(); im.src = 'assets/' + SP[k].f + '?v=3'; IMG[k] = im; }
// disegna il frame f dello sheet 'key': piedi in (cx,fy), altezza di riferimento th; flip orizzontale, rotazione attorno al perno piv
function spr(key, f, cx, fy, th, flip, rot, piv) {
  const s = SP[key], im = IMG[key]; if (!im.complete || !im.naturalWidth) return; const k = th / s.refH;
  ctx.save(); ctx.translate(cx, fy); if (rot) { ctx.translate(0, -piv); ctx.rotate(rot); ctx.translate(0, piv); } ctx.scale(flip ? -k : k, k);
  ctx.drawImage(im, (f % s.cols) * s.cw, Math.floor(f / s.cols) * s.ch, s.cw, s.ch, -s.cw / 2, -s.base, s.cw, s.ch); ctx.restore();
}
let ac = null;
function beep(f, d, type, v) { try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'square'; o.frequency.value = f; g.gain.value = v || 0.04; o.connect(g); g.connect(ac.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.stop(ac.currentTime + d); } catch (e) {} }

// ---------- livelli: piattaforme '=' (si attraversano da sotto), blocchi '#', nemici w=walker j=jumper s=shooter ----------
// Zona 1 (Periferia). Ordine: 1-6 normali, 1-7 zombie, 1-8 torre con porta, 1-9 tre piani, 1-10 boss. 'p' = ragno (appeso: riga = sotto cui pende), 'a' = bot con scudo, 'd' = drone, 'c' = Capo Bot.
const TOWER = (() => { const pl = []; [42, 39, 36, 33, 30, 27, 24, 21, 18, 15, 12, 9, 6].forEach((r, i) => pl.push(i % 3 === 0 ? [r, 1, 14] : i % 3 === 1 ? [r, 11, 23] : [r, 6, 18])); return pl; })();
const LV = [  // salto = ~116 px: i dislivelli tra superfici sono al massimo 3 righe (96 px)
  { name: 'Periferia della rete', plat: [[15, 1, 8], [15, 16, 23], [12, 5, 19], [9, 1, 8], [9, 16, 23], [6, 5, 19]], en: [['w', 14, 4], ['w', 14, 20], ['w', 11, 10], ['w', 5, 12]] },
  { name: 'Scala di dati', plat: [[15, 1, 7], [12, 5, 11], [9, 9, 15], [6, 13, 19], [3, 17, 23]], en: [['w', 14, 3], ['j', 11, 8], ['w', 8, 12], ['j', 5, 16], ['w', 2, 20], ['w', 17, 22]] },
  { name: 'Il pilastro', hint: 'Attenzione ai ragni appesi: si lasciano cadere!', plat: [[12, 1, 9], [12, 15, 23], [9, 5, 19], [6, 1, 9], [6, 15, 23]], solid: [[17, 11, 13], [16, 11, 13], [15, 11, 13]], en: [['s', 11, 4], ['s', 11, 20], ['w', 8, 10], ['j', 8, 15], ['p', 10, 8], ['p', 13, 5], ['p', 1, 12], ['w', 17, 5], ['j', 17, 20]] },
  { name: 'Il ponte', hint: 'I bot con lo scudo si colpiscono da dietro!', plat: [[15, 2, 22], [12, 1, 9], [12, 15, 23], [9, 7, 17], [6, 1, 8], [6, 16, 23], [3, 7, 17]], en: [['a', 14, 6], ['j', 14, 18], ['w', 11, 4], ['s', 11, 20], ['a', 8, 10], ['s', 5, 4], ['j', 5, 20], ['w', 2, 12]] },
  { name: 'Il Capo Bot', mini: true, hint: 'Salta le onde d\'urto. Una sfera lanciata lo stordisce!', plat: [[15, 1, 6], [15, 18, 23], [12, 8, 16]], en: [['c', 17, 12], ['w', 14, 3], ['w', 14, 21]] },
  { name: 'Zig-zag', hint: 'Droni in picchiata: tienili d\'occhio!', plat: [[15, 1, 6], [15, 19, 23], [12, 8, 16], [9, 1, 9], [9, 15, 23], [6, 3, 21], [3, 9, 15]], en: [['s', 14, 3], ['a', 14, 21], ['d', 9, 12], ['s', 8, 5], ['d', 6, 20], ['w', 5, 8], ['p', 7, 12], ['w', 2, 12]] },
  { name: 'Notte degli zombie', zombie: true, hint: 'A.I.D.A. ha spento anche loro...', plat: [[12, 3, 12], [12, 13, 22], [9, 1, 9], [9, 15, 23], [6, 5, 19], [3, 1, 8], [3, 16, 23]], solid: [[17, 8, 8], [16, 8, 8], [15, 8, 8], [17, 16, 16], [16, 16, 16], [15, 16, 16]], en: [['w', 14, 8], ['j', 17, 12], ['s', 17, 20], ['w', 11, 6], ['j', 11, 18], ['s', 8, 3], ['w', 5, 12], ['w', 2, 5], ['w', 17, 4]] },
  { name: 'La torre dei dati', hint: 'Sali fino alla porta (SU per entrare). Piovono nemici!', rows: 46, plat: TOWER, door: [6, 7], rain: { total: 20, wave: 5, every: 8 }, en: [] },
  { name: 'Tre piani', hint: 'Tre piani, tre strutture diverse', plat: [[15, 1, 6], [15, 18, 23], [12, 1, 9], [12, 15, 23], [9, 3, 10], [9, 14, 21], [6, 1, 5], [6, 9, 15], [6, 19, 23], [3, 2, 8], [3, 16, 22]], solid: [[17, 11, 13], [16, 11, 13], [15, 11, 13], [2, 12, 12], [1, 12, 12]], en: [['w', 14, 3], ['a', 14, 20], ['j', 17, 6], ['s', 17, 20], ['w', 11, 4], ['d', 8, 12], ['p', 13, 20], ['j', 8, 6], ['a', 8, 18], ['s', 5, 11], ['w', 5, 21], ['w', 2, 5], ['s', 2, 19]] },
  { name: 'A.I.D.A. — la Mente', boss: true, plat: [[15, 2, 7], [15, 17, 22], [12, 9, 15]], en: [] },
];
const lab = (n) => (Math.floor(n / 10) + 1) + '-' + (n % 10 + 1);
const PCOL = [{ name: 'ADAM', body: '#2f7bff', cape: '#1a3fa0' }, { name: 'SALOMON', body: '#3ccf7a', cape: '#1c7a45' }];

let grid = [], players = [], enemies = [], shots = [], bolts = [], items = [], fx = [], state = 'title', lvl = 0, timer = 0, introT = 0, nPl = 1, shake = 0, nr = ROWS, camY = 0, door = null, rainN = 0, rainT = 0;
const tile = (c, r) => (c < 0 || c >= COLS || r < 0 ? '#' : r >= nr ? '.' : grid[r][c]);
function build(L) {
  grid = []; nr = L.rows || ROWS;
  for (let r = 0; r < nr; r++) { const row = []; for (let c = 0; c < COLS; c++) row.push(r === 0 || r === nr - 1 || c === 0 || c === COLS - 1 ? '#' : '.'); grid.push(row); }
  (L.plat || []).forEach(([r, a, b]) => { for (let c = a; c <= b; c++) grid[r][c] = '='; });
  (L.solid || []).forEach(([r, a, b]) => { for (let c = a; c <= b; c++) grid[r][c] = '#'; });
}
function moveBody(b, dt) {
  b.hitX = 0; b.x += b.vx * dt;
  const top = Math.floor(b.y / T), bot = Math.floor((b.y + b.h - 0.01) / T);
  if (b.vx > 0) { const c = Math.floor((b.x + b.w) / T); for (let r = top; r <= bot; r++) if (tile(c, r) === '#') { b.x = c * T - b.w - 0.001; b.hitX = 1; break; } }
  else if (b.vx < 0) { const c = Math.floor(b.x / T); for (let r = top; r <= bot; r++) if (tile(c, r) === '#') { b.x = (c + 1) * T + 0.001; b.hitX = -1; break; } }
  const py = b.y; b.y += b.vy * dt; b.ground = false;
  const l = Math.floor(b.x / T), r2 = Math.floor((b.x + b.w - 0.01) / T);
  if (b.vy > 0) { const row = Math.floor((b.y + b.h) / T); for (let c = l; c <= r2; c++) { const t = tile(c, row); if (t === '#' || (t === '=' && py + b.h <= row * T + 0.5)) { b.y = row * T - b.h; b.vy = 0; b.ground = true; break; } } }
  else if (b.vy < 0) { const row = Math.floor(b.y / T); for (let c = l; c <= r2; c++) if (tile(c, row) === '#') { b.y = (row + 1) * T; b.vy = 0; break; } }
}
const ov = (a, b, m) => { m = m || 0; return a.x + m < b.x + b.w - m && a.x + a.w - m > b.x + m && a.y + m < b.y + b.h - m && a.y + a.h - m > b.y + m; };

// ---------- creazione ----------
function mkPlayer(i) { return { idx: i, x: 0, y: 0, w: 20, h: 30, sa: 0, hold: null, hc: 0, vx: 0, vy: 0, face: i ? -1 : 1, ground: false, lives: 3, score: 0, inv: 0, shotCd: 0, spdT: 0, rngT: 0, powT: 0, out: false, anim: 0 }; }
function spawn(p) { p.x = (p.idx ? 22 : 2) * T + 5; p.y = (nr - 1) * T - p.h; p.vx = p.vy = 0; p.inv = 2.5; }
function mkEnemy(t, r, c) {
  const S = { boss: [84, 96], c: [42, 64], p: [34, 20], a: [28, 34], d: [30, 26], j: [24, 28] }[t] || [24, 30], w = S[0], h = S[1], hp = t === 'boss' ? 50 : t === 'c' ? 26 : 1;
  return { t, x: c * T + (T - w) / 2, y: t === 'p' ? r * T : (r + 1) * T - h, w, h, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1, st: 'walk', ch: 0, chT: 0, ballT: 0, cd: rnd(1, 2.5), bounce: 0, sf: 0, hp, maxHp: hp, flash: 0, ground: false, chain: 0, owner: null, t0: Math.random() * 9, spawnCd: 5, hang: t === 'p', act: null, actT: 0, dv: 0 };
}
function startLevel(n) {
  lvl = n; const L = LV[n]; build(L);
  enemies = L.boss ? [mkEnemy('boss', nr - 2, 12)] : L.en.map(([t, r, c]) => mkEnemy(t, r, c));
  shots = []; bolts = []; items = []; fx = [];
  players.forEach((p) => { if (!p.out) spawn(p); });
  if (Q.get('tp') && L.door) players.forEach((p) => { p.x = L.door[1] * T + 6; p.y = L.door[0] * T - p.h - 2; });
  door = L.door ? { x: L.door[1] * T, y: L.door[0] * T - 44, w: 32, h: 44 } : null; rainN = 0; rainT = 2.5; camY = Math.max(0, nr * T - H);
  state = 'play'; introT = 2.2;
}
function newGame(n) { nPl = n; players = []; for (let i = 0; i < n; i++) players.push(mkPlayer(i)); const m = (Q.get('lvl') || '').match(/^(\d+)-(\d+)$/); startLevel(m ? (m[1] - 1) * 10 + (m[2] - 1) : Number(Q.get('lvl')) || 0); }

// ---------- input ----------
function nearestE(p, pref) { let best = null, bd = 1e9; enemies.forEach((e) => { if (e.dead || e.st === 'held') return; const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y) * 1.5 - (pref && e.st === 'ball' ? 200 : 0); if (d < bd) { bd = d; best = e; } }); return best; }
function input(p) {
  if (Q.get('auto')) {
    const t = door ? { x: door.x, y: door.y, w: door.w, h: door.h, st: 'door' } : nearestE(p, true); if (!t) return {}; const dx = t.x - p.x, dy = t.y + t.h - (p.y + p.h);
    const want = t.st === 'ball' || t.st === 'door' ? 0 : 120;
    return { l: dx < -want - 6, r: dx > want + 6, j: dy < -40 && p.ground && Math.random() < 0.08, s: t.st === 'door' || (t.st === 'walk' && Math.abs(dy) < 30 && Math.abs(dx) < 240), t: true, u: true };
  }
  const k = CTRL[p.idx]; return { l: keys[k.l], r: keys[k.r], j: hit[k.j], s: keys[k.s], t: hit[k.s], u: hit[k.j] };
}

// ---------- logica ----------
function hurt(p) {
  if (p.inv > 0 || p.out) return; if (p.hold) { p.hold.st = 'ball'; p.hold.vy = -200; p.hold = null; } ghost(p.idx ? 'salomon' : 'adam', 10, p.x + 10, p.y + 30, 46, -p.face * 120, p.face); p.lives--; shake = 0.25; beep(120, 0.4, 'sawtooth', 0.06); pop(p.x + 11, p.y + 14, '#7cf');
  if (p.lives <= 0) { p.out = true; return; } spawn(p); p.spdT = p.rngT = p.powT = 0;
}
function throwBall(p) {
  const e = p.hold; p.hold = null; e.st = 'roll'; e.owner = p; e.bounce = 0; e.chain = 0; e.vx = p.face * 360; e.vy = -120; p.sa = 0.22;
  e.x = p.x + (p.face > 0 ? p.w + 2 : -e.w - 2); e.y = p.y + 2; if (tile(Math.floor((e.x + (p.face > 0 ? e.w : 0)) / T), Math.floor((e.y + e.h / 2) / T)) === '#') e.x = p.x; beep(260, 0.15, 'square', 0.05);
}
function ghost(key, f, x, y, th, vx, face) { fx.push({ k: 'spr', key, f, x, y, th, vx, vy: -330, rot: 0, vr: vx < 0 ? -6 : 6, face: face < 0, life: 1.1 }); }
function burst(x, y, th) { fx.push({ k: 'burst', x, y, th: th || 40, life: 0.35, l0: 0.35 }); }
function pop(x, y, col) { for (let i = 0; i < 14; i++) fx.push({ k: 'p', x, y, vx: rnd(-160, 160), vy: rnd(-220, 60), life: rnd(0.3, 0.7), col }); }
function text(x, y, s, col) { fx.push({ k: 't', x, y, vy: -40, life: 0.9, s, col: col || '#fff' }); }
function dropItem(x, y) { if (Math.random() > 0.28) return; const t = ['spd', 'rng', 'pow', 'life'][Math.floor(Math.random() * (Math.random() < 0.1 ? 4 : 3))]; items.push({ t, x: x - 9, y: y - 9, w: 18, h: 18, vx: 0, vy: -200, life: 9 }); }
function killBot(e, by) {
  if (e.dead) return; e.dead = true; ghost(EK[e.t][0], { w: 7, j: 3, s: 7, p: 3, a: 3, d: 3 }[e.t], e.x + e.w / 2, e.y + e.h, EK[e.t][1], (by.vx || 0) * 0.6, 1); burst(e.x + 12, e.y + 14, 44); const o = by.owner; by.chain++; const pts = Math.min(1600, 100 * 2 ** (by.chain - 1));
  if (o) o.score += pts; text(e.x, e.y, '+' + pts, '#ffd23a'); pop(e.x + 12, e.y + 13, '#ff6a3a'); dropItem(e.x + 12, e.y + 13); beep(220, 0.2, 'square', 0.05);
}
function shotHit(e, s) {
  if (e.t === 'boss') { e.hp--; e.flash = 0.1; if (e.hp <= 0) bossDown(e, s.o); return; }
  if (e.t === 'c') { e.hp--; e.flash = 0.1; if (e.hp <= 0) capoDown(e, s.o); return; }
  if (e.t === 'a' && e.st === 'walk' && s.vx * e.dir < 0) { pop(s.x, s.y, '#9cf'); beep(900, 0.05, 'square', 0.03); return; }
  if (e.st !== 'walk') return; e.ch++; e.chT = 3; e.flash = 0.12; beep(500 + e.ch * 120, 0.08, 'triangle', 0.05);
  if (e.ch >= (s.o.powT > 0 ? 2 : 3)) { e.st = 'ball'; e.ballT = 7; e.vx = 0; e.owner = s.o; }
}
function capoDown(e, o) { e.dead = true; fx.push({ k: 'spr', key: 'capo', f: 7, x: e.x + e.w / 2, y: e.y + e.h, th: 72, vx: 0, vy: 0, rot: 0, vr: 0, face: false, life: 2.5, still: true }); o.score += 2000; burst(e.x + 20, e.y + 30, 90); for (let i = 0; i < 5; i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ffd23a'); items.push({ t: 'life', x: e.x + 12, y: e.y + 20, w: 18, h: 18, vx: 0, vy: -250, life: 12 }); beep(100, 0.6, 'sawtooth', 0.07); }
function bossDown(e, o) { e.dead = true; fx.push({ k: 'spr', key: 'boss', f: 3, x: e.x + e.w / 2, y: e.y + e.h, th: 100, vx: 0, vy: 0, rot: 0, vr: 0, face: false, life: 99, still: true }); o.score += 5000; for (let i = 0; i < 6; i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ff9a3a'); beep(80, 0.8, 'sawtooth', 0.08); enemies.forEach((x) => { if (x !== e) x.dead = true; }); state = 'win'; timer = 0; }
function updPlayer(p, dt) {
  if (p.out) return; const I = input(p), sp = p.spdT > 0 ? 235 : 165;
  p.inv = Math.max(0, p.inv - dt); p.sa -= dt; p.hc -= dt; p.shotCd -= dt; p.spdT -= dt; p.rngT -= dt; p.powT -= dt;
  p.vx = (I.r ? sp : 0) - (I.l ? sp : 0); if (I.r && !I.l) p.face = 1; if (I.l && !I.r) p.face = -1; if (p.vx) p.anim += dt * 12;
  if (I.j && p.ground) { p.vy = -610; beep(330, 0.1, 'triangle', 0.03); }
  p.vy = Math.min(p.vy + G * dt, 720); moveBody(p, dt);
  if (p.hold) { if (I.t && p.hc <= 0) throwBall(p); } else if (I.s && p.shotCd <= 0) { p.shotCd = 0.26; p.sa = 0.22; shots.push({ x: p.x + 11 + p.face * 12, y: p.y + 13, vx: p.face * 470, life: p.rngT > 0 ? 0.6 : 0.3, o: p }); beep(700, 0.07, 'square', 0.03); }
  enemies.forEach((e) => {
    if (e.dead || !ov(p, e)) return;
    if (e.st === 'ball') { if (!p.hold) { e.st = 'held'; e.owner = p; p.hold = e; p.hc = 0.25; beep(520, 0.1, 'triangle', 0.05); } }
    else if (e.st === 'walk' && e.act !== 'stun' && ov(p, e, 4)) hurt(p);
  });
  if (door && I.u && state === 'play' && ov(p, door)) { state = 'clear'; timer = 2.2; players.forEach((q) => { q.score += 1000; }); beep(660, 0.4, 'triangle', 0.06); }
  items.forEach((it) => { if (it.dead || !ov(p, it)) return; it.dead = true; if (it.t === 'spd') p.spdT = 12; if (it.t === 'rng') p.rngT = 12; if (it.t === 'pow') p.powT = 12; if (it.t === 'life') p.lives = Math.min(5, p.lives + 1); p.score += 50; beep(880, 0.15, 'triangle', 0.05); text(p.x, p.y - 10, it.t === 'life' ? '+1 VITA' : 'POTENZIATO', '#7cf'); });
}
function wake(e) { e.st = 'walk'; e.ch = 0; e.bx = 0; e.dv = 0; e.ret = false; if (e.t === 'p') e.hang = false; }
function updDrone(e, dt, near) {
  e.vy = 0; if (!e.bx) { e.bx = e.x; e.by = e.y; e.ang = 0; }
  if (e.dv > 0) { e.dv -= dt; e.x += e.tvx * dt; e.y += e.tvy * dt; if (tile(Math.floor((e.x + e.w / 2) / T), Math.floor((e.y + e.h / 2) / T)) === '#') e.dv = 0; if (e.dv <= 0) e.ret = true; }
  else if (e.ret) { const dx = e.bx - e.x, dy = e.by - e.y, d = Math.hypot(dx, dy); if (d < 8) e.ret = false; else { e.x += dx / d * 170 * dt; e.y += dy / d * 170 * dt; e.dir = dx > 0 ? 1 : -1; } }
  else {
    e.ang += dt * 1.3; const nx = e.bx + Math.cos(e.ang) * 100, ny = e.by + Math.sin(e.ang * 1.4) * 24; e.dir = nx > e.x ? 1 : -1;
    if (tile(Math.floor((nx + e.w / 2) / T), Math.floor((ny + e.h / 2) / T)) !== '#') { e.x = nx; e.y = ny; }
    if (e.cd <= 0 && near) { e.cd = rnd(3, 4.5); const dx = near.x - e.x, dy = near.y - e.y, d = Math.hypot(dx, dy) || 1; e.tvx = dx / d * 270; e.tvy = dy / d * 270; e.dv = 0.7; e.sf = 0.4; e.dir = dx > 0 ? 1 : -1; bolts.push({ x: e.x + 15, y: e.y + 14, vx: dx / d * 250, vy: dy / d * 250, life: 3 }); beep(350, 0.12, 'sawtooth', 0.03); }
  }
}
function updHang(e, dt, near) {
  e.vy = 0; e.vx = e.dir * 70; e.x += e.vx * dt;
  const hx = Math.floor((e.x + (e.dir > 0 ? e.w : 0)) / T), hy = Math.floor((e.y + e.h / 2) / T), above = tile(Math.floor((e.x + e.w / 2 + e.dir * 10) / T), Math.floor((e.y - 3) / T));
  if (tile(hx, hy) === '#' || (above !== '=' && above !== '#')) { e.x -= e.vx * dt; e.dir = -e.dir; }
  if (near && e.cd <= 0 && near.y > e.y && Math.abs(near.x + 10 - (e.x + e.w / 2)) < 40) { e.hang = false; e.sf = 0.5; e.vy = 120; e.cd = 2; }
}
function updCapo(e, dt, near) {
  if (e.act === 'stun') { e.actT -= dt; e.vx = 0; moveBody(e, dt); if (e.actT <= 0) { e.act = null; e.cd = 1; } return; }
  if (e.act === 'slam') { e.actT -= dt; e.vx = 0; moveBody(e, dt); if (e.actT < 0.3 && !e.did) { e.did = true; shake = 0.3; beep(70, 0.3, 'sawtooth', 0.08); for (const d of [-1, 1]) bolts.push({ x: e.x + e.w / 2 + d * 20, y: e.y + e.h - 8, vx: d * 230, vy: 0, life: 2.4 }); } if (e.actT <= 0) { e.act = null; e.cd = rnd(1.8, 2.8); } return; }
  if (e.act === 'laser') { e.actT -= dt; e.vx = 0; moveBody(e, dt); if (e.actT < 0.45 && !e.did) { e.did = true; bolts.push({ x: e.x + e.w / 2 + e.dir * 24, y: e.y + 26, vx: e.dir * 420, vy: 0, life: 2.5 }); beep(500, 0.2, 'sawtooth', 0.05); } if (e.actT <= 0) { e.act = null; e.cd = rnd(1.8, 2.8); } return; }
  if (near) e.dir = near.x + 10 > e.x + e.w / 2 ? 1 : -1; e.vx = e.dir * 62; moveBody(e, dt);
  if (e.cd <= 0) { e.did = false; if (Math.random() < 0.55) { e.act = 'slam'; e.actT = 0.7; } else { e.act = 'laser'; e.actT = 0.9; } }
}
function updEnemy(e, dt) {
  e.flash = Math.max(0, e.flash - dt); e.sf -= dt; e.vy = Math.min(e.vy + G * dt, 720);
  if (e.ch > 0) { e.chT -= dt; if (e.chT <= 0) e.ch = 0; }
  if (e.st === 'held') { const o = e.owner; e.vx = e.vy = 0; e.x = o.x + o.w / 2 - e.w / 2; e.y = o.y - e.h - 4; e.ballT -= dt; if (e.ballT <= 0) { wake(e); o.hold = null; burst(e.x + 12, e.y + 14, 44); } return; }
  if (e.st === 'ball') { e.vx = 0; moveBody(e, dt); e.ballT -= dt; if (e.ballT <= 0) { wake(e); burst(e.x + 12, e.y + 14, 44); } return; }
  if (e.st === 'roll') {
    moveBody(e, dt); if (e.hitX) { e.vx = -e.vx; e.bounce++; beep(150, 0.08, 'square', 0.04); }
    enemies.forEach((o) => { if (o === e || o.dead || o.st === 'held' || !ov(e, o)) return; if (o.t === 'boss') { o.hp -= 4; o.flash = 0.3; e.bounce = 99; if (o.hp <= 0) bossDown(o, e.owner); } else if (o.t === 'c') { o.hp -= 6; o.flash = 0.3; o.act = 'stun'; o.actT = 2; e.bounce = 99; if (o.hp <= 0) capoDown(o, e.owner); } else killBot(o, e); });
    if (e.bounce >= 5) { e.dead = true; if (e.owner) { e.owner.score += 100 * 2 ** e.chain; text(e.x, e.y, '+' + 100 * 2 ** e.chain, '#ffd23a'); } pop(e.x + 12, e.y + 13, '#7cf'); burst(e.x + 12, e.y + 14, 50); dropItem(e.x + 12, e.y + 13); }
    return;
  }
  const pl = players.filter((p) => !p.out), near = pl.sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
  e.cd -= dt;
  if (e.t === 'd') { updDrone(e, dt, near); return; }
  if (e.t === 'p' && e.hang) { updHang(e, dt, near); return; }
  if (e.t === 'c') { updCapo(e, dt, near); return; }
  if (e.t === 'boss') {
    e.vx = e.dir * 55; moveBody(e, dt); if (e.hitX) e.dir = -e.dir;
    e.spawnCd -= dt; if (e.spawnCd <= 0 && enemies.length < 5) { e.spawnCd = 7; const b = mkEnemy('w', nr - 2, e.dir > 0 ? 1 : 23); enemies.push(b); }
    if (e.cd <= 0 && near) { e.cd = 1.8; e.sf = 0.35; const ax = near.x - e.x, ay = near.y - e.y, d = Math.hypot(ax, ay) || 1; for (const a of [-0.3, 0, 0.3]) { const c = Math.cos(a), s = Math.sin(a), vx = ax / d * 260, vy = ay / d * 260; bolts.push({ x: e.x + e.w / 2, y: e.y + 30, vx: vx * c - vy * s, vy: vx * s + vy * c, life: 4 }); } beep(260, 0.2, 'sawtooth', 0.04); }
    return;
  }
  if (e.t === 'w') {
    e.vx = e.dir * 62; if (e.ground && near && near.y + 28 < e.y - 10 && Math.abs(near.x - e.x) < 40 && Math.random() < 0.02) e.vy = -610;
  } else if (e.t === 'j') {
    e.vx = e.ground ? 0 : e.dir * 95; if (e.ground && e.cd <= 0) { e.cd = rnd(0.8, 1.6); e.vy = -(near && near.y < e.y - 40 ? 610 : 420); if (near) e.dir = near.x > e.x ? 1 : -1; }
  } else if (e.t === 's') {
    e.vx = e.cd < 0.5 ? 0 : e.dir * 42;
    if (e.cd <= 0 && near) { e.cd = rnd(2, 3); e.sf = 0.3; const d = near.x > e.x ? 1 : -1; e.dir = d; bolts.push({ x: e.x + 12, y: e.y + 12, vx: d * 240, vy: 0, life: 3 }); beep(300, 0.1, 'sawtooth', 0.03); }
  } else if (e.t === 'p') { e.vx = e.dir * 95; } else if (e.t === 'a') { e.vx = e.dir * 45; e.turnT = (e.turnT || rnd(2, 4)) - dt; if (e.turnT <= 0) { e.dir = -e.dir; e.turnT = rnd(2.5, 4.5); } }
  const wasG = e.ground; moveBody(e, dt); if (e.hitX) e.dir = -e.dir;
  if (e.ground && wasG && e.t !== 'j') { const ahead = tile(Math.floor((e.x + e.w / 2 + e.dir * 18) / T), Math.floor((e.y + e.h + 4) / T)); if (ahead === '.' && Math.random() < 0.5) e.dir = -e.dir; }
}
function update(dt) {
  if (state === 'title') { if (hit.Digit1 || hit.Enter) newGame(1); if (hit.Digit2) newGame(2); return; }
  if (state === 'over' || state === 'win') { timer += dt; if (timer > 1 && hit.Enter) state = 'title'; return; }
  if (state === 'clear') { timer -= dt; if (timer <= 0) startLevel(lvl + 1); fxStep(dt); updCam(dt); return; }
  introT -= dt; shake = Math.max(0, shake - dt);
  players.forEach((p) => updPlayer(p, dt)); enemies.forEach((e) => { if (!e.dead) updEnemy(e, dt); }); if (LV[lvl].rain) rainStep(dt); updCam(dt);
  shots.forEach((s) => { s.x += s.vx * dt; s.life -= dt; if (tile(Math.floor(s.x / T), Math.floor(s.y / T)) === '#') s.life = 0; enemies.forEach((e) => { if (!e.dead && s.life > 0 && ov({ x: s.x - 6, y: s.y - 6, w: 12, h: 12 }, e)) { shotHit(e, s); s.life = 0; } }); });
  bolts.forEach((b) => { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (tile(Math.floor(b.x / T), Math.floor(b.y / T)) === '#') b.life = 0; players.forEach((p) => { if (!p.out && b.life > 0 && ov({ x: b.x - 5, y: b.y - 5, w: 10, h: 10 }, p)) { b.life = 0; hurt(p); } }); });
  items.forEach((it) => { it.life -= dt; it.vy = Math.min(it.vy + G * dt, 500); it.vx = 0; moveBody(it, dt); if (it.life <= 0) it.dead = true; });
  shots = shots.filter((s) => s.life > 0); bolts = bolts.filter((b) => b.life > 0); items = items.filter((i) => !i.dead); enemies = enemies.filter((e) => !e.dead); fxStep(dt);
  if (players.every((p) => p.out)) { state = 'over'; timer = 0; return; }
  if (state === 'play' && !LV[lvl].boss && !LV[lvl].door && enemies.length === 0) { state = 'clear'; timer = 2.2; players.forEach((p) => { p.score += 500; }); beep(660, 0.4, 'triangle', 0.06); }
}
function rainStep(dt) {
  const R = LV[lvl].rain; rainT -= dt; if (rainT > 0 || rainN >= R.total) return; rainT = R.every;
  for (let i = 0; i < R.wave; i++) { const t = ['w', 'w', 'j', 's', 'a', 'd'][Math.floor(Math.random() * 6)], row = Math.max(1, Math.floor(camY / T)), e = mkEnemy(t, row, 2 + Math.floor(Math.random() * 21)); enemies.push(e); rainN++; }
  text(W / 2 - 60, camY + 70, 'ONDATA ' + rainN / R.wave + '/' + R.total / R.wave + '!', '#ff8a5a'); beep(200, 0.3, 'sawtooth', 0.05);
}
function updCam(dt) { const al = players.filter((p) => !p.out); if (!al.length) return; const my = al.reduce((a, p) => a + p.y, 0) / al.length, tgt = Math.max(0, Math.min(nr * T - H, my - H * 0.55)); camY += (tgt - camY) * Math.min(1, dt * 5); }
function fxStep(dt) { fx.forEach((f) => { f.life -= dt; if (f.still) return; f.x += (f.vx || 0) * dt; f.y += f.vy * dt; if (f.k === 'p' || f.k === 'spr') f.vy += (f.k === 'p' ? 700 : 900) * dt; if (f.k === 'spr') f.rot += f.vr * dt; }); fx = fx.filter((f) => f.life > 0); }

// ---------- disegno (provvisorio) ----------
const rain = Array.from({ length: 36 }, (_, i) => ({ x: i * 22 + 6, y: Math.random() * H, s: rnd(20, 60), t: Array.from({ length: 22 }, () => (Math.random() < 0.5 ? '0' : '1')).join('\n') }));
function drawBG(tm) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07122a'); g.addColorStop(1, '#0b0820'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.font = '12px monospace'; ctx.fillStyle = 'rgba(60,200,255,.07)'; rain.forEach((r) => { const y = (r.y + tm * r.s) % (H + 300) - 300; r.t.split('\n').forEach((ch, i) => ctx.fillText(ch, r.x, y + i * 16)); });
  ctx.strokeStyle = 'rgba(60,160,255,.06)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += T) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += T) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}
function drawTiles() {
  for (let r = Math.max(0, Math.floor(camY / T) - 1); r < Math.min(nr, Math.floor((camY + H) / T) + 2); r++) for (let c = 0; c < COLS; c++) {
    const t = grid[r][c], x = c * T, y = r * T;
    if (t === '#') { ctx.fillStyle = '#1b2440'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#26335c'; ctx.fillRect(x + 2, y + 2, T - 4, T - 4); ctx.strokeStyle = '#3fd0ff'; ctx.globalAlpha = 0.5; ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1); ctx.globalAlpha = 1; ctx.fillStyle = '#3fd0ff'; ctx.fillRect(x + 6, y + 14, 8, 2); ctx.fillRect(x + 14, y + 14, 2, 8); }
    else if (t === '=') { ctx.fillStyle = '#2d3a6b'; ctx.fillRect(x, y, T, 10); ctx.fillStyle = '#5fe0ff'; ctx.fillRect(x, y, T, 3); ctx.fillStyle = 'rgba(95,224,255,.25)'; ctx.fillRect(x, y + 3, T, 3); }
  }
  if (door) { const g = ctx.createLinearGradient(0, door.y, 0, door.y + door.h); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#ff9a3a'); ctx.shadowColor = '#ffcc55'; ctx.shadowBlur = 16; ctx.fillStyle = '#2a2140'; ctx.fillRect(door.x - 3, door.y - 3, door.w + 6, door.h + 3); ctx.fillStyle = g; ctx.fillRect(door.x + 2, door.y + 2, door.w - 4, door.h - 2); ctx.shadowBlur = 0; ctx.fillStyle = '#2a2140'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText('↑', door.x + door.w / 2, door.y + 24); ctx.textAlign = 'left'; }
}
function drawPlayer(p, tm) {
  if (p.out) return; if (p.inv > 0 && Math.floor(tm * 14) % 2) return; const key = p.idx ? 'salomon' : 'adam', cx = p.x + p.w / 2, fy = p.y + p.h, f = p.face < 0;
  let fr = 0; if (state === 'clear' || state === 'win') fr = 11; else if (p.sa > 0) fr = 9; else if (!p.ground) fr = p.vy < 0 ? 6 : 7; else if (Math.abs(p.vx) > 1) fr = 2 + (Math.floor(p.anim) % 4); else fr = Math.floor(tm * 1.6) % 7 === 0 ? 1 : 0;
  if (p.inv > 0) { ctx.globalAlpha = 0.5; spr('fx', 0, cx, fy + 8, 64, 0, 0, 32); ctx.globalAlpha = 1; }
  spr(key, fr, cx, fy + 1, 46, f);
  if (p.powT > 0 || p.rngT > 0 || p.spdT > 0) { ctx.strokeStyle = '#7cf'; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(cx, p.y + 14, 24, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
}
const EK = { w: ['walker', 34], j: ['js', 26], s: ['js', 26], boss: ['boss', 100], p: ['spider', 24], a: ['shield', 38], d: ['drone', 28], c: ['capo', 72] };
function drawBot(e, tm) {
  const [key, th] = EK[e.t], cx = e.x + e.w / 2, fy = e.y + e.h + 1, f = e.dir < 0; let fr = 0;
  const FR = { w: { walk: 0, ball: 5, hit: 6 }, j: { walk: 0, ball: 2, hit: 3 }, s: { walk: 4, ball: 6, hit: 7 }, boss: { walk: 0, ball: 0, hit: 2 } }[e.t];
  if (e.st === 'ball' || e.st === 'roll' || e.st === 'held') {
    const D = 38, bx = cx + (e.st === 'ball' && e.ballT < 2 ? Math.sin(tm * 40) * 2 : 0), by = e.y + e.h / 2, warn = e.ballT < 2 && e.st !== 'roll';
    ctx.globalAlpha = warn && Math.floor(tm * 10) % 2 ? 0.55 : 1; spr('fx', 0, bx, by + D / 2, D, 0, e.st === 'roll' ? tm * 9 * Math.sign(e.vx) : tm * 1.5, D / 2); ctx.globalAlpha = 1;
    if (e.st !== 'roll') { ctx.lineWidth = 3; ctx.strokeStyle = warn ? '#ff5a5a' : '#8fe'; ctx.beginPath(); ctx.arc(bx, by, D / 2 + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, e.ballT) / 7); ctx.stroke(); }
    return;
  }
  if (e.t === 'w') fr = e.flash > 0 ? FR.hit : Math.floor(tm * 8 + e.t0) % 4;
  else if (e.t === 'j') fr = e.flash > 0 ? FR.hit : e.ground ? 0 : 1;
  else if (e.t === 's') fr = e.flash > 0 ? FR.hit : e.sf > 0 ? 5 : 4;
  else if (e.t === 'p') fr = e.flash > 0 ? 2 : (e.sf > 0 || (!e.hang && !e.ground)) ? 1 : 0;
  else if (e.t === 'a') fr = e.flash > 0 ? 2 : e.sf > 0 ? 1 : 0;
  else if (e.t === 'd') fr = e.flash > 0 ? 2 : (e.dv > 0 || e.sf > 0) ? 1 : 0;
  else if (e.t === 'c') fr = e.flash > 0 ? 5 : e.act === 'stun' ? 6 : e.act === 'slam' ? 2 : e.act === 'laser' ? 4 : Math.floor(tm * 3 + e.t0) % 2;
  else fr = e.flash > 0 ? 2 : e.sf > 0 ? 1 : 0;
  const bob = e.t === 'd' ? Math.sin(tm * 6 + e.t0) * 2 : (e.t === 'p' || e.t === 'a') && Math.abs(e.vx) > 1 ? Math.abs(Math.sin(tm * 10 + e.t0)) * 1.5 : 0;
  if (LV[lvl].zombie) ctx.filter = 'sepia(1) hue-rotate(60deg) saturate(2.2) brightness(.9)';
  if (e.t === 'p' && e.hang) spr(key, fr, cx, fy, th, f, Math.PI, th / 2); else spr(key, fr, cx, fy - bob, th, f);
  ctx.filter = 'none';
  if (e.ch > 0) { ctx.globalAlpha = 0.2 + e.ch * 0.15; spr('fx', 0, cx, e.y + e.h + 6, 40, 0, 0, 20); ctx.globalAlpha = 1; }
}
function drawHUD() {
  ctx.font = 'bold 16px monospace'; ctx.textBaseline = 'middle';
  players.forEach((p, i) => { const x = i ? W - 250 : 12; ctx.fillStyle = PCOL[i].body; ctx.fillText(PCOL[i].name, x, 16); ctx.fillStyle = '#fff'; ctx.fillText(String(p.score).padStart(7, '0'), x + 80, 16); ctx.fillStyle = '#ff5a7a'; ctx.fillText('♥'.repeat(Math.max(0, p.lives)), x + 160, 16); });
  ctx.fillStyle = '#8fe'; ctx.textAlign = 'center'; ctx.fillText('QUADRO ' + lab(lvl) + (LV[lvl].boss ? ' · BOSS' : LV[lvl].mini ? ' · MINI-BOSS' : ''), W / 2, 16);
  if (LV[lvl].rain) { ctx.fillStyle = '#ffb27a'; ctx.fillText('ONDATA ' + Math.min(4, Math.ceil(rainN / 5)) + '/4 · SALI ALLA PORTA', W / 2, 46); } ctx.textAlign = 'left';
  const b = enemies.find((e) => e.t === 'boss'); if (b) { ctx.fillStyle = '#300'; ctx.fillRect(W / 2 - 150, H - 28, 300, 10); ctx.fillStyle = '#f33'; ctx.fillRect(W / 2 - 150, H - 28, 300 * Math.max(0, b.hp) / b.maxHp, 10); }
}
function center(s, y, size, col) { ctx.font = 'bold ' + size + 'px monospace'; ctx.fillStyle = col || '#fff'; ctx.textAlign = 'center'; ctx.fillText(s, W / 2, y); ctx.textAlign = 'left'; }
function draw(tm) {
  ctx.save(); if (shake > 0) ctx.translate(rnd(-3, 3), rnd(-3, 3)); drawBG(tm);
  if (state === 'title') {
    center('HUMANITY 404', 120, 56, '#5fe0ff'); center('Principessa non trovata', 156, 18, '#8aa');
    ['L\'Intelligenza Artificiale A.I.D.A. ha rapito la principessa HUMANITY.', 'Solo i principi ADAM e SALOMON, con la loro sfera blu', 'di energia cinetica, possono entrare nella rete e salvarla.', '', 'Colpisci i robot finché finiscono in una sfera: toccala per raccoglierla,', 'poi lanciala quando vuoi! Entro 7 secondi, o il bot si risveglia.'].forEach((s, i) => center(s, 230 + i * 26, 17, '#cde'));
    center('ADAM:  frecce · SU salta · SPAZIO spara / lancia', 440, 16, PCOL[0].body); center('SALOMON:  A D · W salta · F spara / lancia', 468, 16, PCOL[1].body);
    center('Premi 1 = un giocatore     2 = due giocatori', 540, 20, '#ffd23a'); spr('adam', 8, 48, 600, 78); spr('salomon', 8, 112, 600, 78); spr('princess', 0, 752, 604, 120); ctx.restore(); return;
  }
  ctx.save(); ctx.translate(0, -Math.round(camY)); drawTiles(); items.forEach((it) => { if (it.life < 2 && Math.floor(tm * 10) % 2) return; spr('fx', { spd: 5, rng: 6, pow: 7, life: 8 }[it.t], it.x + 9, it.y + 9 + 13, 26 * 143 / 143 * 0.95 / 0.95); });
  enemies.forEach((e) => drawBot(e, tm)); players.forEach((p) => drawPlayer(p, tm));
  shots.forEach((s) => spr('fx', 3, s.x, s.y + 11, 30, s.vx < 0));
  bolts.forEach((b) => spr('fx', 4, b.x, b.y + 9, 24, b.vx < 0, Math.atan2(b.vy, Math.abs(b.vx)) * (b.vx < 0 ? -1 : 1), 9));
  fx.forEach((f) => { if (f.k === 'spr') { ctx.globalAlpha = Math.min(1, f.life * 2); spr(f.key, f.f, f.x, f.y, f.th, f.face, f.rot, f.th * 0.5); ctx.globalAlpha = 1; } else if (f.k === 'burst') { const a = 1 - f.life / f.l0; ctx.globalAlpha = 1 - a * a; spr('fx', 9, f.x, f.y + f.th * (0.25 + a * 0.2), f.th * (0.6 + a * 0.9)); ctx.globalAlpha = 1; } else if (f.k === 'p') { ctx.fillStyle = f.col; ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillRect(f.x, f.y, 4, 4); ctx.globalAlpha = 1; } else { ctx.font = 'bold 14px monospace'; ctx.fillStyle = f.col; ctx.fillText(f.s, f.x, f.y); } });
  ctx.restore();
  drawHUD();
  if (introT > 0 && state === 'play') { ctx.globalAlpha = Math.min(1, introT); center(lab(lvl) + '  ' + LV[lvl].name, H / 2 - 20, 32, '#5fe0ff'); center(LV[lvl].boss ? 'Colpiscila finché cede. Attenzione ai suoi colpi!' : (LV[lvl].hint || 'Intrappola, raccogli e lancia le sfere'), H / 2 + 20, 18, '#cde'); ctx.globalAlpha = 1; }
  if (state === 'clear') center('QUADRO COMPLETATO!', H / 2, 40, '#ffd23a');
  if (state === 'over') { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H); center('GAME OVER', H / 2 - 10, 54, '#f55'); center('A.I.D.A. ha vinto... per ora. Premi INVIO', H / 2 + 36, 18, '#cde'); }
  if (state === 'win') { ctx.fillStyle = 'rgba(0,10,30,.75)'; ctx.fillRect(0, 0, W, H); center('A.I.D.A. SPENTA!', H / 2 - 70, 46, '#5fe0ff'); center('La principessa HUMANITY è libera.', H / 2 - 20, 22, '#fff'); center('Grazie, Adam e Salomon!', H / 2 + 14, 20, '#ffd23a'); center('Punteggio: ' + players.map((p) => PCOL[p.idx].name + ' ' + p.score).join('   '), H / 2 + 60, 16, '#cde'); center('INVIO per ricominciare', H / 2 + 100, 16, '#8aa'); spr('princess', 0, 100, 440, 230); }
  ctx.restore();
}
let last = performance.now();
function frame(t) { const dt = Math.min(0.033, (t - last) / 1000); last = t; update(dt); draw(t / 1000); for (const k in hit) delete hit[k]; requestAnimationFrame(frame); }
if (Q.get('p') || Q.get('auto')) newGame(Number(Q.get('p')) || 1);
if (Q.get('sim')) for (let i = 0; i < Number(Q.get('sim')) * 60; i++) update(1 / 60);
if (Q.get('dbg')) setInterval(() => console.log('DBG ' + JSON.stringify({ st: state, introT: +introT.toFixed(2), tm: Math.round(performance.now()), pl: players.map((p) => [Math.round(p.x), Math.round(p.y), p.inv.toFixed(1), p.out, p.lives]), en: enemies.length })), 1000);
requestAnimationFrame(frame);
})();
