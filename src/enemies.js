'use strict';
// HUMANITY 404 — nemici, mini-boss, boss e loro sprite.
function mkEnemy(t, r, c) {
  const S = { boss: [100, 100], c: [42, 64], p: [34, 20], a: [28, 34], d: [30, 26], j: [24, 28], f: [28, 34], m: [34, 36], n: [36, 22], k: [26, 34], r: [40, 22], t: [26, 42], y: [30, 28], g: [30, 32], h: [24, 36], v: [28, 30], x: [26, 36], q: [30, 28] }[t] || [24, 30], w = S[0], h = S[1], hp = t === 'boss' ? 50 : t === 'c' ? 26 : 1;
  return { t, x: c * T + (T - w) / 2, y: t === 'p' ? r * T : (r + 1) * T - h, w, h, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1, st: 'walk', ch: 0, chT: 0, ballT: 0, cd: rnd(1, 2.5), bounce: 0, sf: 0, hp, maxHp: hp, flash: 0, ground: false, chain: 0, owner: null, t0: Math.random() * 9, spawnCd: 5, hang: t === 'p', act: null, actT: 0, dv: 0 };
}
function killBot(e, by) {
  if (e.dead) return; e.dead = true; ghost(sprDef(e).k, sprDef(e).ko, e.x + e.w / 2, e.y + e.h, sprDef(e).th, (by.vx || 0) * 0.6, 1); burst(e.x + 12, e.y + 14, 44); const o = by.owner; by.chain++; const pts = Math.min(1600, 100 * 2 ** (by.chain - 1));
  if (o) o.score += pts; text(e.x, e.y, '+' + pts, '#ffd23a'); pop(e.x + 12, e.y + 13, '#ff6a3a'); dropItem(e.x + 12, e.y + 13); if (by.st === 'roll') dropFood(e.x + e.w / 2, e.y + e.h / 2, by.chain); beep(220, 0.2, 'square', 0.05);
}
function shotHit(e, s) {
  if (e.t === 'boss') { e.hp--; e.flash = 0.1; if (e.hp <= 0) bossDown(e, s.o); return; }
  if (e.t === 'c') { e.hp -= s.big ? 3 : 2; e.flash = 0.1; if (e.hp <= 0) capoDown(e, s.o); return; }
  if (e.t === 'a' && e.st === 'walk' && s.vx * e.dir < 0) { pop(s.x, s.y, '#9cf'); beep(900, 0.05, 'square', 0.03); return; }
  if (e.st !== 'walk') return; e.ch++; e.chT = 3; e.flash = 0.12; beep(500 + e.ch * 120, 0.08, 'triangle', 0.05);
  if (s.o.oneT > 0 || e.ch >= (e.t === 't' ? 4 : 3) - (s.o.sbT > 0 ? 1 : 0)) { e.st = 'ball'; e.ballT = 7; e.vx = 0; e.owner = s.o; }
}
const MK = ['capo', 'm2', 'm3', 'm4', 'm5'], BK = ['cerb2', 'bfg', 'bpa', 'bsx'];
function bossKey(e) { const z = zoneOf(lvl); if (z < 4) return BK[z]; const r = e.hp / e.maxHp; return r > 0.66 ? 'ai1' : r > 0.33 ? 'ai2' : 'ai3'; }
function bossTh(e) { return [96, 112, 108, 102, 112][zoneOf(lvl)]; }
function capoDown(e, o) { e.dead = true; enemies.forEach((x) => { if (x !== e && !x.dead) { x.dead = true; burst(x.x + 12, x.y + 14, 30); } }); fx.push({ k: 'spr', key: MK[zoneOf(lvl)], f: 7, x: e.x + e.w / 2, y: e.y + e.h, th: 72, vx: 0, vy: 0, rot: 0, vr: 0, face: false, life: 2.5, still: true, }); o.score += 2000; burst(e.x + 20, e.y + 30, 90); for (let i = 0; i < 5; i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ffd23a'); items.push({ t: 'life', x: e.x + 12, y: e.y + 20, w: 18, h: 18, vx: 0, vy: -250, life: 12 }); beep(100, 0.6, 'sawtooth', 0.07); }
function bossDown(e, o) { e.dead = true; fx.push({ k: 'spr', key: bossKey(e), f: zoneOf(lvl) === 0 ? 7 : 3, x: e.x + e.w / 2, y: e.y + e.h, th: bossTh(e), vx: 0, vy: 0, rot: 0, vr: 0, face: e.dir < 0, life: 99, still: true }); o.score += 5000; for (let i = 0; i < 6; i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ff9a3a'); beep(80, 0.8, 'sawtooth', 0.08); enemies.forEach((x) => { if (x !== e) x.dead = true; }); if (LV[lvl].final) { state = 'win'; timer = 0; } else { state = 'frag'; timer = 4.5; } }
function wake(e) { e.st = 'walk'; e.ch = 0; e.bx = 0; e.dv = 0; e.ret = false; if (e.t === 'p') e.hang = false; }
// Drone: percorso a quote diverse, cosi' passa sempre a un'altezza raggiungibile. A e' il punto di partenza, B quello opposto;
// il secondo numero e' la quota in righe (positiva = piu' in alto). Spara un colpo alla fine di ogni tratta orizzontale.
const DRONE_PATH = [['A', 0], ['B', 0], ['B', 2], ['A', 2], ['A', 1], ['B', 1], ['A', 0], ['A', -2], ['B', -2], ['B', 0]];
function updDrone(e, dt, near) {
  e.vy = 0;
  if (!e.route) { const d = e.x + e.w / 2 < W / 2 ? 1 : -1; e.route = { A: e.x, B: Math.max(T, Math.min(W - T - e.w, e.x + d * 260)), y: e.y }; e.wp = 1; e.wait = 0; }
  if (e.wait > 0) {
    e.wait -= dt; if (near) e.dir = near.x > e.x ? 1 : -1;
    if (!e.shot && e.wait <= 0.4 && near) { e.shot = true; const dx = near.x - e.x, dy = near.y - e.y, d = Math.hypot(dx, dy) || 1; e.sf = 0.4; bolts.push({ x: e.x + 15, y: e.y + 14, vx: dx / d * 250, vy: dy / d * 250, life: 3, k: 'drone' }); beep(350, 0.12, 'sawtooth', 0.03); }
    return;
  }
  const [side, up] = DRONE_PATH[e.wp], tx = e.route[side], ty = Math.max(T, Math.min((nr - 1) * T - e.h, e.route.y - up * T));
  const dx = tx - e.x, dy = ty - e.y, dist = Math.hypot(dx, dy), step = Math.min(110 * dt, dist), nx = e.x + (dist ? dx / dist * step : 0), ny = e.y + (dist ? dy / dist * step : 0);
  if (Math.abs(dx) > 1) e.dir = dx > 0 ? 1 : -1;
  // un blocco pieno interrompe la tratta: si passa alla successiva
  const wall = tile(Math.floor((nx + e.w / 2 + Math.sign(dx) * e.w / 2) / T), Math.floor((ny + e.h / 2 + Math.sign(dy) * e.h / 2) / T)) === '#';
  if (!wall) { e.x = nx; e.y = ny; }
  if (wall || dist <= step) {
    const flat = DRONE_PATH[(e.wp + DRONE_PATH.length - 1) % DRONE_PATH.length][0] !== side;
    e.wp = (e.wp + 1) % DRONE_PATH.length; e.wait = flat ? 0.9 : 0; e.shot = false;
  }
}
function updHang(e, dt, near) {
  e.vy = 0; e.vx = e.dir * 70; e.x += e.vx * dt;
  const hx = Math.floor((e.x + (e.dir > 0 ? e.w : 0)) / T), hy = Math.floor((e.y + e.h / 2) / T), above = tile(Math.floor((e.x + e.w / 2 + e.dir * 10) / T), Math.floor((e.y - 3) / T));
  if (tile(hx, hy) === '#' || (above !== '=' && above !== '#')) { e.x -= e.vx * dt; e.dir = -e.dir; }
  if (near && e.cd <= 0 && near.y > e.y && Math.abs(near.x + 10 - (e.x + e.w / 2)) < 40) { e.hang = false; e.sf = 0.5; e.vy = 120; e.cd = 2; }
}
// Onde d'urto rasoterra nelle due direzioni.
function waves(e, sp) { shake = 0.3; beep(70, 0.3, 'sawtooth', 0.08); for (const d of [-1, 1]) bolts.push({ x: e.x + e.w / 2 + d * 20, y: e.y + e.h - 8, vx: d * sp, vy: 0, life: 2.4, k: 'wave' }); }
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
    if (e.act === 'laser') { e.actT -= dt; if (e.actT < 0.45 && !e.did) { e.did = true; bolts.push({ x: e.x + e.w / 2 + e.dir * 24, y: e.y + 26, vx: e.dir * 420, vy: 0, life: 2.5, k: 'laser' }); beep(500, 0.2, 'sawtooth', 0.05); } if (e.actT <= 0) { e.act = null; e.cd = 1.4; } return; }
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
    if (e.act === 'laser') { e.actT -= dt; e.vx = 0; moveBody(e, dt); if (e.actT < 0.45 && !e.did) { e.did = true; for (const v of [110, 200, 290]) bolts.push({ x: e.x + e.w / 2, y: e.y + 10, vx: e.dir * v, vy: -420, g: 650, life: 3.5, k: 'bomb' }); beep(160, 0.3, 'square', 0.05); } if (e.actT <= 0) { e.act = null; e.cd = rnd(2, 2.6); } return; }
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
// Firewall (cerbero): alterna soffio, balzo e fuoco a terra; di coda se gli arrivi alle spalle.
// Dopo il balzo (o se lo travolge una sfera) resta stordito: e' il momento per colpirlo.
function cerbero(e, dt, near) {
  const cx = e.x + e.w / 2, fuoco = (x, y, vx, vy, life) => bolts.push({ x, y, vx, vy, life, k: 'fire' });
  const fine = (pausa) => { e.act = null; e.cd = pausa; };
  if (e.act === 'leap') { moveBody(e, dt); if (e.hitX) e.vx = 0; if (e.ground) { shake = 0.4; waves(e, 210); e.act = 'stun'; e.actT = 1.3; } return; }
  e.vx = 0; e.tailCd = (e.tailCd || 0) - dt;
  if (e.act) {
    e.actT -= dt; moveBody(e, dt);
    if (e.actT > 0) return;
    if (e.act === 'roar') {   // tre fiammate dalle tre teste, verso di te
      e.act = 'breath'; e.actT = 0.6; beep(160, 0.5, 'sawtooth', 0.07);
      if (near) { const x = cx + e.dir * 58, y = e.y + 36, ang = Math.atan2(near.y - y, near.x - x); for (const a of [-0.3, 0, 0.3]) fuoco(x, y, Math.cos(ang + a) * 260, Math.sin(ang + a) * 260, 3); }
    } else if (e.act === 'crouch') { e.act = 'leap'; e.vy = -640; e.vx = near ? Math.max(-270, Math.min(270, (near.x - cx) * 1.3)) : e.dir * 180; e.ground = false; beep(200, 0.25, 'square', 0.06); }
    else if (e.act === 'ground') { for (const v of [180, 300]) fuoco(cx + e.dir * 50, e.y + e.h - 10, e.dir * v, 0, 1.6); beep(120, 0.5, 'sawtooth', 0.07); e.act = 'burn'; e.actT = 0.5; }
    else if (e.act === 'turn') { e.act = 'tail'; e.actT = 0.35; fuoco(cx - e.dir * 50, e.y + e.h - 26, -e.dir * 230, 0, 0.45); beep(300, 0.2, 'square', 0.05); }
    else fine(e.act === 'stun' ? 0.5 : rnd(1, 1.7));
    return;
  }
  if (near) {
    const dietro = (near.x - cx) * e.dir < -30 && Math.abs(near.x - cx) < 150 && Math.abs(near.y - e.y - 50) < 80;
    if (dietro && e.tailCd <= 0) { e.act = 'turn'; e.actT = 0.3; e.tailCd = 3.5; moveBody(e, dt); return; }
    toward(e, near);
  }
  e.vx = near && Math.abs(near.x - cx) > 110 ? e.dir * (e.hp < e.maxHp / 2 ? 95 : 60) : 0; moveBody(e, dt);
  if (e.cd <= 0 && near && e.ground) { e.mossa = ((e.mossa || 0) % 3) + 1; e.act = ['roar', 'crouch', 'ground'][e.mossa - 1]; e.actT = e.act === 'crouch' ? 0.55 : 0.7; if (e.act === 'roar') beep(90, 0.6, 'sawtooth', 0.08); }
}
const BOSS_MOVE = [
  cerbero,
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
      e.cd = 2.8; e.sf = 0.5; beep(260, 0.25, 'sawtooth', 0.05); for (let k = -2; k <= 2; k++) bolts.push({ x: near.x + 10 + k * 56, y: camY + T + 6, vx: 0, vy: 220, life: 3.2, k: 'sky' });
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
    enemies.forEach((o) => { if (o === e || o.dead || o.st === 'held' || !ov(e, o)) return; if (o.t === 'boss') { o.hp -= 4; o.flash = 0.3; if (zoneOf(lvl) === 0 && o.act !== 'leap') { o.act = 'stun'; o.actT = 1.8; } e.bounce = 99; if (o.hp <= 0) bossDown(o, e.owner); } else if (o.t === 'c') { o.hp -= 6; o.flash = 0.3; o.act = 'stun'; o.actT = 2; e.bounce = 99; if (o.hp <= 0) capoDown(o, e.owner); } else killBot(o, e); });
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
    if (zoneOf(lvl) !== 0 && zoneOf(lvl) !== 1 && zoneOf(lvl) !== 3 && e.cd <= 0 && near) {
      const z = zoneOf(lvl), cx = e.x + e.w / 2, dr = near.x > e.x ? 1 : -1, ax = near.x - e.x, ay = near.y - e.y, d = Math.hypot(ax, ay) || 1, aim = (a, sp) => { const c = Math.cos(a), sn = Math.sin(a), vx = ax / d * sp, vy = ay / d * sp; bolts.push({ x: cx, y: e.y + 30, vx: vx * c - vy * sn, vy: vx * sn + vy * c, life: 4, k: 'plasma' }); };
      e.dir = dr; e.sf = 0.5; beep(260, 0.25, 'sawtooth', 0.05);
      if (z === 2) { e.cd = 2.6; for (let k = 0; k < 7; k++) bolts.push({ x: cx + dr * (20 + k * 24), y: e.y + 34, vx: dr * 340, vy: 0, life: 2.2, k: 'eye' }); }   // Panopticon: raggio dell'occhio
      else if (e.form === 0) { e.cd = 1.8; aim(-0.12, 280); aim(0.12, 280); }   // A.I.D.A. forma 1: doppio raggio
      else if (e.form === 1) { e.cd = 2.1; for (let k = 0; k < 4; k++) bolts.push({ x: cx + dr * 30, y: e.y + 30, vx: dr * (150 + k * 55), vy: -380, g: 650, life: 3.5, k: 'rocket' }); aim(0, 270); }   // forma 2: razzi
      else { e.cd = 1.9; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; bolts.push({ x: cx, y: e.y + 40, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: 3, k: 'glitch' }); } if (Math.random() < 0.6) { e.x = Math.max(40, Math.min(W - 40 - e.w, near.x + rnd(-200, 200))); burst(e.x + 40, e.y + 40, 50); } }   // forma 3: anello glitch + teletrasporto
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
    else if (e.act === 'flame') { e.vx = 0; e.actT -= dt; if (!e.did) { e.did = true; for (const k of [1, 2, 3]) bolts.push({ x: e.x + e.w / 2 + e.dir * (14 + k * 20), y: e.y + e.h - 12, vx: e.dir * 20, vy: 0, life: 0.55, k: 'fire' }); beep(180, 0.4, 'sawtooth', 0.05); } if (e.actT <= 0) { e.act = null; e.cd = rnd(2.5, 3.5); } }
    else { e.vx = e.dir * 55; if (e.cd <= 0 && near && Math.abs(near.y - e.y) < 50 && Math.abs(near.x - e.x) < 170) { e.act = 'wind'; e.actT = 0.45; e.dir = near.x > e.x ? 1 : -1; } }
  } else if (kn === 'm') {  // pressa: salta e all'atterraggio crea onde d'urto
    if (e.ground && e.air) { e.air = false; e.sf = 0.4; shake = 0.2; beep(80, 0.3, 'sawtooth', 0.07); for (const d of [-1, 1]) bolts.push({ x: e.x + e.w / 2 + d * 18, y: e.y + e.h - 8, vx: d * 220, vy: 0, life: 2, k: 'wave' }); }
    e.vx = e.ground ? 0 : e.dir * 80; if (e.ground && e.cd <= 0) { e.cd = rnd(1.8, 2.8); e.vy = -(near && near.y < e.y - 40 ? 610 : 480); e.air = true; if (near) e.dir = near.x > e.x ? 1 : -1; }
  } else if (kn === 'n') {  // carro-nastro: lancia ingranaggi ad arco
    e.vx = e.cd < 0.6 ? 0 : e.dir * 35;
    if (e.cd <= 0 && near) { e.cd = rnd(2.8, 3.8); e.sf = 0.35; const d = near.x > e.x ? 1 : -1; e.dir = d; bolts.push({ x: e.x + e.w / 2 + d * 14, y: e.y + 4, vx: d * Math.min(250, Math.abs(near.x - e.x) * 1.2 + 60), vy: -300, g: 900, life: 3, k: 'gear' }); beep(240, 0.12, 'square', 0.04); }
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
