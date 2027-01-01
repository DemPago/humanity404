'use strict';
// HUMANITY 404 — costanti, tastiera, immagini, suoni e fisica.
const T = 32,
  COLS = 25,
  ROWS = 19,
  W = T * COLS,
  H = T * ROWS,
  G = 1600;
const cv = document.getElementById('c'),
  ctx = cv.getContext('2d');
// Alta definizione: il gioco ragiona sempre in 800x608, ma disegna con piu' punti se lo schermo li ha (al massimo una volta e mezza).
// Se il computer non regge, regola() abbassa da sola la definizione: prima viene la fluidita'.
let nitidezza = 1.5,
  lenti = 0,
  misurati = 0;
function regola(ms) {
  if (nitidezza <= 1 || ms > 250) return; // pause lunghe (finestra nascosta) non contano
  misurati++;
  if (ms > 20) lenti++;
  if (misurati < 90) return;
  if (lenti > 20) {
    nitidezza -= 0.25;
    definisci();
  }
  misurati = lenti = 0;
}
function definisci() {
  const k = typeof devicePixelRatio === 'number' && cv.clientWidth ? Math.max(1, Math.min(nitidezza, (cv.clientWidth * devicePixelRatio) / W)) : 1;
  cv.width = Math.round(W * k);
  cv.height = Math.round(H * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
}
definisci();
addEventListener('resize', definisci);
const Q = new URLSearchParams(location.search);
const keys = {},
  hit = {};
addEventListener('keydown', (e) => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (!keys[e.code]) hit[e.code] = true;
  keys[e.code] = true;
});
addEventListener('keyup', (e) => {
  keys[e.code] = false;
});
const CTRL = [
  { l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', d: 'ArrowDown', s: 'Space', b: 'KeyC' },
  { l: 'KeyA', r: 'KeyD', j: 'KeyW', d: 'KeyS', s: 'KeyF', b: 'KeyG' },
];
const rnd = (a, b) => a + Math.random() * (b - a);
const IMG = {};
for (const k in window.SP) {
  const im = new Image();
  im.src = 'assets/' + SP[k].f + '?v=' + VERSIONE;
  IMG[k] = im;
}
// disegna il frame f dello sheet 'key': piedi in (cx,fy), altezza di riferimento th; flip orizzontale, rotazione attorno al perno piv
function spr(key, f, cx, fy, th, flip, rot, piv) {
  const s = SP[key],
    im = IMG[key];
  if (!im.complete || !im.naturalWidth) return;
  const k = th / s.refH;
  ctx.save();
  ctx.translate(cx, fy);
  if (rot) {
    ctx.translate(0, -piv);
    ctx.rotate(rot);
    ctx.translate(0, piv);
  }
  ctx.scale(flip ? -k : k, k);
  ctx.drawImage(im, (f % s.cols) * s.cw, Math.floor(f / s.cols) * s.ch, s.cw, s.ch, -s.cw / 2, -s.base, s.cw, s.ch);
  ctx.restore();
}
const BONUS_BG = new Image();
BONUS_BG.src = 'assets/bg/bonus.webp';
const BG = [];
for (let i = 1; i <= 7; i++) {
  const im = new Image();
  im.src = 'assets/bg/z' + i + '.webp?v=' + VERSIONE;
  BG.push(im);
}
let ac = null;
let muted = false,
  paused = false,
  bombsL = [];
function beep(f, d, type, v) {
  if (muted) return;
  try {
    ac = ac || new AudioContext();
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type || 'square';
    o.frequency.value = f;
    g.gain.value = v || 0.04;
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
    o.stop(ac.currentTime + d);
  } catch (e) {}
}
// Quadri "passanti": buchi in pavimento e soffitto e/o varchi nei muri. Li' il quadro si richiude su se stesso.
const wraps = () => !!(LV[lvl] && (LV[lvl].buchi || LV[lvl].varchi || LV[lvl].salto));
const modn = (v, n) => ((v % n) + n) % n;
// L.salto = passaggio obliquo: chi esce in basso dalle colonne "giu" rientra in alto dalle colonne "su" (e viceversa).
const scarto = (r) => {
  const s = LV[lvl].salto;
  return !s ? 0 : r >= nr ? s.su[0] - s.giu[0] : r < 0 ? s.giu[0] - s.su[0] : 0;
};
const tile = (c, r) => (wraps() ? grid[modn(r, nr)][modn(c + scarto(r), COLS)] : c < 0 || c >= COLS || r < 0 ? '#' : r >= nr ? '.' : grid[r][c]);
// Varchi collegati (L.portali): 1 = alto a sinistra, 2 = alto a destra, 3 = basso a sinistra, 4 = basso a destra.
// Ritorna il varco in cui si trova chi ha il centro alla quota cy e sta uscendo da quel lato.
const varcoDi = (cy, destra) => {
  const k = LV[lvl].varchi.findIndex(([a, b]) => cy >= a * T && cy < (b + 1) * T);
  return k < 0 ? 0 : 2 * k + (destra ? 2 : 1);
};
const gemello = (id) => {
  const [a, b] = LV[lvl].portali.find((c) => c.includes(id));
  return a === id ? b : a;
};
function portale(b, cx, cy) {
  const destra = cx >= W,
    da = varcoDi(cy, destra);
  if (!da) return false;
  const verso = gemello(da),
    aDestra = verso % 2 === 0,
    riga = (id) => LV[lvl].varchi[(id - 1) >> 1][0] * T;
  b.y += riga(verso) - riga(da);
  if (aDestra !== destra)
    b.x += destra ? -W : W; // esce dal muro opposto, nella stessa direzione
  else {
    // stesso muro: esce camminando al contrario
    b.x = (destra ? 2 * W : 0) - cx - (b.w || 0) / 2;
    if (b.vx) b.vx = -b.vx;
    if (b.dir) b.dir = -b.dir;
    if (b.face) b.face = -b.face;
    b.capovolto = destra ? 1 : -1; // il tasto tenuto premuto continua a portare in fuori, finche' non lo si lascia
  }
  return true;
}
// chi esce da un lato rientra dall'altro (conta il centro)
function wrapPos(b) {
  const w = b.w || 0,
    h = b.h || 0,
    cx = b.x + w / 2,
    cy = b.y + h / 2,
    alt = nr * T;
  if ((cx < 0 || cx >= W) && !(LV[lvl].portali && portale(b, cx, cy))) b.x += cx < 0 ? W : -W;
  if (cy < 0 || cy >= alt) {
    b.x += scarto(cy < 0 ? -1 : nr) * T;
    b.y += cy < 0 ? alt : -alt;
  }
}
function build(L) {
  grid = [];
  nr = L.rows || ROWS;
  for (let r = 0; r < nr; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) row.push(r === 0 || r === nr - 1 || c === 0 || c === COLS - 1 ? '#' : '.');
    grid.push(row);
  }
  (L.plat || []).forEach(([r, a, b]) => {
    for (let c = a; c <= b; c++) grid[r][c] = '=';
  });
  (L.solid || []).forEach(([r, a, b]) => {
    for (let c = a; c <= b; c++) grid[r][c] = '#';
  });
  preparaPedane(L);
  (L.buchi || []).forEach(([a, b]) => {
    for (let c = a; c <= b; c++) grid[0][c] = grid[nr - 1][c] = '.';
  });
  if (L.salto) {
    for (let c = L.salto.giu[0]; c <= L.salto.giu[1]; c++) grid[nr - 1][c] = '.';
    for (let c = L.salto.su[0]; c <= L.salto.su[1]; c++) grid[0][c] = '.';
  }
  (L.varchi || []).forEach(([a, b]) => {
    for (let r = a; r <= b; r++) grid[r][0] = grid[r][COLS - 1] = '.';
  });
}
// Rampe: ci si appoggia solo arrivando da sopra; la scala mobile porta in cima, lo scivolo spinge in fondo.
const VEL_RAMPA = { scala: 150, scivolo: -170, pendio: 0, ascensore: 0 }; // px/s verso la cima (lo scivolo poi accelera)
const SCIVOLO_MAX = 480,
  SCIVOLO_SPINTA = 560,
  VOLO = -430; // lo scivolo accelera e in fondo ti fa volare via
const rampY = (q, x) => q.yt + ((x - q.xt) / (q.xb - q.xt)) * (q.yb - q.yt);
const sopra = (q, x) => x >= Math.min(q.xt, q.xb) && x <= Math.max(q.xt, q.xb);
function moveBody(b, dt) {
  const rampe = ((LV[lvl] && LV[lvl].rampe) || []).concat(ascensori),
    cx0 = b.x + b.w / 2,
    piedi0 = b.y + b.h,
    su = b.rampa;
  const x0 = b.x,
    era = b.ground,
    cadeva = b.vy,
    principe = b.idx != null;
  b.hitX = 0;
  b.x += b.vx * dt;
  if (su) {
    let v = VEL_RAMPA[su.tipo];
    if (su.tipo === 'scivolo' && principe) {
      b.scivola = (b.scivola || 0) + dt;
      v = -Math.min(SCIVOLO_MAX, -v + SCIVOLO_SPINTA * b.scivola);
    }
    b.x += Math.sign(su.xt - su.xb) * v * dt;
  } else b.scivola = 0;
  if (b.nastro) b.x += b.nastro * dt;
  if (b.slancio) {
    // la spinta di uno scivolo o di un nastro: si smorza in volo, e subito appena atterri
    b.x += b.slancio * dt;
    b.slancio *= Math.pow(era ? 0.005 : 0.45, dt);
    if (Math.abs(b.slancio) < 25) b.slancio = 0;
  }
  const dx = b.x - x0; // il muro ferma qualunque spinta, non solo i propri passi
  const top = Math.floor(b.y / T),
    bot = Math.floor((b.y + b.h - 0.01) / T);
  if (dx > 0) {
    const c = Math.floor((b.x + b.w) / T);
    for (let r = top; r <= bot; r++)
      if (tile(c, r) === '#') {
        b.x = c * T - b.w - 0.001;
        if (b.vx > 0) b.hitX = 1;
        b.slancio = 0;
        break;
      }
  } else if (dx < 0) {
    const c = Math.floor(b.x / T);
    for (let r = top; r <= bot; r++)
      if (tile(c, r) === '#') {
        b.x = (c + 1) * T + 0.001;
        if (b.vx < 0) b.hitX = -1;
        b.slancio = 0;
        break;
      }
  }
  // superata la cima della rampa ci si mette a filo della piattaforma, altrimenti la si attraversa di un pixel e si cade
  if (su && b.vy >= 0 && (b.x + b.w / 2 - su.xt) * (su.xt - su.xb) > 0) b.y = su.yt - b.h;
  const py = b.y;
  b.y += b.vy * dt;
  b.ground = false;
  const l = Math.floor(b.x / T),
    r2 = Math.floor((b.x + b.w - 0.01) / T);
  if (b.vy > 0) {
    const row = Math.floor((b.y + b.h) / T);
    for (let c = l; c <= r2; c++) {
      const t = tile(c, row);
      if (t === '#' || (t === '=' && py + b.h <= row * T + 0.5)) {
        b.y = row * T - b.h;
        b.vy = 0;
        b.ground = true;
        break;
      }
    }
  } else if (b.vy < 0) {
    const row = Math.floor(b.y / T);
    for (let c = l; c <= r2; c++)
      if (tile(c, row) === '#') {
        b.y = (row + 1) * T;
        b.vy = 0;
        break;
      }
  }
  b.rampa = null;
  if (b.vy >= 0 && !(b.giuT > 0))
    for (const q of rampe) {
      const cx = b.x + b.w / 2;
      if (!sopra(q, cx)) continue;
      const y = rampY(q, cx),
        prima = rampY(q, Math.max(Math.min(q.xt, q.xb), Math.min(Math.max(q.xt, q.xb), cx0)));
      if (q.tipo === 'scivolo' && su !== q && prima >= q.yb - 4) continue; // dalla bocca in basso non si risale
      if (piedi0 <= prima + 4 && b.y + b.h >= y - (su === q ? 12 : 0)) {
        b.y = y - b.h;
        b.vy = 0;
        b.ground = true;
        b.rampa = q;
        break;
      }
    }
  b.atterrato = b.ground && !era && cadeva > 150; // appena caduto sopra qualcosa (camminando no)
  const q = b.ground && !b.rampa && pedane.length ? nastroSotto(b) : null,
    nastro = q ? q.dir * NASTRO_V : 0;
  if (principe && b.nastro && !nastro && !b.rampa) {
    // in fondo al nastro, o saltando, ti porti dietro la spinta
    if (!b.ground && b.vy >= 0) {
      b.slancio = b.nastro * 1.8;
      b.vy = -260;
    } else if (!b.ground) b.slancio = b.nastro;
  }
  b.nastro = nastro;
  // in fondo allo scivolo si parte in volo
  if (principe && su && su.tipo === 'scivolo' && !b.rampa && (b.x + b.w / 2 - su.xb) * (su.xb - su.xt) >= 0) {
    b.slancio = Math.sign(su.xb - su.xt) * SCIVOLO_MAX;
    b.vy = VOLO;
    b.ground = false;
    b.scivola = 0;
    beep(700, 0.25, 'triangle', 0.04);
  }
  if (wraps()) wrapPos(b);
}
const ov = (a, b, m) => {
  m = m || 0;
  return a.x + m < b.x + b.w - m && a.x + a.w - m > b.x + m && a.y + m < b.y + b.h - m && a.y + a.h - m > b.y + m;
};
