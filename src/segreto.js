'use strict';
// HUMANITY 404 — il quadro segreto: lettere B-O-S-S, il giardino di Mister Perbene e i gemelli Din e Don.
// Nel primo mondo le lettere escono ai quadri 2, 4, 6 e 8: chi le prende tutte, dopo l'8 entra nel giardino.
let lettere = [false, false, false, false],
  segretoFatto = false,
  originale = null;
const GIARDINO_BG = new Image();
GIARDINO_BG.src = 'assets/bg/segreto.webp?v=46';
// piattaforme in diagonale a zig-zag: quelle alte vengono prima, cosi' camminando si sale
const pendio = (ax, ay, bx, by) => ({ tipo: 'pendio', xt: ax * T, yt: ay * T, xb: bx * T, yb: by * T });
const SEGRETO_L = {
  name: 'Il giardino di Mister Perbene',
  segreto: true,
  en: [
    ['din', 8, 11],
    ['don', 8, 13],
    ['vic', 17, 12],
  ],
  hint: 'Batti il vicino e anche i gemelli si fermano!',
  plat: [
    [15, 9, 15],
    [12, 1, 2],
    [12, 22, 23],
    [9, 9, 15],
    [6, 1, 3],
    [6, 21, 23],
  ],
  rampe: [
    pendio(4, 6, 9, 9),
    pendio(21, 6, 16, 9),
    pendio(9, 9, 3, 12),
    pendio(16, 9, 22, 12),
    pendio(3, 12, 9, 15),
    pendio(22, 12, 16, 15),
    pendio(9, 15, 3, 18),
    pendio(16, 15, 22, 18),
  ],
};
function azzeraSegreto() {
  ripristina();
  lettere = [false, false, false, false];
  segretoFatto = false;
}
function ripristina() {
  if (originale) {
    LV[originale.i] = originale.L;
    originale = null;
  }
}
function entraGiardino(i) {
  ripristina();
  originale = { i, L: LV[i] };
  LV[i] = SEGRETO_L;
  segretoFatto = true;
  startLevel(i);
}
// Alla fine di un quadro: si va avanti, con la deviazione nel giardino se la parola e' completa.
function avanza() {
  if (LV[lvl].final) {
    racconta(FINALE, () => {
      state = 'win';
      timer = 0;
    });
    return;
  } // dopo l'ultimo boss c'e' il finale
  if (LV[lvl].fuga) {
    const prossimo = lvl + 1;
    racconta(FUGA, () => {
      state = 'play';
      startLevel(prossimo);
    });
    return;
  }
  if (LV[lvl].segreto) {
    const i = lvl;
    ripristina();
    startLevel(i);
  } else if (lvl === 7 && !segretoFatto && lettere.every(Boolean)) entraGiardino(8);
  else startLevel(lvl + 1);
}
const letteraDi = (n) => (zoneOf(n) === 0 && [1, 3, 5, 7].includes(n % 10) && !LV[n].segreto ? ((n % 10) - 1) / 2 : -1);
function letteraDovuta() {
  const k = letteraDi(lvl);
  return k >= 0 && !lettere[k] && !items.some((i) => i.t === 'let' && !i.dead) ? k : -1;
}

// ---------- i tre del giardino ----------
function preparaVicino(e) {
  e.vicino = true;
  if (e.t === 'vic') {
    e.w = 60;
    e.h = 110;
    e.hp = e.maxHp = COLPI.vic * COLPO;
  } else {
    e.w = 30;
    e.h = 44;
    e.hp = e.maxHp = COLPI[e.t] * COLPO;
  }
  return e;
}
function mkVicino(t, r, c) {
  const e = preparaVicino(mkEnemy(t, r, c));
  e.x = c * T + (T - e.w) / 2;
  e.y = (r + 1) * T - e.h;
  return e;
}
function colpisciVicino(e, danno, o) {
  if (e.dead) return;
  e.hp -= danno;
  e.flash = 0.12;
  if (e.hp > 0) return;
  e.dead = true;
  const vic = e.t === 'vic';
  fx.push({
    k: 'spr',
    key: e.t,
    f: vic ? 23 : 7,
    x: e.x + e.w / 2,
    y: e.y + e.h,
    th: vic ? 150 : 56,
    vx: 0,
    vy: 0,
    rot: 0,
    vr: 0,
    face: e.dir < 0,
    life: 2.5,
    still: true,
  });
  if (o) o.score += vic ? 10000 : 1500;
  for (let i = 0; i < (vic ? 6 : 2); i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ffd23a');
  beep(vic ? 80 : 200, 0.6, 'sawtooth', 0.07);
  if (vic) {
    bolts = [];
    enemies.forEach((x) => {
      x.dead = true;
    });
    items.push({ t: 'life', x: e.x + 12, y: e.y + 20, w: 18, h: 18, vx: 0, vy: -250, life: 12 });
  }
}
function updVicino(e, dt, near) {
  const cx = e.x + e.w / 2,
    gemello = e.t !== 'vic';
  if (e.act === 'stun') {
    e.lancio = 0;
    e.actT -= dt;
    e.vx = 0;
    moveBody(e, dt);
    if (e.actT <= 0) {
      e.act = null;
      e.cd = 1;
    }
    return;
  }
  if (!gemello && !e.act && lanciaStep(e, dt)) return;
  if (e.act === 'carica') {
    // Perbene: parte con la tagliasiepi, al muro resta stordito
    e.actT -= dt;
    e.vx = e.actT > 0.9 ? 0 : e.dir * 270;
    moveBody(e, dt);
    if (e.hitX || e.actT <= 0) {
      e.act = 'stun';
      e.actT = 1.3;
      shake = 0.25;
    }
    return;
  }
  if (e.act === 'lancio') {
    e.actT -= dt;
    e.vx = 0;
    moveBody(e, dt);
    if (e.actT < 0.3 && !e.did && near) {
      e.did = true;
      const d = near.x > cx ? 1 : -1,
        dist = Math.abs(near.x - cx);
      if (e.t === 'vic')
        for (const k of [0.7, 1, 1.3])
          bolts.push({ x: cx + d * 36, y: e.y + e.h - 70, vx: d * Math.max(90, dist * 1.1) * k, vy: -460, g: 900, k: 'torta', life: 3 });
      else if (e.t === 'din') bolts.push({ x: cx + d * 14, y: e.y + 14, vx: d * Math.max(80, dist), vy: -380, g: 900, k: 'cubo', life: 3 });
      else {
        const a = Math.atan2(near.y + 10 - (e.y + 14), near.x - cx);
        bolts.push({ x: cx, y: e.y + 14, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, k: 'sasso', life: 2.5 });
      }
      beep(e.t === 'don' ? 500 : 260, 0.15, 'square', 0.05);
    }
    if (e.actT <= 0) {
      e.act = null;
      e.cd = gemello ? rnd(1.6, 2.6) : rnd(1.1, 1.8);
    }
    return;
  }
  if (near && e.cd > 0.2) e.dir = near.x > cx ? 1 : -1;
  e.vx = near && Math.abs(near.x - cx) > (gemello ? 140 : 90) ? e.dir * (gemello ? 70 : 60) : 0;
  moveBody(e, dt);
  if (e.cd <= 0 && near && e.ground) {
    e.did = false;
    e.dir = near.x > cx ? 1 : -1;
    e.mossa = (e.mossa || 0) + 1;
    if (!gemello && e.mossa % 2 === 0) {
      e.act = 'carica';
      e.actT = 2.2;
      beep(120, 0.8, 'sawtooth', 0.06);
    } else {
      e.act = 'lancio';
      e.actT = 0.7;
    }
  }
}
// Mister Perbene saluta all'inizio. I robottini li lancia lui.
function segretoStep() {
  if (!LV[lvl].segreto) return;
  const L = originale,
    v = enemies.find((e) => e.t === 'vic');
  if (!L.entrato && v) {
    L.entrato = true;
    v.cd = 3;
    text(v.x - 40, v.y - 12, 'CIAO, VICINO!', '#ffd23a');
    beep(330, 0.5, 'triangle', 0.07);
  }
}
// ---------- disegno ----------
function drawVicino(e, tm, cx, fy, flip) {
  const vic = e.t === 'vic',
    passo = Math.floor(tm * 9) % (vic ? 8 : 4);
  let f = Math.abs(e.vx) > 1 ? passo : vic ? 16 + (Math.floor(tm * 2) % 2) : 0;
  if (e.act === 'carica') f = 8 + (e.actT > 0.9 ? 0 : 1 + (Math.floor(tm * 12) % 3));
  else if (e.act === 'lancio') f = vic ? (e.actT > 0.45 ? 12 : e.actT > 0.3 ? 13 : 14) : e.actT > 0.3 ? 4 : 5;
  else if (e.act === 'stun') f = vic ? 20 : 6;
  if (e.flash > 0.05) ctx.globalAlpha = 0.65;
  spr(e.t, f, cx, fy, vic ? 150 : 56, flip);
  ctx.globalAlpha = 1;
  if (!vic) {
    ctx.fillStyle = '#300';
    ctx.fillRect(cx - 16, e.y - 16, 32, 4);
    ctx.fillStyle = '#f55';
    ctx.fillRect(cx - 16, e.y - 16, (32 * Math.max(0, e.hp)) / e.maxHp, 4);
  }
}
// tavola del giardino con la siepe sopra, orizzontale o in pendenza
function drawSiepe(x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(0, 2, len, 12);
  ctx.fillStyle = '#c9975c';
  ctx.fillRect(1, 3, len - 2, 7);
  ctx.fillStyle = '#2f6b27';
  ctx.fillRect(0, -2, len, 6);
  for (let x = 5; x < len - 2; x += 11) disc(x, -1, 5.5, x % 22 > 10 ? '#4f9a35' : '#418a2e');
  ctx.restore();
}
function drawGiardino() {
  drawSiepe(0, (nr - 1) * T + 3, W, (nr - 1) * T + 3);
  ctx.fillStyle = '#3f7d2c';
  ctx.fillRect(0, (nr - 1) * T + 14, W, T - 14);
  LV[lvl].plat.forEach(([r, a, b]) => drawSiepe(a * T, r * T + 3, (b + 1) * T, r * T + 3));
  LV[lvl].rampe.forEach((q) =>
    drawSiepe(Math.min(q.xt, q.xb), (q.xt < q.xb ? q.yt : q.yb) + 3, Math.max(q.xt, q.xb), (q.xt < q.xb ? q.yb : q.yt) + 3),
  );
}
function drawLettera(it, tm) {
  const x = it.x + 9,
    y = it.y + 6 + Math.sin(tm * 5) * 2;
  disc(x, y, 14, 'rgba(255,210,60,.35)');
  disc(x, y, 11, '#ffd23a');
  ctx.font = 'bold 17px monospace';
  ctx.fillStyle = '#3a2400';
  ctx.textAlign = 'center';
  ctx.fillText('BOSS'[it.k], x, y + 6);
  ctx.textAlign = 'left';
}
// le lettere raccolte, sotto il punteggio
function drawLettere() {
  if (zoneOf(lvl) !== 0 || LV[lvl].segreto) return;
  ctx.font = 'bold 18px monospace';
  lettere.forEach((v, i) => {
    ctx.fillStyle = v ? '#ffd23a' : 'rgba(255,255,255,.25)';
    ctx.fillText('BOSS'[i], 12 + i * 16, 68);
  });
}
