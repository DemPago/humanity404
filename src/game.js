'use strict';
// HUMANITY 404 — prototipo. Grafica provvisoria disegnata a codice: gli sprite veri si agganciano dopo.
(() => {
const T = 32, COLS = 25, ROWS = 19, W = T * COLS, H = T * ROWS, G = 1600;
const cv = document.getElementById('c'), ctx = cv.getContext('2d'); cv.width = W; cv.height = H;
const Q = new URLSearchParams(location.search);
const keys = {}, hit = {};
addEventListener('keydown', (e) => { if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (!keys[e.code]) hit[e.code] = true; keys[e.code] = true; });
addEventListener('keyup', (e) => { keys[e.code] = false; });
const CTRL = [{ l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', s: 'Space', b: 'KeyC' }, { l: 'KeyA', r: 'KeyD', j: 'KeyW', s: 'KeyF', b: 'KeyS' }];
const rnd = (a, b) => a + Math.random() * (b - a);
const IMG = {}; for (const k in window.SP) { const im = new Image(); im.src = 'assets/' + SP[k].f + '?v=8'; IMG[k] = im; }
// disegna il frame f dello sheet 'key': piedi in (cx,fy), altezza di riferimento th; flip orizzontale, rotazione attorno al perno piv
function spr(key, f, cx, fy, th, flip, rot, piv) {
  const s = SP[key], im = IMG[key]; if (!im.complete || !im.naturalWidth) return; const k = th / s.refH;
  ctx.save(); ctx.translate(cx, fy); if (rot) { ctx.translate(0, -piv); ctx.rotate(rot); ctx.translate(0, piv); } ctx.scale(flip ? -k : k, k);
  ctx.drawImage(im, (f % s.cols) * s.cw, Math.floor(f / s.cols) * s.ch, s.cw, s.ch, -s.cw / 2, -s.base, s.cw, s.ch); ctx.restore();
}
const BONUS_BG = new Image(); BONUS_BG.src = 'assets/bg/bonus.webp';
const BG = []; for (let i = 1; i <= 5; i++) { const im = new Image(); im.src = 'assets/bg/z' + i + '.webp?v=8'; BG.push(im); }
let ac = null;
let muted = false, paused = false, bombsL = [];
function beep(f, d, type, v) { if (muted) return; try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'square'; o.frequency.value = f; g.gain.value = v || 0.04; o.connect(g); g.connect(ac.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.stop(ac.currentTime + d); } catch (e) {} }

// ---------- livelli: piattaforme '=' (si attraversano da sotto), blocchi '#', nemici w=walker j=jumper s=shooter ----------
// Zona 1 (Periferia). Ordine: 1-6 normali, 1-7 zombie, 1-8 torre con porta, 1-9 tre piani, 1-10 boss. 'p' = ragno (appeso: riga = sotto cui pende), 'a' = bot con scudo, 'd' = drone, 'c' = Capo Bot.
const TOWER = (() => { const pl = []; [42, 39, 36, 33, 30, 27, 24, 21, 18, 15, 12, 9, 6].forEach((r, i) => pl.push(i % 3 === 0 ? [r, 1, 14] : i % 3 === 1 ? [r, 11, 23] : [r, 6, 18])); return pl; })();
const LV = [  // salto = ~116 px: i dislivelli tra superfici sono al massimo 3 righe (96 px)
  { name: 'Periferia della rete', plat: [[15, 1, 8], [15, 16, 23], [12, 5, 19], [9, 1, 8], [9, 16, 23], [6, 5, 19]], en: [['w', 14, 4], ['w', 14, 20], ['w', 11, 10], ['w', 5, 12]] },
  { name: 'Scala di dati', plat: [[15, 1, 7], [12, 5, 11], [9, 9, 15], [6, 13, 19], [3, 17, 23]], en: [['w', 14, 3], ['j', 11, 8], ['w', 8, 12], ['j', 5, 16], ['w', 2, 20], ['w', 17, 22]] },
  { name: 'Il pilastro', hint: 'Attenzione ai ragni appesi: si lasciano cadere!', plat: [[12, 1, 9], [12, 15, 23], [9, 5, 19], [6, 1, 9], [6, 15, 23]], solid: [[17, 11, 13], [16, 11, 13], [15, 11, 13]], en: [['s', 11, 4], ['s', 11, 20], ['w', 8, 10], ['j', 8, 15], ['p', 10, 8], ['p', 13, 5], ['p', 1, 12], ['w', 17, 5], ['j', 17, 20]] },
  { name: 'Il ponte', hint: 'I bot con lo scudo si colpiscono da dietro!', plat: [[15, 2, 22], [12, 1, 9], [12, 15, 23], [9, 7, 17], [6, 1, 8], [6, 16, 23], [3, 7, 17]], en: [['a', 14, 6], ['j', 14, 18], ['w', 11, 4], ['s', 11, 20], ['a', 8, 10], ['s', 5, 4], ['j', 5, 20], ['w', 2, 12]] },
  { name: 'Il Capo Bot', mini: true, chp: 22, hint: 'Salta le onde d\'urto. Una sfera lanciata lo stordisce!', plat: [[15, 1, 6], [15, 18, 23], [12, 8, 16]], en: [['c', 17, 12], ['w', 14, 3], ['w', 14, 21]] },
  { name: 'Zig-zag', hint: 'Droni in picchiata: tienili d\'occhio!', plat: [[15, 1, 6], [15, 19, 23], [12, 8, 16], [9, 1, 9], [9, 15, 23], [6, 3, 21], [3, 9, 15]], en: [['s', 14, 3], ['a', 14, 21], ['d', 9, 12], ['s', 8, 5], ['d', 6, 20], ['w', 5, 8], ['p', 7, 12], ['w', 2, 12]] },
  { name: 'Notte degli zombie', zombie: true, hint: 'A.I.D.A. ha spento anche loro...', plat: [[12, 3, 12], [12, 13, 22], [9, 1, 9], [9, 15, 23], [6, 5, 19], [3, 1, 8], [3, 16, 23]], solid: [[17, 8, 8], [16, 8, 8], [15, 8, 8], [17, 16, 16], [16, 16, 16], [15, 16, 16]], en: [['w', 14, 8], ['j', 17, 12], ['s', 17, 20], ['w', 11, 6], ['j', 11, 18], ['s', 8, 3], ['w', 5, 12], ['w', 2, 5], ['w', 17, 4]] },
  { name: 'La torre dei dati', hint: 'Sali fino alla porta (SU per entrare). A ogni bandiera arriva un’ondata!', rows: 46, plat: TOWER, door: [6, 7], rain: { total: 20, wave: 5, every: 8 }, en: [] },
  { name: 'Tre piani', hint: 'Tre piani, tre strutture diverse', plat: [[15, 1, 6], [15, 18, 23], [12, 1, 9], [12, 15, 23], [9, 3, 10], [9, 14, 21], [6, 1, 5], [6, 9, 15], [6, 19, 23], [3, 2, 8], [3, 16, 22]], solid: [[17, 11, 13], [16, 11, 13], [15, 11, 13], [2, 12, 12], [1, 12, 12]], en: [['w', 14, 3], ['a', 14, 20], ['j', 17, 6], ['s', 17, 20], ['w', 11, 4], ['d', 8, 12], ['p', 13, 20], ['j', 8, 6], ['a', 8, 18], ['s', 5, 11], ['w', 5, 21], ['w', 2, 5], ['s', 2, 19]] },
  { name: 'FIREWALL', boss: true, bhp: 50, hint: 'Il guardiano della Periferia (sprite provvisorio)', plat: [[15, 2, 7], [15, 17, 22], [12, 9, 15]], en: [] },
];
const lab = (n) => (Math.floor(n / 10) + 1) + '-' + (n % 10 + 1), zoneOf = (n) => Math.floor(n / 10);
const ZN = [{ n: 'Periferia', f: 'la Voce' }, { n: 'Fabbrica', f: 'i Colori' }, { n: 'Città automatica', f: 'i Ricordi' }, { n: 'Orbita', f: 'i Sogni' }, { n: 'Nucleo', f: 'il Cuore' }];
const ZTINT = ['hue-rotate(110deg)', 'hue-rotate(190deg) saturate(1.3)', 'hue-rotate(40deg) saturate(1.2)', 'hue-rotate(260deg)', 'none'];
const ZT = [{ W: ['w'], J: ['j'], S: ['s'], A: ['a'], F: ['d'] }, { W: ['w', 'f'], J: ['j', 'm'], S: ['s', 'n'], A: ['a'], F: ['d'] }, { W: ['w', 'k', 'r'], J: ['j', 'r'], S: ['s', 't'], A: ['a', 't'], F: ['d'] },
  { W: ['w', 'h', 'g'], J: ['j', 'h'], S: ['s', 'h'], A: ['a', 'g'], F: ['d', 'y'] }, { W: ['w', 'x'], J: ['j', 'x'], S: ['s', 'q'], A: ['a', 'q'], F: ['d', 'v'] }];
const ROLE = { w: 'W', j: 'J', s: 'S', a: 'A', d: 'F', p: 'P' };
const TPL = {
  periferia: LV[0], scala: LV[1], pilastro: LV[2], ponte: LV[3], zigzag: LV[5], camere: LV[6], mini: LV[4], tower: LV[7], piani: LV[8], boss: LV[9],
  griglia: { plat: [[15, 2, 5], [15, 10, 14], [15, 19, 22], [12, 6, 9], [12, 15, 18], [9, 2, 5], [9, 10, 14], [9, 19, 22], [6, 6, 9], [6, 15, 18], [3, 2, 5], [3, 10, 14], [3, 19, 22]], en: [['w', 14, 3], ['j', 14, 12], ['s', 14, 20], ['w', 11, 7], ['w', 11, 17], ['j', 8, 3], ['s', 8, 12], ['w', 8, 20], ['j', 5, 7]] },
  cuore: { plat: [[15, 3, 9], [15, 15, 21], [12, 1, 5], [12, 19, 23], [12, 8, 16], [9, 4, 20], [6, 1, 9], [6, 15, 23], [3, 8, 16]], solid: [[17, 11, 13], [16, 11, 13]], en: [['s', 14, 5], ['s', 14, 19], ['w', 11, 3], ['w', 11, 21], ['j', 11, 12], ['w', 8, 8], ['s', 8, 16], ['j', 5, 4], ['w', 5, 20], ['w', 2, 12]] },
};
const mir = (L) => Object.assign({}, L, { plat: L.plat.map(([r, a, b]) => [r, 24 - b, 24 - a]), solid: (L.solid || []).map(([r, a, b]) => [r, 24 - b, 24 - a]), en: L.en.map(([t, r, c]) => [t, r, 24 - c]), door: L.door ? [L.door[0], 24 - L.door[1]] : undefined });
const NAMES = [null, ['Catena di montaggio', 'Fonderia', 'Pressa idraulica', 'Magazzino', 'Caldaie'], ['Incrocio', 'Viale dei semafori', 'Centrale di sorveglianza', 'Parcheggio', 'Tangenziale'], ['Hangar', 'Antenna parabolica', 'Corridoio orbitale', 'Modulo laboratorio', 'Pannelli solari'], ['Dati corrotti', 'Memoria frammentata', 'Il vuoto', 'Specchi di codice', 'Soglia del nucleo']];
const MINIS = ['Il Capo Bot', 'Il Caposquadra', 'Il Vigile Capo', 'Il Comandante', 'Il Cavaliere Corrotto'], ZOMBN = ['Notte degli zombie', 'Turno di notte zombie', 'Ora di punta zombie', 'Zombie nello spazio', 'Zombie glitch'];
const TOWN = ['La torre dei dati', 'La ciminiera', 'Il grattacielo', 'L\'antenna', 'La torre corrotta'], PIAN = ['Tre piani', 'Tre reparti', 'Tre livelli', 'Tre ponti', 'Tre strati'], BOSSN = ['FIREWALL', 'FORGIA-9', 'PANOPTICON', 'SATELLITE-X', 'A.I.D.A.'];
const ORDER = [null, ['griglia', 'ponte', 'cuore', 'pilastro', 'zigzag'], ['scala', 'zigzag', 'griglia', 'ponte', 'cuore'], ['pilastro', 'cuore', 'scala', 'griglia', 'zigzag'], ['cuore', 'griglia', 'ponte', 'zigzag', 'pilastro']];
function genEn(L, z, k) {
  const out = L.en.map(([t, r, c], i) => { const ro = ROLE[t]; if (ro === 'P') return ['p', r, c]; const lst = ZT[z][ro], al = lst.slice(0, Math.min(lst.length, 1 + Math.floor((k + 2) / 2))); return [al[(i + k) % al.length], r, c]; });
  if (z >= 2) out.push([ZT[z].W[k % ZT[z].W.length], 17, 4 + (k * 5) % 16]);
  return out;
}
for (let z = 1; z < 5; z++) {
  const fl = (L, k) => ((z + k) % 2 ? mir(L) : L);
  [0, 1, 2, 3, 5].forEach((slot, i) => { const L = fl(TPL[ORDER[z][i]], slot); LV.push({ name: NAMES[z][i], plat: L.plat, solid: L.solid, en: genEn(L, z, slot) }); if (slot === 3) { const M = fl(TPL.mini, 4); LV.push({ name: MINIS[z], mini: true, chp: 22 + 3 * z, hint: 'Salta le onde d\'urto. Una sfera lanciata lo stordisce!', plat: M.plat, en: [['c', 17, 12], [ZT[z].W[0], 14, z % 2 ? 21 : 3], [ZT[z].W[ZT[z].W.length - 1], 14, z % 2 ? 3 : 21]] }); } });
  const C = fl(TPL.camere, 6), zen = C.en.map(([t, r, c]) => [t === 'j' ? 'j' : t === 's' ? 's' : 'w', r, c]); if (z >= 2) zen.push(['w', 17, 10]);
  LV.push({ name: ZOMBN[z], zombie: true, hint: 'A.I.D.A. ha spento anche loro...', plat: C.plat, solid: C.solid, en: zen });
  const Tw = fl(TPL.tower, 7); LV.push({ name: TOWN[z], hint: 'Sali fino alla porta (SU per entrare). A ogni bandiera arriva un’ondata!', rows: 46, plat: Tw.plat, door: Tw.door, rain: { total: 20, wave: 5, every: Math.max(5, 8 - z) }, en: [] });
  const P = fl(TPL.piani, 8); LV.push({ name: PIAN[z], hint: 'Tre piani, tre strutture diverse', plat: P.plat, solid: P.solid, en: genEn(P, z, 6) });
  LV.push({ name: BOSSN[z], boss: true, bhp: 50 + 12 * z, hint: z === 4 ? 'L\'ultima sfida: A.I.D.A.!' : 'Il guardiano della zona (sprite provvisorio)', plat: TPL.boss.plat, en: [] });
}
LV[LV.length - 1].final = true;
// Arene di mini-boss e boss: una diversa per zona.
const MINI_P = [
  [[15, 1, 6], [15, 18, 23], [12, 8, 16]],
  [[15, 4, 8], [15, 16, 20], [12, 1, 3], [12, 11, 13], [12, 21, 23]],
  [[15, 1, 4], [15, 10, 14], [15, 20, 23], [12, 5, 9], [12, 15, 19], [9, 10, 14]],
  [[15, 1, 7], [15, 17, 23], [12, 9, 15], [9, 1, 5], [9, 19, 23]],
  [[15, 6, 18], [12, 1, 5], [12, 19, 23], [9, 7, 17]],
];
const BOSS_P = [
  [[15, 2, 7], [15, 17, 22], [12, 9, 15]],
  [[15, 1, 4], [15, 20, 23], [12, 5, 8], [12, 16, 19], [9, 10, 14]],
  [[15, 4, 9], [15, 15, 20], [12, 1, 4], [12, 20, 23]],
  [[15, 1, 5], [15, 10, 14], [15, 19, 23], [12, 5, 9], [12, 15, 19]],
  [[15, 3, 6], [15, 18, 21], [12, 8, 16], [9, 2, 6], [9, 18, 22]],
];
const MINI_H = ['Salta le onde d\'urto. Una sfera lanciata lo stordisce!', 'Carica a testa bassa: sali in alto e colpiscilo quando sbatte!', 'Si teletrasporta e spara: non restare sulla sua linea!', 'Salta addosso: passagli sotto e schiva l\'onda!', 'Lancia bombe a parabola: avvicinati tra un lancio e l\'altro!'];
const BOSS_H = ['Tre fiammate a ventaglio', 'Salta e fa tremare il pavimento', 'Fluttua: colpiscilo quando scende alla tua altezza', 'Si teletrasporta e bombarda dall\'alto', 'L\'ultima sfida: A.I.D.A.!'];
LV.forEach((L, i) => { if (L.mini) { L.plat = MINI_P[zoneOf(i)]; L.hint = MINI_H[zoneOf(i)]; } if (L.boss) { L.plat = BOSS_P[zoneOf(i)]; L.hint = BOSS_H[zoneOf(i)]; } });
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
function mkPlayer(i) { return { idx: i, x: 0, y: 0, w: 20, h: 30, sa: 0, hold: null, hc: 0, vx: 0, vy: 0, face: i ? -1 : 1, ground: false, lives: 3, score: 0, inv: 0, shotCd: 0, sjT: 0, sbT: 0, oneT: 0, imT: 0, bombs: 0, bomb: null, out: false, anim: 0 }; }
// Torri: tre checkpoint (righe delle piattaforme). Ognuno fa cadere un'ondata e diventa il punto di rientro.
const CPS = [33, 24, 15];
let cp = 0;
const cpPlat = (i) => LV[lvl].plat.find(([r]) => r === CPS[i]);
function spawn(p) {
  p.x = (p.idx ? 22 : 2) * T + 5; p.y = (nr - 1) * T - p.h; p.vx = p.vy = 0; p.inv = 2.5;
  if (cp > 0 && LV[lvl].rain) { const [r, a, b] = cpPlat(cp - 1); p.x = (a + b) / 2 * T + (p.idx ? 24 : -16); p.y = r * T - p.h; }
}
function mkEnemy(t, r, c) {
  const S = { boss: [100, 100], c: [42, 64], p: [34, 20], a: [28, 34], d: [30, 26], j: [24, 28], f: [28, 34], m: [34, 36], n: [36, 22], k: [26, 34], r: [40, 22], t: [26, 42], y: [30, 28], g: [30, 32], h: [24, 36], v: [28, 30], x: [26, 36], q: [30, 28] }[t] || [24, 30], w = S[0], h = S[1], hp = t === 'boss' ? 50 : t === 'c' ? 26 : 1;
  return { t, x: c * T + (T - w) / 2, y: t === 'p' ? r * T : (r + 1) * T - h, w, h, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1, st: 'walk', ch: 0, chT: 0, ballT: 0, cd: rnd(1, 2.5), bounce: 0, sf: 0, hp, maxHp: hp, flash: 0, ground: false, chain: 0, owner: null, t0: Math.random() * 9, spawnCd: 5, hang: t === 'p', act: null, actT: 0, dv: 0 };
}
function startLevel(n) {
  if (bonus && LV[lvl].bonus) LV[lvl] = bonus.snap.L; bonus = wantBonus = null;
  lvl = n; const L = LV[n]; build(L);
  enemies = L.boss ? [mkEnemy('boss', nr - 2, 12)] : L.en.map(([t, r, c]) => mkEnemy(t, r, c));
  shots = []; bolts = []; items = []; fx = []; bombsL = []; players.forEach((q) => { q.bomb = null; });
  cp = 0;
  players.forEach((p) => { if (!p.out) spawn(p); });
  if (Q.get('tp') && L.door) players.forEach((p) => { p.x = L.door[1] * T + 6; p.y = L.door[0] * T - p.h - 2; });
  enemies.forEach((e) => { if (e.t === 'boss') e.hp = e.maxHp = L.bhp || 50; if (e.t === 'c') e.hp = e.maxHp = L.chp || 26; });
  try { const b = Math.max(n, Number((JSON.parse(localStorage.getItem('h404') || '{}')).best) || 0); localStorage.setItem('h404', JSON.stringify({ best: b })); } catch (e) {}
  door = L.door ? { x: L.door[1] * T, y: L.door[0] * T - 44, w: 32, h: 44 } : null; rainN = 0; rainT = 2.5; camY = Math.max(0, nr * T - H);
  state = 'play'; introT = 2.2;
  if (Q.get('bonus')) items.push({ t: 'pg', x: 2 * T + 5, y: players[0].y, w: 18, h: 18, vx: 0, vy: 0, life: 9 });
}
function savedBest() { try { return Number((JSON.parse(localStorage.getItem('h404') || '{}')).best) || 0; } catch (e) { return 0; } }
function newGame(n, from) { nPl = n; players = []; for (let i = 0; i < n; i++) players.push(mkPlayer(i)); if (Q.get('pu')) players.forEach((q) => { q.bombs = 3; q.sjT = q.sbT = q.imT = 60; }); const m = (Q.get('lvl') || '').match(/^(\d+)-(\d+)$/); startLevel(from != null ? from : m ? (m[1] - 1) * 10 + (m[2] - 1) : Number(Q.get('lvl')) || 0); }

// ---------- input ----------
function nearestE(p, pref) { let best = null, bd = 1e9; enemies.forEach((e) => { if (e.dead || e.st === 'held') return; const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y) * 1.5 - (pref && e.st === 'ball' ? 200 : 0); if (d < bd) { bd = d; best = e; } }); return best; }
function input(p) {
  if (Q.get('auto')) {
    const t = door ? { x: door.x, y: door.y, w: door.w, h: door.h, st: 'door' } : nearestE(p, true); if (!t) return {}; const dx = t.x - p.x, dy = t.y + t.h - (p.y + p.h);
    const want = t.st === 'ball' || t.st === 'door' ? 0 : 120;
    return { l: dx < -want - 6, r: dx > want + 6, j: dy < -40 && p.ground && Math.random() < 0.08, s: t.st === 'door' || (t.st === 'walk' && Math.abs(dy) < 30 && Math.abs(dx) < 240), t: true, u: true, b: p.bomb ? (nearestE(p) && Math.abs(nearestE(p).x - p.bomb.x) < 90 && Math.abs(nearestE(p).y - p.bomb.y) < 60) : (p.bombs > 0 && Math.random() < 0.02) };
  }
  const k = CTRL[p.idx]; return { l: keys[k.l], r: keys[k.r], j: hit[k.j], s: keys[k.s], t: hit[k.s], u: hit[k.j], b: hit[k.b] };
}

// ---------- logica ----------
function hurt(p) {
  if (p.inv > 0 || p.imT > 0 || p.out) return; if (bonus) { bonus.end = 'COLPITO!'; return; } if (p.hold) { p.hold.st = 'ball'; p.hold.vy = -200; p.hold = null; } ghost(p.idx ? 'salomon' : 'adam', 10, p.x + 10, p.y + 30, 46, -p.face * 120, p.face); p.lives--; shake = 0.25; beep(120, 0.4, 'sawtooth', 0.06); pop(p.x + 11, p.y + 14, '#7cf');
  if (p.lives <= 0) { p.out = true; p.cont = 10; return; } spawn(p); p.sjT = p.sbT = p.oneT = 0;
}
function detonate(b, p) {
  if (b.dead) return; b.dead = true; if (p) p.bomb = null; const cx = b.x + 8, cy = b.y + 8, R = 105, by = { owner: p, chain: 0, vx: 0 };
  burst(cx, cy, 170); shake = 0.4; beep(70, 0.5, 'sawtooth', 0.09); for (let i = 0; i < 12; i++) pop(cx, cy, '#ffb24a');
  enemies.forEach((e) => { if (e.dead || Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) > R) return; if (e.t === 'boss') { e.hp -= 8; e.flash = 0.3; if (e.hp <= 0) bossDown(e, p); } else if (e.t === 'c') { e.hp -= 8; e.flash = 0.3; e.act = 'stun'; e.actT = 1.5; if (e.hp <= 0) capoDown(e, p); } else killBot(e, by); });
  bolts = bolts.filter((q) => Math.hypot(q.x - cx, q.y - cy) > R);
}
function throwBall(p) {
  const e = p.hold; p.hold = null; e.st = 'roll'; e.owner = p; e.bounce = 0; e.chain = 0; e.vx = p.face * 360; e.vy = -120; p.sa = 0.22;
  e.x = p.x + (p.face > 0 ? p.w + 2 : -e.w - 2); e.y = p.y + 2; if (tile(Math.floor((e.x + (p.face > 0 ? e.w : 0)) / T), Math.floor((e.y + e.h / 2) / T)) === '#') e.x = p.x; beep(260, 0.15, 'square', 0.05);
}
function ghost(key, f, x, y, th, vx, face) { fx.push({ k: 'spr', key, f, x, y, th, vx, vy: -330, rot: 0, vr: vx < 0 ? -6 : 6, face: face < 0, life: 1.1 }); }
function burst(x, y, th) { fx.push({ k: 'burst', x, y, th: th || 40, life: 0.35, l0: 0.35 }); }
function pop(x, y, col) { for (let i = 0; i < 14; i++) fx.push({ k: 'p', x, y, vx: rnd(-160, 160), vy: rnd(-220, 60), life: rnd(0.3, 0.7), col }); }
function text(x, y, s, col) { fx.push({ k: 't', x, y, vy: -40, life: 0.9, s, col: col || '#fff' }); }
function dropItem(x, y) { if (Math.random() > 0.28) return; if (LV[lvl].bonus) return; const q = Math.random(), t = q < 0.05 ? 'zp' : q < 0.15 ? 'mr' : q < 0.22 ? 'pg' : ['sj', 'sb', 'bm', 'im'][Math.floor(Math.random() * (Math.random() < 0.15 ? 4 : 3))]; items.push({ t, x: x - 9, y: y - 9, w: 18, h: 18, vx: 0, vy: -200, life: 9 }); }
function killBot(e, by) {
  if (e.dead) return; e.dead = true; ghost(sprDef(e).k, sprDef(e).ko, e.x + e.w / 2, e.y + e.h, sprDef(e).th, (by.vx || 0) * 0.6, 1); burst(e.x + 12, e.y + 14, 44); const o = by.owner; by.chain++; const pts = Math.min(1600, 100 * 2 ** (by.chain - 1));
  if (o) o.score += pts; text(e.x, e.y, '+' + pts, '#ffd23a'); pop(e.x + 12, e.y + 13, '#ff6a3a'); dropItem(e.x + 12, e.y + 13); beep(220, 0.2, 'square', 0.05);
}
function shotHit(e, s) {
  if (e.t === 'boss') { e.hp--; e.flash = 0.1; if (e.hp <= 0) bossDown(e, s.o); return; }
  if (e.t === 'c') { e.hp -= s.big ? 3 : 2; e.flash = 0.1; if (e.hp <= 0) capoDown(e, s.o); return; }
  if (e.t === 'a' && e.st === 'walk' && s.vx * e.dir < 0) { pop(s.x, s.y, '#9cf'); beep(900, 0.05, 'square', 0.03); return; }
  if (e.st !== 'walk') return; e.ch++; e.chT = 3; e.flash = 0.12; beep(500 + e.ch * 120, 0.08, 'triangle', 0.05);
  if (s.o.oneT > 0 || e.ch >= (e.t === 't' ? 4 : 3) - (s.o.sbT > 0 ? 1 : 0)) { e.st = 'ball'; e.ballT = 7; e.vx = 0; e.owner = s.o; }
}
const MK = ['capo', 'm2', 'm3', 'm4', 'm5'], BK = ['bfw', 'bfg', 'bpa', 'bsx'];
function bossKey(e) { const z = zoneOf(lvl); if (z < 4) return BK[z]; const r = e.hp / e.maxHp; return r > 0.66 ? 'ai1' : r > 0.33 ? 'ai2' : 'ai3'; }
function bossTh(e) { return [104, 112, 108, 102, 112][zoneOf(lvl)]; }
function capoDown(e, o) { e.dead = true; enemies.forEach((x) => { if (x !== e && !x.dead) { x.dead = true; burst(x.x + 12, x.y + 14, 30); } }); fx.push({ k: 'spr', key: MK[zoneOf(lvl)], f: 7, x: e.x + e.w / 2, y: e.y + e.h, th: 72, vx: 0, vy: 0, rot: 0, vr: 0, face: false, life: 2.5, still: true, }); o.score += 2000; burst(e.x + 20, e.y + 30, 90); for (let i = 0; i < 5; i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ffd23a'); items.push({ t: 'life', x: e.x + 12, y: e.y + 20, w: 18, h: 18, vx: 0, vy: -250, life: 12 }); beep(100, 0.6, 'sawtooth', 0.07); }
function bossDown(e, o) { e.dead = true; fx.push({ k: 'spr', key: bossKey(e), f: 3, x: e.x + e.w / 2, y: e.y + e.h, th: bossTh(e), vx: 0, vy: 0, rot: 0, vr: 0, face: e.dir < 0, life: 99, still: true }); o.score += 5000; for (let i = 0; i < 6; i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ff9a3a'); beep(80, 0.8, 'sawtooth', 0.08); enemies.forEach((x) => { if (x !== e) x.dead = true; }); if (LV[lvl].final) { state = 'win'; timer = 0; } else { state = 'frag'; timer = 4.5; } }
// Fulmine: distrugge tutti i nemici sullo schermo (mini-boss e boss esclusi) e i loro colpi.
function zap(p) {
  shake = 0.5; beep(90, 0.6, 'sawtooth', 0.09); bolts = []; players.forEach((q) => { q.hold = null; });
  enemies.forEach((e) => { if (e.dead || e.t === 'boss' || e.t === 'c') return; burst(e.x + e.w / 2, e.y + e.h / 2, 60); killBot(e, { owner: p, chain: 0, vx: 0 }); });
}
function updPlayer(p, dt) {
  if (p.out) return; const I = input(p), sp = 165;
  p.inv = Math.max(0, p.inv - dt); p.sa -= dt; p.hc -= dt; p.shotCd -= dt; p.sjT -= dt; p.sbT -= dt; p.oneT -= dt; p.imT -= dt;
  p.vx = (I.r ? sp : 0) - (I.l ? sp : 0); if (I.r && !I.l) p.face = 1; if (I.l && !I.r) p.face = -1; if (p.vx) p.anim += dt * 12;
  if (I.j && p.ground) { p.vy = p.sjT > 0 ? -745 : -610; beep(330, 0.1, 'triangle', 0.03); }
  p.vy = Math.min(p.vy + G * dt, 720); moveBody(p, dt);
  if (p.hold) { if (I.t && p.hc <= 0) throwBall(p); } else if (I.s && p.shotCd <= 0) { p.shotCd = 0.26; p.sa = 0.22; shots.push({ x: p.x + 11 + p.face * 12, y: p.y + 13, vx: p.face * 470, life: p.sbT > 0 ? 0.65 : 0.3, big: p.sbT > 0, o: p }); beep(700, 0.07, 'square', 0.03); }
  if (I.b) { if (p.bomb) detonate(p.bomb, p); else if (p.bombs > 0) { p.bombs--; p.bomb = { x: p.x + 2, y: p.y + 14, w: 16, h: 16, vx: 0, vy: 0, t: 0, o: p }; bombsL.push(p.bomb); beep(300, 0.1, 'triangle', 0.05); } }
  enemies.forEach((e) => {
    if (e.dead || !ov(p, e)) return;
    if (e.st === 'ball') { if (!p.hold) { e.st = 'held'; e.owner = p; p.hold = e; p.hc = 0.25; beep(520, 0.1, 'triangle', 0.05); } }
    else if (e.st === 'walk' && e.act !== 'stun' && !e.ch && ov(p, e, 4)) hurt(p);
  });
  if (door && I.u && state === 'play' && ov(p, door)) { state = 'clear'; timer = 2.2; players.forEach((q) => { q.score += 1000; }); beep(660, 0.4, 'triangle', 0.06); }
  items.forEach((it) => { if (it.dead || !ov(p, it)) return; it.dead = true; if (it.t === 'sj') p.sjT = 15; if (it.t === 'sb') p.sbT = 15; if (it.t === 'bm') p.bombs = Math.min(3, p.bombs + 2); if (it.t === 'im') p.imT = 20; if (it.t === 'mr') p.oneT = 12; if (it.t === 'zp') zap(p); if (it.t === 'pg') wantBonus = p; if (it.t === 'life') p.lives = Math.min(5, p.lives + 1); p.score += 50; beep(880, 0.15, 'triangle', 0.05); text(p.x - 20, p.y - 10, { sj: 'SUPER SALTO', sb: 'SUPER PALLA', bm: 'BOMBE', im: 'IMMORTALE 20s', life: '+1 VITA', mr: 'UN SOLO COLPO', zp: 'FULMINE!', pg: 'BONUS STAGE!' }[it.t], '#7cf'); });
}
function wake(e) { e.st = 'walk'; e.ch = 0; e.bx = 0; e.dv = 0; e.ret = false; if (e.t === 'p') e.hang = false; }
// Drone: spola tra A (dove si trova) e B; arrivato a un capo si ferma, spara un colpo e torna indietro.
function updDrone(e, dt, near) {
  e.vy = 0;
  if (!e.bx) { const d = e.x + e.w / 2 < W / 2 ? 1 : -1; e.bx = e.x; e.by = e.y; e.ax = e.x; e.tx = Math.max(T, Math.min(W - T - e.w, e.x + d * 260)); e.wait = 0; }
  if (e.wait > 0) {
    e.wait -= dt; if (near) e.dir = near.x > e.x ? 1 : -1;
    if (!e.shot && e.wait <= 0.4 && near) { e.shot = true; const dx = near.x - e.x, dy = near.y - e.y, d = Math.hypot(dx, dy) || 1; e.sf = 0.4; bolts.push({ x: e.x + 15, y: e.y + 14, vx: dx / d * 250, vy: dy / d * 250, life: 3 }); beep(350, 0.12, 'sawtooth', 0.03); }
    return;
  }
  const dir = e.tx > e.x ? 1 : -1, nx = e.x + dir * Math.min(110 * dt, Math.abs(e.tx - e.x)); e.dir = dir;
  const wall = tile(Math.floor((nx + (dir > 0 ? e.w : 0)) / T), Math.floor((e.y + e.h / 2) / T)) === '#';
  if (!wall) e.x = nx;
  if (wall || e.x === e.tx) { const from = e.ax; e.ax = e.x; e.tx = from; e.wait = 0.9; e.shot = false; }
}
function updHang(e, dt, near) {
  e.vy = 0; e.vx = e.dir * 70; e.x += e.vx * dt;
  const hx = Math.floor((e.x + (e.dir > 0 ? e.w : 0)) / T), hy = Math.floor((e.y + e.h / 2) / T), above = tile(Math.floor((e.x + e.w / 2 + e.dir * 10) / T), Math.floor((e.y - 3) / T));
  if (tile(hx, hy) === '#' || (above !== '=' && above !== '#')) { e.x -= e.vx * dt; e.dir = -e.dir; }
  if (near && e.cd <= 0 && near.y > e.y && Math.abs(near.x + 10 - (e.x + e.w / 2)) < 40) { e.hang = false; e.sf = 0.5; e.vy = 120; e.cd = 2; }
}
// Onde d'urto rasoterra nelle due direzioni.
function waves(e, sp) { shake = 0.3; beep(70, 0.3, 'sawtooth', 0.08); for (const d of [-1, 1]) bolts.push({ x: e.x + e.w / 2 + d * 20, y: e.y + e.h - 8, vx: d * sp, vy: 0, life: 2.4 }); }
const toward = (e, near) => { if (near) e.dir = near.x + 10 > e.x + e.w / 2 ? 1 : -1; };
function walk(e, dt, near, sp) { toward(e, near); e.vx = e.dir * sp; moveBody(e, dt); }
const MINI_AI = [
  // 1 Capo Bot: avanza e batte il pavimento.
  (e, dt, near) => {
    if (e.act === 'slam') { e.actT -= dt; e.vx = 0; moveBody(e, dt); if (e.actT < 0.3 && !e.did) { e.did = true; waves(e, 230); } if (e.actT <= 0) { e.act = null; e.cd = rnd(1.8, 2.8); } return; }
    walk(e, dt, near, 62); if (e.cd <= 0) { e.act = 'slam'; e.actT = 0.7; e.did = false; }
  },
  // 2 Caposquadra: prende la mira, carica e sbattendo al muro resta stordito.
  (e, dt, near) => {
    if (e.act === 'wind') { e.actT -= dt; e.vx = 0; moveBody(e, dt); e.flash = Math.floor(e.actT * 12) % 2 ? 0.05 : 0; if (e.actT <= 0) e.act = 'charge'; return; }
    if (e.act === 'charge') { e.vx = e.dir * 330; moveBody(e, dt); if (e.hitX) { e.act = 'stun'; e.actT = 1.6; shake = 0.4; beep(60, 0.4, 'sawtooth', 0.08); e.dir = -e.dir; } return; }
    walk(e, dt, near, 30); if (e.cd <= 0) { e.act = 'wind'; e.actT = 0.8; }
  },
  // 3 Vigile Capo: fermo, si teletrasporta e spara un colpo dritto.
  (e, dt, near) => {
    e.vx = 0; moveBody(e, dt);
    if (e.act === 'laser') { e.actT -= dt; if (e.actT < 0.45 && !e.did) { e.did = true; bolts.push({ x: e.x + e.w / 2 + e.dir * 24, y: e.y + 26, vx: e.dir * 420, vy: 0, life: 2.5 }); beep(500, 0.2, 'sawtooth', 0.05); } if (e.actT <= 0) { e.act = null; e.cd = 1.4; } return; }
    toward(e, near);
    if (e.cd <= 0) {
      const spots = [[17, 3], [17, 20], [14, 12], [11, 6], [11, 17]].filter(([r, c]) => !near || Math.abs(c * T - near.x) > 140 || Math.abs(r * T - near.y) > 100), [r, c] = spots[Math.floor(Math.random() * spots.length)];
      burst(e.x + 20, e.y + 30, 40); e.x = c * T - e.w / 2; e.y = (r + 1) * T - e.h; e.vy = 0; burst(e.x + 20, e.y + 30, 40); toward(e, near); e.act = 'laser'; e.actT = 1.1; e.did = false;
    }
  },
  // 4 Comandante: grandi balzi verso di te, con onda d'urto all'atterraggio.
  (e, dt, near) => {
    if (e.act === 'jump') { moveBody(e, dt); if (e.ground) { e.act = null; e.cd = rnd(1.2, 1.8); waves(e, 200); } return; }
    e.vx = 0; moveBody(e, dt); toward(e, near);
    if (e.cd <= 0 && e.ground && near) { e.act = 'jump'; e.vy = -760; e.vx = Math.max(-260, Math.min(260, (near.x - e.x) * 1.1)); e.ground = false; beep(200, 0.2, 'square', 0.05); }
  },
  // 5 Cavaliere Corrotto: si tiene a distanza e lancia tre bombe a parabola.
  (e, dt, near) => {
    if (e.act === 'laser') { e.actT -= dt; e.vx = 0; moveBody(e, dt); if (e.actT < 0.45 && !e.did) { e.did = true; for (const v of [110, 200, 290]) bolts.push({ x: e.x + e.w / 2, y: e.y + 10, vx: e.dir * v, vy: -420, g: 650, life: 3.5 }); beep(160, 0.3, 'square', 0.05); } if (e.actT <= 0) { e.act = null; e.cd = rnd(2, 2.6); } return; }
    toward(e, near); const d = near ? Math.abs(near.x - e.x) : 250; e.vx = d < 200 ? -e.dir * 75 : d > 320 ? e.dir * 75 : 0; moveBody(e, dt);
    if (e.cd <= 0) { e.act = 'laser'; e.actT = 0.9; e.did = false; }
  },
];
function updCapo(e, dt, near) {
  const sm = enemies.filter((o) => o !== e && !o.dead && o.t !== 'c' && o.t !== 'boss');   // i "piccoli": munizioni per le sfere, tornano ogni 10 s
  if (sm.length >= 2) e.rsT = 10; else { e.rsT = (e.rsT == null ? 10 : e.rsT) - dt; if (e.rsT <= 0) { e.rsT = 10; const left = sm.some((o) => o.x < W / 2), b = mkEnemy(ZT[zoneOf(lvl)].W[0], 14, left ? 21 : 3); enemies.push(b); burst(b.x + 12, b.y + 14, 30); } }
  if (e.act === 'stun') { e.actT -= dt; e.vx = 0; moveBody(e, dt); if (e.actT <= 0) { e.act = null; e.cd = 1; } return; }
  MINI_AI[zoneOf(lvl)](e, dt, near);
}
const pace = (e, dt, sp) => { e.vx = e.dir * sp; moveBody(e, dt); if (e.hitX) e.dir = -e.dir; };
const BOSS_MOVE = [
  (e, dt) => pace(e, dt, 55),   // Firewall: ronda a terra
  // Forgia-9: salta verso di te e all'atterraggio scatena le onde.
  (e, dt, near) => {
    if (e.hop) { moveBody(e, dt); if (e.hitX) e.vx = 0; if (e.ground) { e.hop = false; e.cd = 1.5; waves(e, 190); waves(e, 290); e.sf = 0.5; } return; }
    e.vx = 0; moveBody(e, dt); if (e.cd <= 0 && e.ground && near) { e.hop = true; e.dir = near.x > e.x ? 1 : -1; e.vy = -620; e.vx = Math.max(-220, Math.min(220, near.x - e.x)); e.ground = false; }
  },
  // Panopticon: fluttua su e giù da un muro all'altro.
  (e, dt) => {
    e.vy = 0; e.fl = (e.fl || 0) + dt; e.x += e.dir * 80 * dt; if (e.x < T || e.x + e.w > W - T) { e.dir = -e.dir; e.x = Math.max(T, Math.min(W - T - e.w, e.x)); }
    e.y = (nr - 1) * T - e.h - 70 * (1 - Math.cos(e.fl * 1.3));
  },
  // Satellite-X: sparisce, riappare altrove e fa piovere laser.
  (e, dt, near) => {
    e.vx = 0; moveBody(e, dt);
    if (e.cd <= 0 && near) {
      const xs = [3, 12, 21].map((c) => c * T - e.w / 2 + 16).filter((x) => Math.abs(x - near.x) > 170);
      burst(e.x + 50, e.y + 50, 60); e.x = Math.max(T, Math.min(W - T - e.w, xs[Math.floor(Math.random() * xs.length)])); e.y = (nr - 1) * T - e.h; e.vy = 0; burst(e.x + 50, e.y + 50, 60);
      e.cd = 2.8; e.sf = 0.5; beep(260, 0.25, 'sawtooth', 0.05); for (let k = -2; k <= 2; k++) bolts.push({ x: near.x + 10 + k * 56, y: camY + T + 6, vx: 0, vy: 220, life: 3.2 });
    }
  },
  (e, dt) => pace(e, dt, 55),   // A.I.D.A.: ronda, con le sue tre forme
];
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
  if (e.ch > 0 && e.t !== 'boss' && e.t !== 'c') {  // colpito: resta bloccato finche' la carica non svanisce
    e.act = null; e.vx = 0; const kk = KERN[e.t] || e.t; if (kk === 'd' || (kk === 'p' && e.hang)) { e.vy = 0; e.dv = 0; } else moveBody(e, dt); return;
  }
  const pl = players.filter((p) => !p.out), near = pl.sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0], kn = KERN[e.t] || e.t;
  e.cd -= dt;
  if (kn === 'd') { updDrone(e, dt, near); return; }
  if (kn === 'p' && e.hang) { updHang(e, dt, near); return; }
  if (kn === 'c') { updCapo(e, dt, near); return; }
  if (kn === 'boss') {
    BOSS_MOVE[zoneOf(lvl)](e, dt, near);
    e.spawnCd -= dt; if (e.spawnCd <= 0 && enemies.length < 5) { e.spawnCd = 7; const z = zoneOf(lvl), b = mkEnemy(ZT[z].W[ZT[z].W.length - 1], nr - 2, e.dir > 0 ? 1 : 23); enemies.push(b); }
    if (e.form == null) e.form = 0; const fm = e.hp / e.maxHp > 0.66 ? 0 : e.hp / e.maxHp > 0.33 ? 1 : 2; if (zoneOf(lvl) === 4 && fm > e.form) { e.form = fm; e.flash = 0.6; e.cd = 1.5; shake = 0.5; text(e.x - 10, e.y - 10, 'FORMA ' + (fm + 1), '#f6f'); enemies.forEach((o) => { if (o !== e && !o.dead) { o.dead = true; burst(o.x + 12, o.y + 12, 30); } }); }
    if (zoneOf(lvl) !== 1 && zoneOf(lvl) !== 3 && e.cd <= 0 && near) {
      const z = zoneOf(lvl), cx = e.x + e.w / 2, dr = near.x > e.x ? 1 : -1, ax = near.x - e.x, ay = near.y - e.y, d = Math.hypot(ax, ay) || 1, aim = (a, sp) => { const c = Math.cos(a), sn = Math.sin(a), vx = ax / d * sp, vy = ay / d * sp; bolts.push({ x: cx, y: e.y + 30, vx: vx * c - vy * sn, vy: vx * sn + vy * c, life: 4 }); };
      e.dir = dr; e.sf = 0.5; beep(260, 0.25, 'sawtooth', 0.05);
      if (z === 0) { e.cd = 1.9; for (const a of [-0.3, 0, 0.3]) aim(a, 260); }   // Firewall: tre fiammate
      else if (z === 2) { e.cd = 2.6; for (let k = 0; k < 7; k++) bolts.push({ x: cx + dr * (20 + k * 24), y: e.y + 34, vx: dr * 340, vy: 0, life: 2.2 }); }   // Panopticon: raggio dell'occhio
      else if (e.form === 0) { e.cd = 1.8; aim(-0.12, 280); aim(0.12, 280); }   // A.I.D.A. forma 1: doppio raggio
      else if (e.form === 1) { e.cd = 2.1; for (let k = 0; k < 4; k++) bolts.push({ x: cx + dr * 30, y: e.y + 30, vx: dr * (150 + k * 55), vy: -380, g: 650, life: 3.5 }); aim(0, 270); }   // forma 2: razzi
      else { e.cd = 1.9; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; bolts.push({ x: cx, y: e.y + 40, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: 3 }); } if (Math.random() < 0.6) { e.x = Math.max(40, Math.min(W - 40 - e.w, near.x + rnd(-200, 200))); burst(e.x + 40, e.y + 40, 50); } }   // forma 3: anello glitch + teletrasporto
    }
    return;
  }
  const zb = !!LV[lvl].zombie;
  if (kn === 'w') {
    e.vx = e.dir * 62; if (e.ground && near && near.y + 28 < e.y - 10 && Math.abs(near.x - e.x) < 40 && Math.random() < 0.02) e.vy = -610;
  } else if (kn === 'j') {
    e.vx = e.ground ? 0 : e.dir * 95; if (e.ground && e.cd <= 0) { e.cd = rnd(0.8, 1.6); e.vy = -(near && near.y < e.y - 40 ? 610 : 420); if (near) e.dir = near.x > e.x ? 1 : -1; }
  } else if (kn === 's') {
    e.vx = e.cd < 0.5 ? 0 : e.dir * 42;
    if (e.cd <= 0 && near) {
      e.cd = rnd(2, 3); e.sf = 0.3; const d = near.x > e.x ? 1 : -1; e.dir = d; const mk = (vy) => bolts.push({ x: e.x + 12, y: e.y + 12, vx: d * 240, vy, life: 3, slime: zb });
      if (e.t === 'q') { mk(-45); mk(45); } else mk(0); beep(300, 0.1, 'sawtooth', 0.03);
    }
  } else if (kn === 'p') { e.vx = e.dir * 95; }
  else if (kn === 'a') { e.vx = e.dir * 45; e.turnT = (e.turnT || rnd(2, 4)) - dt; if (e.turnT <= 0) { e.dir = -e.dir; e.turnT = rnd(2.5, 4.5); } }
  else if (kn === 'f') {  // saldatore: si ferma e sputa fiamme corte
    if (e.act === 'wind') { e.vx = 0; e.actT -= dt; if (e.actT <= 0) { e.act = 'flame'; e.actT = 0.6; e.did = false; } }
    else if (e.act === 'flame') { e.vx = 0; e.actT -= dt; if (!e.did) { e.did = true; for (const k of [1, 2, 3]) bolts.push({ x: e.x + e.w / 2 + e.dir * (14 + k * 20), y: e.y + e.h - 12, vx: e.dir * 20, vy: 0, life: 0.55 }); beep(180, 0.4, 'sawtooth', 0.05); } if (e.actT <= 0) { e.act = null; e.cd = rnd(2.5, 3.5); } }
    else { e.vx = e.dir * 55; if (e.cd <= 0 && near && Math.abs(near.y - e.y) < 50 && Math.abs(near.x - e.x) < 170) { e.act = 'wind'; e.actT = 0.45; e.dir = near.x > e.x ? 1 : -1; } }
  } else if (kn === 'm') {  // pressa: salta e all'atterraggio crea onde d'urto
    if (e.ground && e.air) { e.air = false; e.sf = 0.4; shake = 0.2; beep(80, 0.3, 'sawtooth', 0.07); for (const d of [-1, 1]) bolts.push({ x: e.x + e.w / 2 + d * 18, y: e.y + e.h - 8, vx: d * 220, vy: 0, life: 2 }); }
    e.vx = e.ground ? 0 : e.dir * 80; if (e.ground && e.cd <= 0) { e.cd = rnd(1.8, 2.8); e.vy = -(near && near.y < e.y - 40 ? 610 : 480); e.air = true; if (near) e.dir = near.x > e.x ? 1 : -1; }
  } else if (kn === 'n') {  // carro-nastro: lancia ingranaggi ad arco
    e.vx = e.cd < 0.6 ? 0 : e.dir * 35;
    if (e.cd <= 0 && near) { e.cd = rnd(2.8, 3.8); e.sf = 0.35; const d = near.x > e.x ? 1 : -1; e.dir = d; bolts.push({ x: e.x + e.w / 2 + d * 14, y: e.y + 4, vx: d * Math.min(250, Math.abs(near.x - e.x) * 1.2 + 60), vy: -300, g: 900, life: 3 }); beep(240, 0.12, 'square', 0.04); }
  } else if (kn === 'k') {  // telecamera: se ti vede chiama un rinforzo
    e.vx = e.act === 'alarm' ? 0 : e.dir * 40;
    if (e.act === 'alarm') { e.actT -= dt; if (e.actT <= 0) { e.act = null; e.cd = 4; } }
    else if (near && e.cd <= 0 && (e.nSp || 0) < 2 && Math.abs(near.y - e.y) < 60 && Math.abs(near.x - e.x) < 230 && (near.x > e.x ? 1 : -1) === e.dir) {
      e.act = 'alarm'; e.actT = 0.9; e.nSp = (e.nSp || 0) + 1; const b = mkEnemy('w', 1, 1); b.x = e.x; b.y = e.y + e.h - b.h; enemies.push(b); text(e.x - 10, e.y - 8, 'ALLARME!', '#f66'); beep(700, 0.3, 'square', 0.05);
    }
  } else if (kn === 'r') {  // auto-bot: scatta quando ti vede
    if (e.act === 'dash') { e.actT -= dt; e.vx = e.dir * 235; if (e.actT <= 0) { e.act = null; e.cd = rnd(2, 3); } }
    else { e.vx = e.dir * 85; if (e.cd <= 0 && near && Math.abs(near.y - e.y) < 50 && Math.abs(near.x - e.x) < 260) { e.act = 'dash'; e.actT = 0.9; e.dir = near.x > e.x ? 1 : -1; beep(150, 0.4, 'sawtooth', 0.05); } }
  } else if (kn === 'g') {  // magnete: ti attira
    e.vx = e.dir * 35; e.pull = false;
    players.forEach((q) => { if (q.out || Math.abs(q.y - e.y) > 70 || Math.abs(q.x - e.x) > 190) return; e.pull = true; e.sf = 0.1; const dx = (e.x > q.x ? 1 : -1) * 55 * dt; if (tile(Math.floor((q.x + dx + (dx > 0 ? q.w : 0)) / T), Math.floor((q.y + q.h / 2) / T)) !== '#') q.x += dx; });
  } else if (kn === 'x') {  // glitch: si teletrasporta
    if (e.act === 'blink') { e.actT -= dt; e.vx = 0; if (e.actT <= 0) { const nx = e.x + (near ? Math.sign(near.x - e.x) : 1) * rnd(80, 140); if (tile(Math.floor((nx + e.w / 2) / T), Math.floor((e.y + e.h + 4) / T)) !== '.' && tile(Math.floor((nx + e.w / 2) / T), Math.floor((e.y + e.h / 2) / T)) !== '#') { e.x = nx; burst(e.x + 12, e.y + 16, 40); } e.act = null; e.sf = 0.3; e.cd = rnd(2.5, 3.5); } }
    else { e.vx = e.dir * 60; if (e.cd <= 0) { e.act = 'blink'; e.actT = 0.5; } }
  }
  const wasG = e.ground; moveBody(e, dt); if (e.hitX) e.dir = -e.dir;
  if (e.ground && wasG && kn !== 'j' && kn !== 'm') { const ahead = tile(Math.floor((e.x + e.w / 2 + e.dir * 18) / T), Math.floor((e.y + e.h + 4) / T)); if (ahead === '.' && Math.random() < 0.5) e.dir = -e.dir; }
}
// Continua da sala giochi: chi ha finito le vite ha 10 secondi per premere il proprio numero (1 o 2).
function contStep(dt) {
  players.forEach((p) => {
    if (!p.out || !(p.cont > 0)) return;
    p.cont -= dt;
    if (hit['Digit' + (p.idx + 1)] || hit['Numpad' + (p.idx + 1)]) { p.out = false; p.cont = 0; p.lives = 3; p.sjT = p.sbT = p.oneT = 0; spawn(p); beep(660, 0.3, 'triangle', 0.06); }
  });
}
// ---------- bonus stage ----------
let bonus = null, wantBonus = null;
const GADGET = ['g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9'];
const BONUS_L = { name: 'BONUS STAGE', bonus: true, plat: [[15, 2, 7], [15, 17, 22], [12, 8, 16], [9, 2, 8], [9, 16, 22], [6, 8, 16]], en: [] };
const BONUS_POS = [[14, 4], [14, 20], [11, 10], [11, 14], [8, 5], [8, 19], [5, 10], [5, 14], [17, 9], [17, 15]];
const KEEP = ['x', 'y', 'vx', 'vy', 'face', 'ground', 'hold', 'bomb', 'sjT', 'sbT', 'oneT', 'imT', 'inv'];
// Mette da parte il quadro in corso e apre la stanza bonus; all'uscita tutto torna com'era.
function enterBonus() {
  const who = wantBonus; wantBonus = null;
  const snap = { L: LV[lvl], grid, nr, camY, enemies, shots, bolts, items, fx, door, rainN, rainT, cp, bombsL, introT, pl: players.map((p) => { const o = {}; KEEP.forEach((k) => { o[k] = p[k]; }); return o; }) };
  bonus = { snap, t: 30, intro: 1.4, px: who.x + who.w / 2, py: who.y + who.h / 2, end: null, score: players.reduce((a, p) => a + p.score, 0), who };
  beep(520, 0.5, 'triangle', 0.07);
}
function openRoom() {
  LV[lvl] = BONUS_L; build(BONUS_L); enemies = BONUS_POS.map(([r, c], i) => mkEnemy(GADGET[i], r, c));
  shots = []; bolts = []; items = []; fx = []; bombsL = []; door = null; cp = 0; introT = 0; camY = Math.max(0, nr * T - H);
  players.forEach((p) => { p.hold = null; p.bomb = null; if (!p.out) spawn(p); });
}
function exitBonus() {
  const b = bonus, s = b.snap, clear = !enemies.length;
  if (clear) b.who.score += 5000;
  const won = players.reduce((a, p) => a + p.score, 0) - b.score;
  LV[lvl] = s.L; ({ grid, nr, camY, enemies, shots, bolts, items, fx, door, rainN, rainT, cp, bombsL, introT } = s);
  players.forEach((p, i) => { Object.assign(p, s.pl[i]); if (!p.out) p.inv = 2; });
  bonus = null;
  text(W / 2 - 110, camY + 150, (clear ? 'TUTTI ELIMINATI!' : b.end || 'TEMPO!') + '  +' + won, '#ffd23a'); beep(660, 0.4, 'triangle', 0.06);
}
function update(dt) {
  if (hit.KeyM) muted = !muted;
  if (hit.KeyP && (state === 'play' || state === 'clear')) paused = !paused;
  if (paused) return;
  if (state === 'title') { if (hit.Digit1 || hit.Enter) newGame(1, 0); if (hit.Digit2) newGame(2, 0); if (savedBest() > 0) { if (hit.KeyC) newGame(1, savedBest()); if (hit.KeyV) newGame(2, savedBest()); } return; }
  if (state === 'over' || state === 'win') { timer += dt; if (timer > 1 && hit.Enter) state = 'title'; return; }
  if (state === 'clear' || state === 'frag') { timer -= dt; if (timer <= 0) startLevel(lvl + 1); fxStep(dt); updCam(dt); return; }
  if (bonus && bonus.intro > 0) { bonus.intro -= dt; if (bonus.intro <= 0) openRoom(); return; }
  if (bonus) { bonus.t -= dt; if (bonus.end || bonus.t <= 0 || !enemies.length) { exitBonus(); return; } } else contStep(dt);
  // Tutti a terra: il gioco si ferma finché qualcuno continua o il conto arriva a zero.
  if (players.every((p) => p.out)) { if (!players.some((p) => p.cont > 0)) { state = 'over'; timer = 0; } return; }
  introT -= dt; shake = Math.max(0, shake - dt);
  players.forEach((p) => updPlayer(p, dt)); enemies.forEach((e) => { if (!e.dead) updEnemy(e, dt); }); if (LV[lvl].rain) rainStep(dt); updCam(dt);
  bombsL.forEach((b) => { b.vy = Math.min(b.vy + G * dt, 700); moveBody(b, dt); b.t += dt; if (b.t > 8) detonate(b, b.o); }); bombsL = bombsL.filter((b) => !b.dead);
  shots.forEach((s) => { s.x += s.vx * dt; s.life -= dt; if (tile(Math.floor(s.x / T), Math.floor(s.y / T)) === '#') s.life = 0; enemies.forEach((e) => { if (!e.dead && s.life > 0 && ov({ x: s.x - (s.big ? 11 : 6), y: s.y - (s.big ? 11 : 6), w: s.big ? 22 : 12, h: s.big ? 22 : 12 }, e)) { shotHit(e, s); s.life = 0; } }); });
  bolts.forEach((b) => { if (b.g) b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (tile(Math.floor(b.x / T), Math.floor(b.y / T)) === '#') b.life = 0; shots.forEach((s) => { const r = s.big ? 23 : 18; if (b.life > 0 && s.life > 0 && Math.abs(s.x - b.x) < r && Math.abs(s.y - b.y) < r) { s.life = b.life = 0; pop(b.x, b.y, '#9cf'); beep(900, 0.05, 'square', 0.03); } }); players.forEach((p) => { if (!p.out && b.life > 0 && ov({ x: b.x - 5, y: b.y - 5, w: 10, h: 10 }, p)) { b.life = 0; hurt(p); } }); });
  items.forEach((it) => { it.life -= dt; it.vy = Math.min(it.vy + G * dt, 500); it.vx = 0; moveBody(it, dt); if (it.life <= 0) it.dead = true; });
  shots = shots.filter((s) => s.life > 0); bolts = bolts.filter((b) => b.life > 0); items = items.filter((i) => !i.dead); enemies = enemies.filter((e) => !e.dead); fxStep(dt);
  if (players.every((p) => p.out)) return;
  if (bonus) return;
  if (wantBonus) { enterBonus(); return; }
  if (state === 'play' && !LV[lvl].boss && !LV[lvl].door && enemies.length === 0 && items.length === 0) { state = 'clear'; timer = 2.2; players.forEach((p) => { p.score += 500; }); beep(660, 0.4, 'triangle', 0.06); }
}
function rainStep(dt) {
  const R = LV[lvl].rain;
  if (cp < CPS.length && players.some((p) => !p.out && p.ground && p.y + p.h <= CPS[cp] * T + 1)) { cp++; rainT = 1; text(W / 2 - 60, camY + 100, 'CHECKPOINT!', '#7cf'); beep(880, 0.25, 'triangle', 0.06); }
  rainT -= dt; if (rainT > 0 || rainN >= Math.min(R.total, (cp + 1) * R.wave)) return;
  for (let i = 0; i < R.wave; i++) { const pool = Object.values(ZT[zoneOf(lvl)]).flat(), t = pool[Math.floor(Math.random() * pool.length)], row = Math.max(1, Math.floor(camY / T)), e = mkEnemy(t, row, 2 + Math.floor(Math.random() * 21)); enemies.push(e); rainN++; }
  text(W / 2 - 60, camY + 70, 'ONDATA ' + rainN / R.wave + '/' + R.total / R.wave + '!', '#ff8a5a'); beep(200, 0.3, 'sawtooth', 0.05);
}
function updCam(dt) { const al = players.filter((p) => !p.out); if (!al.length) return; const my = al.reduce((a, p) => a + p.y, 0) / al.length, tgt = Math.max(0, Math.min(nr * T - H, my - H * 0.55)); camY += (tgt - camY) * Math.min(1, dt * 5); }
function fxStep(dt) { fx.forEach((f) => { f.life -= dt; if (f.still) return; f.x += (f.vx || 0) * dt; f.y += f.vy * dt; if (f.k === 'p' || f.k === 'spr') f.vy += (f.k === 'p' ? 700 : 900) * dt; if (f.k === 'spr') f.rot += f.vr * dt; }); fx = fx.filter((f) => f.life > 0); }

// ---------- disegno (provvisorio) ----------
const rain = Array.from({ length: 36 }, (_, i) => ({ x: i * 22 + 6, y: Math.random() * H, s: rnd(20, 60), t: Array.from({ length: 22 }, () => (Math.random() < 0.5 ? '0' : '1')).join('\n') }));
function drawBG(tm) {
  if (state !== 'title' && LV[lvl].bonus && BONUS_BG.complete && BONUS_BG.naturalWidth) { const k = H / BONUS_BG.naturalHeight, w = BONUS_BG.naturalWidth * k; ctx.drawImage(BONUS_BG, (W - w) / 2, 0, w, H); ctx.fillStyle = 'rgba(4,8,22,.3)'; ctx.fillRect(0, 0, W, H); return; }
  const z = state === 'title' ? 0 : zoneOf(lvl), im = BG[z];
  if (im.complete && im.naturalWidth) { const k = H / im.naturalHeight, w = im.naturalWidth * k; ctx.drawImage(im, (W - w) / 2, 0, w, H); ctx.fillStyle = 'rgba(4,8,22,' + [0.40, 0.36, 0.40, 0.52, 0.38][z] + ')'; ctx.fillRect(0, 0, W, H); }
  else { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07122a'); g.addColorStop(1, '#0b0820'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
}
function drawPlat(x, y, w, z) {
  const im = IMG['pl' + (z + 1)], m = SP['pl' + (z + 1)]; if (!im.complete || !im.naturalWidth) { ctx.fillStyle = '#5fe0ff'; ctx.fillRect(x, y, w, 6); return; }
  const k = 0.62, dh = Math.round(m.th * k), cap = Math.round(m.tw * 0.14), cd = Math.round(cap * k);
  ctx.drawImage(im, 0, 0, cap, m.th, x - 4, y - 3, cd, dh); ctx.drawImage(im, m.tw - cap, 0, cap, m.th, x + w - cd + 4, y - 3, cd, dh); ctx.drawImage(im, cap, 0, m.tw - 2 * cap, m.th, x - 4 + cd, y - 3, w + 8 - 2 * cd, dh);
}
function drawTiles() {
  const z = zoneOf(lvl), blk = IMG['blk' + (z + 1)];
  for (let r = Math.max(0, Math.floor(camY / T) - 1); r < Math.min(nr, Math.floor((camY + H) / T) + 2); r++) {
    for (let c = 0; c < COLS; c++) if (grid[r][c] === '#') { if (blk.complete && blk.naturalWidth) ctx.drawImage(blk, c * T - 1, r * T - 1, T + 2, T + 2); else { ctx.fillStyle = '#26335c'; ctx.fillRect(c * T, r * T, T, T); } }
    let c = 0; while (c < COLS) { if (grid[r][c] !== '=') { c++; continue; } let c2 = c; while (c2 + 1 < COLS && grid[r][c2 + 1] === '=') c2++; drawPlat(c * T, r * T, (c2 - c + 1) * T, z); c = c2 + 1; }
  }
  if (LV[lvl].rain) CPS.forEach((row, i) => { const [, a, b] = cpPlat(i), x = (a + b + 1) / 2 * T, y = row * T; ctx.fillStyle = '#cde'; ctx.fillRect(x - 1, y - 30, 2, 30); ctx.fillStyle = i < cp ? '#3ccf7a' : '#ff8a5a'; ctx.beginPath(); ctx.moveTo(x + 1, y - 30); ctx.lineTo(x + 19, y - 24); ctx.lineTo(x + 1, y - 18); ctx.fill(); });
  if (door) { const g = ctx.createLinearGradient(0, door.y, 0, door.y + door.h); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#ff9a3a'); ctx.shadowColor = '#ffcc55'; ctx.shadowBlur = 16; ctx.fillStyle = '#2a2140'; ctx.fillRect(door.x - 3, door.y - 3, door.w + 6, door.h + 3); ctx.fillStyle = g; ctx.fillRect(door.x + 2, door.y + 2, door.w - 4, door.h - 2); ctx.shadowBlur = 0; ctx.fillStyle = '#2a2140'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText('↑', door.x + door.w / 2, door.y + 24); ctx.textAlign = 'left'; }
}
function drawPlayer(p, tm) {
  if (p.out) return; if (p.inv > 0 && Math.floor(tm * 14) % 2) return; const key = p.idx ? 'salomon' : 'adam', cx = p.x + p.w / 2, fy = p.y + p.h, f = p.face < 0;
  let fr = 0, run = false; if (state === 'clear' || state === 'win') fr = 11; else if (p.sa > 0) fr = 9; else if (!p.ground) fr = p.vy < 0 ? 6 : 7; else if (Math.abs(p.vx) > 1) { run = true; fr = Math.floor(p.anim) % 8; } else fr = Math.floor(tm * 1.6) % 7 === 0 ? 1 : 0;
  if (p.inv > 0) { ctx.globalAlpha = 0.5; spr('fx', 0, cx, fy + 8, 64, 0, 0, 32); ctx.globalAlpha = 1; }
  spr(run ? key + 'run' : key, fr, cx, fy + 1, 46, f);
  if (p.sjT > 0 || p.sbT > 0) { ctx.strokeStyle = p.sjT > 0 ? '#7cf' : '#fa5'; ctx.globalAlpha = 0.55; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, p.y + 14, 24, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  if (p.imT > 0 && (p.imT > 3 || Math.floor(tm * 10) % 2)) { const g = ctx.createRadialGradient(cx, p.y + 14, 6, cx, p.y + 14, 30 + Math.sin(tm * 8) * 3); g.addColorStop(0, 'rgba(255,230,120,0)'); g.addColorStop(1, 'rgba(255,215,80,.55)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, p.y + 14, 34, 0, 7); ctx.fill(); }
}
const ET = {
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ['g' + i, { k: i < 5 ? 'gad1' : 'gad2', th: i < 5 ? 40 : 34, walk: [i % 5], idle: i % 5, atk: null, hit: i % 5, ko: i % 5 }])),
  w: { k: 'walker', th: 34, walk: [0, 1, 2, 3], hit: 6, ko: 7 }, j: { k: 'js', th: 26, idle: 0, air: 1, hit: 3, ko: 3 }, s: { k: 'js', th: 26, idle: 4, atk: 5, hit: 7, ko: 7 },
  p: { k: 'spider', th: 24, idle: 0, atk: 1, hit: 2, ko: 3 }, a: { k: 'shield', th: 38, idle: 0, atk: 1, hit: 2, ko: 3 }, d: { k: 'drone', th: 28, idle: 0, atk: 1, hit: 2, ko: 3 },
  f: { k: 'weld', th: 38, walk: [0, 1, 2], wind: 3, atk: 4, hit: 5, ko: 6 }, m: { k: 'press', th: 40, walk: [0, 1, 2], air: 3, atk: 4, hit: 5, ko: 6 }, n: { k: 'belt', th: 24, walk: [0, 1, 2], wind: 3, atk: 4, hit: 5, ko: 6 },
  k: { k: 'cam', th: 36, walk: [0], wind: 4, atk: 5, hit: 6, ko: 7 }, r: { k: 'car', th: 22, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 }, t: { k: 'sem', th: 44, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  y: { k: 'sat', th: 28, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 }, g: { k: 'mag', th: 34, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 }, h: { k: 'astro', th: 38, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  v: { k: 'ghost', th: 32, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 }, x: { k: 'glitch', th: 38, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 }, q: { k: 'repl', th: 30, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  boss: { k: 'bfw', th: 100 }, c: { k: 'capo', th: 72 },
};
const ZD = { w: { k: 'zwalk', th: 34, walk: [0, 1, 2, 3, 4], hit: 5, ko: 6 }, j: { k: 'zjump', th: 28, idle: 0, air: 1, hit: 3, ko: 4 }, s: { k: 'zspit', th: 36, idle: 0, atk: 1, hit: 3, ko: 4 } };
const KERN = { g0: 'w', g1: 'j', g2: 'w', g3: 'w', g4: 'j', g5: 'j', g6: 'w', g7: 'w', g8: 'j', g9: 'w', t: 's', h: 's', q: 's', y: 'd', v: 'd' };
function sprDef(e) {
  if (LV[lvl].zombie && ZD[e.t]) { const d = Object.assign({}, ZD[e.t]), z = zoneOf(lvl); if (e.t === 'w') { if (z === 2) d.k = e.t0 > 4.5 ? 'zvig' : 'zimp'; if (z === 3) d.k = 'zast'; } return d; }
  return ET[e.t];
}
function drawBot(e, tm) {
  const D = sprDef(e), cx = e.x + e.w / 2, fy = e.y + e.h + 1, f = e.dir < 0, z = zoneOf(lvl);
  if (e.st === 'ball' || e.st === 'roll' || e.st === 'held') {
    const B = 38, bx = cx + (e.st === 'ball' && e.ballT < 2 ? Math.sin(tm * 40) * 2 : 0), by = e.y + e.h / 2, warn = e.ballT < 2 && e.st !== 'roll';
    ctx.globalAlpha = warn && Math.floor(tm * 10) % 2 ? 0.55 : 1; spr('fx', 0, bx, by + B / 2, B, 0, e.st === 'roll' ? tm * 9 * Math.sign(e.vx) : tm * 1.5, B / 2); ctx.globalAlpha = 1;
    if (e.st !== 'roll') { ctx.lineWidth = 3; ctx.strokeStyle = warn ? '#ff5a5a' : '#8fe'; ctx.beginPath(); ctx.arc(bx, by, B / 2 + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, e.ballT) / 7); ctx.stroke(); }
    return;
  }
  let fr = 0;
  if (e.t === 'boss') fr = e.flash > 0 ? 2 : e.sf > 0 ? 1 : 0;
  else if (e.t === 'c') fr = e.flash > 0 ? 5 : e.act === 'stun' ? 6 : e.act === 'slam' || e.act === 'wind' || e.act === 'jump' ? 2 : e.act === 'laser' ? 4 : Math.floor(tm * 3 + e.t0) % 2;
  else if (e.flash > 0) fr = D.hit;
  else if ((e.sf > 0 || e.dv > 0 || e.pull || e.act === 'flame' || e.act === 'alarm' || e.act === 'dash' || (e.t === 'p' && !e.hang && !e.ground)) && D.atk != null) fr = D.atk;
  else if (D.wind != null && (e.act === 'wind' || e.act === 'blink' || (['n', 'k', 'h', 'q', 'v'].includes(e.t) && e.cd < 0.5 && e.cd > 0))) fr = D.wind;
  else if (D.air != null && !e.ground) fr = (e.t === 'j' && LV[lvl].zombie && e.vy > 0) ? 2 : D.air;
  else fr = D.walk ? D.walk[Math.floor(tm * 8 + e.t0) % D.walk.length] : D.idle;
  const bob = e.t === 'd' || e.t === 'y' || e.t === 'v' ? Math.sin(tm * 6 + e.t0) * 2 : (e.t === 'p' || e.t === 'a') && Math.abs(e.vx) > 1 ? Math.abs(Math.sin(tm * 10 + e.t0)) * 1.5 : 0;
  const tint = LV[lvl].zombie && z === 4 && e.t !== 'boss' ? 'hue-rotate(250deg) saturate(1.4)' : null; if (tint) ctx.filter = tint;
  const th = e.t === 'boss' ? bossTh(e) : e.t === 'c' ? 76 : D.th, key = e.t === 'boss' ? bossKey(e) : e.t === 'c' ? MK[z] : D.k;
  if (e.t === 'p' && e.hang) spr(key, fr, cx, fy, th, f, Math.PI, th / 2); else spr(key, fr, cx, fy - bob, th, f);
  ctx.filter = 'none';
  if (e.ch > 0) { ctx.globalAlpha = 0.2 + e.ch * 0.15; spr('fx', 0, cx, e.y + e.h + 6, 40, 0, 0, 20); ctx.globalAlpha = 1; }
}
function drawHUD() {
  ctx.fillStyle = 'rgba(2,6,18,.72)'; ctx.fillRect(0, 0, W, 32); ctx.font = 'bold 16px monospace'; ctx.textBaseline = 'middle';
  players.forEach((p, i) => { const x = i ? W - 250 : 12; ctx.fillStyle = PCOL[i].body; ctx.fillText(PCOL[i].name, x, 16); ctx.fillStyle = '#fff'; ctx.fillText(String(p.score).padStart(7, '0'), x + 80, 16); ctx.fillStyle = '#ff5a7a'; ctx.fillText('♥'.repeat(Math.max(0, p.lives)), x + 160, 16); });
  players.forEach((p, i) => { if (p.out) return; const x = i ? W - 250 : 12, a = []; if (p.oneT > 0) a.push('1 COLPO ' + Math.ceil(p.oneT)); if (p.sjT > 0) a.push('SALTO ' + Math.ceil(p.sjT)); if (p.sbT > 0) a.push('PALLA ' + Math.ceil(p.sbT)); if (p.imT > 0) a.push('IMMORTALE ' + Math.ceil(p.imT)); if (p.bombs > 0) a.push('BOMBE ' + p.bombs + (p.bomb ? ' (armata)' : '')); if (a.length) { ctx.font = 'bold 12px monospace'; ctx.fillStyle = 'rgba(2,6,18,.7)'; ctx.fillRect(x - 4, 33, a.join('  ').length * 7.4 + 8, 16); ctx.fillStyle = '#ffe9a0'; ctx.fillText(a.join('  '), x, 41); ctx.font = 'bold 16px monospace'; } });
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
    center('ADAM:  frecce · SU salta · SPAZIO spara/lancia · C bomba', 440, 16, PCOL[0].body); center('SALOMON:  A D · W salta · F spara/lancia · S bomba', 468, 16, PCOL[1].body);
    center('Premi 1 = un giocatore     2 = due giocatori', 540, 20, '#ffd23a'); if (savedBest() > 0) center('C = continua dal quadro ' + lab(savedBest()) + ' (1 giocatore) · V = (2 giocatori)', 570, 15, '#9fd'); spr('adam', 8, 48, 600, 78); spr('salomon', 8, 112, 600, 78); spr('princess', 0, 752, 604, 120); ctx.restore(); return;
  }
  ctx.save(); ctx.translate(0, -Math.round(camY)); drawTiles(); items.forEach((it) => { if (it.life < 2 && Math.floor(tm * 10) % 2) return; it.t === 'zp' || it.t === 'mr' || it.t === 'pg' ? spr('fx', { zp: 5, mr: 6, pg: 7 }[it.t], it.x + 9, it.y + 24, 28) : spr('ico', { sj: 0, sb: 1, bm: 2, im: 3, life: 4 }[it.t], it.x + 9, it.y + 24, 28); });
  bombsL.forEach((b) => { const bx = b.x + 8, by = b.y + 9; ctx.fillStyle = '#16161e'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffb24a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = Math.floor(tm * 6) % 2 ? '#ff4a3a' : '#ffd23a'; ctx.beginPath(); ctx.arc(bx + 5, by - 10, 3, 0, 7); ctx.fill(); });
  enemies.forEach((e) => drawBot(e, tm)); players.forEach((p) => drawPlayer(p, tm));
  shots.forEach((s) => spr('fx', 3, s.x, s.y + (s.big ? 16 : 11), s.big ? 46 : 30, s.vx < 0));
  bolts.forEach((b) => { const rt = Math.atan2(b.vy, Math.abs(b.vx)) * (b.vx < 0 ? -1 : 1); if (b.slime) spr('slime', 0, b.x, b.y + 7, 14, b.vx < 0, rt, 7); else spr('fx', 4, b.x, b.y + 9, 24, b.vx < 0, rt, 9); });
  fx.forEach((f) => { if (f.k === 'spr') { ctx.globalAlpha = Math.min(1, f.life * 2); if (f.tint) ctx.filter = f.tint; spr(f.key, f.f, f.x, f.y, f.th, f.face, f.rot, f.th * 0.5); ctx.filter = 'none'; ctx.globalAlpha = 1; } else if (f.k === 'burst') { const a = 1 - f.life / f.l0; ctx.globalAlpha = 1 - a * a; spr('fx', 9, f.x, f.y + f.th * (0.25 + a * 0.2), f.th * (0.6 + a * 0.9)); ctx.globalAlpha = 1; } else if (f.k === 'p') { ctx.fillStyle = f.col; ctx.globalAlpha = Math.min(1, f.life * 2); ctx.fillRect(f.x, f.y, 4, 4); ctx.globalAlpha = 1; } else { ctx.font = 'bold 14px monospace'; ctx.fillStyle = f.col; ctx.fillText(f.s, f.x, f.y); } });
  ctx.restore();
  drawHUD();
  if (bonus && state === 'play') {
    if (bonus.intro > 0) { const k = 1 - bonus.intro / 1.4, th = 20 + 190 * k; spr('portal', 0, bonus.px, bonus.py - camY + th / 2, th, 0, tm * 6, th / 2); center('BONUS STAGE', 130, 44, '#ffd23a'); }
    else center('BONUS STAGE · ' + Math.ceil(bonus.t), 58, 26, '#ffd23a');
  }
  if (introT > 0 && state === 'play') { ctx.globalAlpha = Math.min(1, introT); if (lvl % 10 === 0) center('ZONA ' + (zoneOf(lvl) + 1) + ' · ' + ZN[zoneOf(lvl)].n.toUpperCase(), H / 2 - 70, 22, '#ffd23a'); center(lab(lvl) + '  ' + LV[lvl].name, H / 2 - 20, 32, '#5fe0ff'); center(LV[lvl].boss ? 'Colpiscila finché cede. Attenzione ai suoi colpi!' : (LV[lvl].hint || 'Intrappola, raccogli e lancia le sfere'), H / 2 + 20, 18, '#cde'); ctx.globalAlpha = 1; }
  if (state === 'clear') center('QUADRO COMPLETATO!', H / 2, 40, '#ffd23a');
  if (state === 'frag') { ctx.fillStyle = 'rgba(0,10,30,.72)'; ctx.fillRect(0, 0, W, H); const z = zoneOf(lvl); center('ZONA ' + (z + 1) + ' COMPLETATA', H / 2 - 90, 34, '#5fe0ff'); center(ZN[z].n, H / 2 - 56, 20, '#cde'); center('FRAMMENTO RECUPERATO:', H / 2 - 8, 22, '#fff'); center(ZN[z].f.toUpperCase(), H / 2 + 34, 44, '#ffd23a'); spr('princess', 0, W / 2, H - 20, 150 + 22 * z); }
  if (state === 'over') { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H); center('GAME OVER', H / 2 - 10, 54, '#f55'); center('A.I.D.A. ha vinto... per ora. Premi INVIO', H / 2 + 36, 18, '#cde'); }
  if (state === 'win') { ctx.fillStyle = 'rgba(0,10,30,.75)'; ctx.fillRect(0, 0, W, H); center('A.I.D.A. SPENTA!', H / 2 - 70, 46, '#5fe0ff'); center('La principessa HUMANITY è libera.', H / 2 - 20, 22, '#fff'); center('Grazie, Adam e Salomon!', H / 2 + 14, 20, '#ffd23a'); center('Punteggio: ' + players.map((p) => PCOL[p.idx].name + ' ' + p.score).join('   '), H / 2 + 60, 16, '#cde'); center('INVIO per ricominciare', H / 2 + 100, 16, '#8aa'); spr('princess', 0, 100, 440, 230); }
  if (state === 'play' && players.length && players.every((p) => p.out)) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H); center('CONTINUA?', H / 2 - 60, 46, '#ffd23a');
    center(String(Math.ceil(Math.max(0, ...players.map((p) => p.cont || 0)))), H / 2 + 30, 80, '#fff');
    center(players.filter((p) => p.cont > 0).map((p) => 'Premi ' + (p.idx + 1) + ' = ' + PCOL[p.idx].name).join('     '), H / 2 + 80, 20, '#9fd');
  } else if (state === 'play') players.forEach((p) => { if (p.out && p.cont > 0) center(PCOL[p.idx].name + ': premi ' + (p.idx + 1) + ' per continuare (' + Math.ceil(p.cont) + ')', 60 + p.idx * 24, 18, '#ffd23a'); });
  if (paused) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); center('PAUSA', H / 2, 54, '#fff'); center('P = riprendi · M = suono ' + (muted ? 'spento' : 'acceso'), H / 2 + 40, 18, '#9fd'); }
  ctx.restore();
}
let last = performance.now();
function frame(t) { const dt = Math.min(0.033, (t - last) / 1000); last = t; update(dt); draw(t / 1000); for (const k in hit) delete hit[k]; requestAnimationFrame(frame); }
if (Q.get('p') || Q.get('auto')) newGame(Number(Q.get('p')) || 1);
if (Q.get('sim')) for (let i = 0; i < Number(Q.get('sim')) * 60; i++) update(1 / 60);
if (Q.get('dbg')) setInterval(() => console.log('DBG ' + JSON.stringify({ st: state, introT: +introT.toFixed(2), tm: Math.round(performance.now()), pl: players.map((p) => [Math.round(p.x), Math.round(p.y), p.inv.toFixed(1), p.out, p.lives]), en: enemies.length })), 1000);
requestAnimationFrame(frame);
})();
