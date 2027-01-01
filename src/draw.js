'use strict';
// HUMANITY 404 — tutto il disegno: sfondi, personaggi, HUD e schermate.
// ---------- disegno (provvisorio) ----------
const rain = Array.from({ length: 36 }, (_, i) => ({
  x: i * 22 + 6,
  y: Math.random() * H,
  s: rnd(20, 60),
  t: Array.from({ length: 22 }, () => (Math.random() < 0.5 ? '0' : '1')).join('\n'),
}));
// Lo sfondo scurito si prepara una volta sola per zona e definizione, poi si ricopia: costa molto meno.
const fondali = {};
function dipingiFondale(c, z, im) {
  const k = H / im.naturalHeight,
    w = im.naturalWidth * k;
  c.drawImage(im, (W - w) / 2, 0, w, H);
  c.fillStyle = 'rgba(4,8,22,' + [0.54, 0.5, 0.54, 0.64, 0.52, 0.34, 0.52][z] + ')';
  c.fillRect(0, 0, W, H);
}
function fondale(z, im) {
  const chiave = z + ':' + cv.width;
  let f = fondali[chiave];
  if (!f) {
    f = fondali[chiave] = document.createElement('canvas');
    f.width = cv.width;
    f.height = cv.height;
    const c = f.getContext('2d');
    c.scale(cv.width / W, cv.height / H);
    dipingiFondale(c, z, im);
  }
  return f;
}
function drawBG(tm) {
  if (state !== 'title' && LV[lvl].bonus && BONUS_BG.complete && BONUS_BG.naturalWidth) {
    const k = H / BONUS_BG.naturalHeight,
      w = BONUS_BG.naturalWidth * k;
    ctx.drawImage(BONUS_BG, (W - w) / 2, 0, w, H);
    ctx.fillStyle = 'rgba(4,8,22,.3)';
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (state !== 'title' && LV[lvl].segreto && GIARDINO_BG.complete && GIARDINO_BG.naturalWidth) {
    const k = H / GIARDINO_BG.naturalHeight,
      w = GIARDINO_BG.naturalWidth * k;
    ctx.drawImage(GIARDINO_BG, (W - w) / 2, 0, w, H);
    ctx.fillStyle = 'rgba(4,8,22,.12)';
    ctx.fillRect(0, 0, W, H);
    return;
  }
  // il mondo 6 ha due sfondi: la biblioteca e, dal sesto quadro, la cattedrale
  const z = state === 'title' ? 0 : zoneOf(lvl) === 5 && lvl % 10 >= 5 ? 6 : zoneOf(lvl),
    im = BG[z];
  if (im.complete && im.naturalWidth) {
    if (document.createElement) ctx.drawImage(fondale(z, im), 0, 0, W, H);
    else dipingiFondale(ctx, z, im);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#07122a');
    g.addColorStop(1, '#0b0820');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}
// ombra sotto i piedi: stacca personaggi e nemici dallo sfondo
function ombra(b) {
  ctx.fillStyle = 'rgba(0,0,0,.38)';
  ctx.beginPath();
  ctx.ellipse(b.x + b.w / 2, b.y + b.h + 1, b.w * 0.72, 4, 0, 0, 7);
  ctx.fill();
}
function drawPlat(x, y, w, z) {
  const im = IMG['pl' + (z + 1)],
    m = SP['pl' + (z + 1)];
  if (!im.complete || !im.naturalWidth) {
    ctx.fillStyle = '#5fe0ff';
    ctx.fillRect(x, y, w, 6);
    return;
  }
  const k = 0.62,
    dh = Math.round(m.th * k),
    cap = Math.round(m.tw * 0.14),
    cd = Math.round(cap * k);
  ctx.drawImage(im, 0, 0, cap, m.th, x - 4, y - 3, cd, dh);
  ctx.drawImage(im, m.tw - cap, 0, cap, m.th, x + w - cd + 4, y - 3, cd, dh);
  ctx.drawImage(im, cap, 0, m.tw - 2 * cap, m.th, x - 4 + cd, y - 3, w + 8 - 2 * cd, dh);
}
// Bagliore azzurro e freccette dove si passa da un lato all'altro.
function drawVarchi() {
  const t = performance.now() / 1000;
  const luce = (x, y, w, h, dx, dy, col = '#5fe0ff') => {
    ctx.fillStyle = col + '29';
    ctx.fillRect(x, y, w, h);
    const k = (t * 1.5) % 1,
      cx = x + w / 2 + dx * (k - 0.5) * 16,
      cy = y + h / 2 + dy * (k - 0.5) * 16;
    ctx.globalAlpha = 1 - Math.abs(k - 0.5);
    poly(col, [
      [cx + dx * 9, cy + dy * 9],
      [cx - dy * 8 - dx * 4, cy - dx * 8 - dy * 4],
      [cx + dy * 8 - dx * 4, cy + dx * 8 - dy * 4],
    ]);
    ctx.globalAlpha = 1;
  };
  (LV[lvl].buchi || []).forEach(([a, b]) => {
    luce(a * T, (nr - 1) * T, (b - a + 1) * T, T, 0, 1);
    luce(a * T, 0, (b - a + 1) * T, T, 0, 1);
  });
  const S = LV[lvl].salto;
  if (S) {
    luce(S.giu[0] * T, (nr - 1) * T, (S.giu[1] - S.giu[0] + 1) * T, T, 0, 1, '#ff6ad5');
    luce(S.su[0] * T, 0, (S.su[1] - S.su[0] + 1) * T, T, 0, 1, '#ff6ad5');
  }
  (LV[lvl].varchi || []).forEach(([a, b], k) => {
    for (const lato of [0, 1]) {
      const id = 2 * k + lato + 1,
        P = LV[lvl].portali,
        col = P ? ['#5fe0ff', '#ff6ad5'][P.findIndex((c) => c.includes(id))] : '#5fe0ff',
        x = lato ? W - T : 0;
      luce(x, a * T, T, (b - a + 1) * T, lato ? 1 : -1, 0, col);
      if (P) {
        ctx.fillStyle = col;
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(id), x + T / 2, a * T + 13);
        ctx.textAlign = 'left';
      }
    }
  });
}
// Scala mobile o scivolo del mondo: il disegno viene inclinato (e specchiato) perche' il suo percorso
// (tx,ty)-(bx,by) cada esattamente sulla rampa del gioco. Le verticali restano verticali.
// Scala mobile o scivolo del mondo: il disegno viene inclinato (e specchiato) perche' il suo percorso
// (tx,ty)-(bx,by) cada esattamente sulla rampa del gioco. Le verticali restano verticali.
const ALTEZZA_RAMPA = { scala: 0.66, scivolo: 0.72 };
function drawRampa(q, davanti) {
  if (q.tipo === 'pendio') return; // le siepi del giardino le disegna drawGiardino
  const t = performance.now() / 1000,
    key = q.tipo + (zoneOf(lvl) + 1) + (davanti ? 'f' : ''),
    a = SP[key],
    im = IMG[key];
  // l'altezza del disegno ha un tetto: sulle rampe lunghe non diventa enorme
  const sx = (q.xb - q.xt) / (a.bx - a.tx),
    sy = Math.min(Math.abs(sx), ALTEZZA_RAMPA[q.tipo]),
    k = (q.yb - q.yt - sy * (a.by - a.ty)) / (a.bx - a.tx);
  if (im.complete && im.naturalWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, Math.max(q.yt, q.yb) + 2);
    ctx.clip(); // niente sporge sotto il piano d'arrivo
    ctx.transform(sx, k, 0, sy, q.xt - sx * a.tx, q.yt - k * a.tx - sy * a.ty);
    ctx.drawImage(im, (Math.floor(t * 8) % a.cols) * a.cw, 0, a.cw, a.ch, 0, 0, a.cw, a.ch);
    ctx.restore();
  }
  if (davanti || q.tipo !== 'scala') return;
  // luci che salgono sui gradini, per far capire che la scala si muove
  const len = Math.hypot(q.xb - q.xt, q.yb - q.yt);
  for (let i = 0; i < 5; i++) {
    const u = 1 - ((i / 5 + (t * VEL_RAMPA.scala) / len) % 1),
      x = q.xt + (q.xb - q.xt) * u,
      y = q.yt + (q.yb - q.yt) * u;
    ctx.fillStyle = 'rgba(255,214,70,.85)';
    ctx.fillRect(x - 7, y, 14, 2);
  }
}
// I muri non cambiano mai durante il quadro: si dipingono una volta e poi si ricopiano.
let muri = null;
function dipingiMuri(c, blk) {
  for (let r = 0; r < nr; r++)
    for (let x = 0; x < COLS; x++)
      if (grid[r][x] === '#') {
        if (blk.complete && blk.naturalWidth) c.drawImage(blk, x * T - 1, r * T - 1, T + 2, T + 2);
        else {
          c.fillStyle = '#26335c';
          c.fillRect(x * T, r * T, T, T);
        }
      }
}
function drawMuri(blk) {
  if (!document.createElement || !blk.complete || !blk.naturalWidth) {
    dipingiMuri(ctx, blk);
    return;
  }
  if (!muri || muri.grid !== grid || muri.blk !== blk || muri.largo !== cv.width) {
    const t = document.createElement('canvas'),
      k = cv.width / W;
    t.width = cv.width;
    t.height = Math.round(nr * T * k);
    const c = t.getContext('2d');
    c.scale(k, k);
    dipingiMuri(c, blk);
    muri = { grid, blk, largo: cv.width, tela: t };
  }
  ctx.drawImage(muri.tela, 0, 0, W, nr * T);
}
function drawTiles() {
  if (LV[lvl].segreto) {
    drawGiardino();
    return;
  }
  const z = zoneOf(lvl),
    blk = IMG['blk' + (z + 1)];
  (LV[lvl].rampe || []).forEach((q) => drawRampa(q));
  drawMuri(blk);
  for (let r = Math.max(0, Math.floor(camY / T) - 1); r < Math.min(nr, Math.floor((camY + H) / T) + 2); r++) {
    let c = 0;
    while (c < COLS) {
      if (grid[r][c] !== '=' || casellaFriabile(r, c)) {
        c++;
        continue;
      }
      let c2 = c;
      while (c2 + 1 < COLS && grid[r][c2 + 1] === '=' && !casellaFriabile(r, c2 + 1)) c2++;
      drawPlat(c * T, r * T, (c2 - c + 1) * T, z);
      c = c2 + 1;
    }
  }
  drawPedane();
  if (wraps()) drawVarchi();
  if (LV[lvl].rain)
    CPS.forEach((row, i) => {
      const [, a, b] = cpPlat(i),
        x = ((a + b + 1) / 2) * T,
        y = row * T;
      ctx.fillStyle = '#cde';
      ctx.fillRect(x - 1, y - 30, 2, 30);
      ctx.fillStyle = i < cp ? '#3ccf7a' : '#ff8a5a';
      ctx.beginPath();
      ctx.moveTo(x + 1, y - 30);
      ctx.lineTo(x + 19, y - 24);
      ctx.lineTo(x + 1, y - 18);
      ctx.fill();
    });
  if (door) {
    const g = ctx.createLinearGradient(0, door.y, 0, door.y + door.h);
    g.addColorStop(0, '#ffe27a');
    g.addColorStop(1, '#ff9a3a');
    ctx.shadowColor = '#ffcc55';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#2a2140';
    ctx.fillRect(door.x - 3, door.y - 3, door.w + 6, door.h + 3);
    ctx.fillStyle = g;
    ctx.fillRect(door.x + 2, door.y + 2, door.w - 4, door.h - 2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#2a2140';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↑', door.x + door.w / 2, door.y + 24);
    ctx.textAlign = 'left';
  }
}
// Aspetto dei colpi nemici: uno per tipo di attacco, tutto disegnato a codice.
const WAVE_COL = ['#5fc8ff', '#ff8a2a', '#c78bff', '#6dffb0', '#ff5ad0', '#7fd0ff'];
function disc(x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
}
function poly(col, pts) {
  ctx.fillStyle = col;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fill();
}
// raggio: scia lunga dietro la testa (la testa e' il punto che colpisce)
function ray(len, w, col) {
  ctx.lineCap = 'round';
  for (const [lw, c, a] of [
    [w * 2.4, col, 0.35],
    [w, col, 1],
    [w * 0.4, '#fff', 1],
  ]) {
    ctx.globalAlpha = a;
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// fotogramma di bomba o disco centrato in (x, y); 'lato' e' quanto e' alto il primo fotogramma
function disegnaArma(key, f, x, y, lato, specchio) {
  const s = SP[key],
    im = IMG[key];
  if (!im.complete || !im.naturalWidth) return;
  const k = lato / s.refH;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(specchio ? -k : k, k);
  ctx.drawImage(im, (f % 4) * s.cw, Math.floor(f / 4) * s.ch, s.cw, s.ch, -s.cw / 2, -s.ch / 2, s.cw, s.ch);
  ctx.restore();
}
// la scia della sfera calda (arancione) e le fiamme di quella infuocata
function fiamme(e, x, y, B, tm) {
  const indietro = -Math.sign(e.vx) || 1,
    forte = e.calore === 2,
    lunga = forte ? 58 : 32;
  for (let i = forte ? 4 : 2; i >= 0; i--) {
    const dy = (i - (forte ? 2 : 1)) * 8,
      l = lunga * (0.65 + 0.35 * Math.abs(Math.sin(tm * 22 + i * 2.4)));
    poly(i % 2 ? '#ffd23a' : forte ? '#ff3b1a' : '#ff8a2a', [
      [x, y + dy - 9],
      [x + indietro * l, y + dy + Math.sin(tm * 30 + i) * 4],
      [x, y + dy + 9],
    ]);
  }
  disc(x, y, B / 2 + (forte ? 7 : 3) + Math.sin(tm * 25) * 2, forte ? 'rgba(255,110,20,.55)' : 'rgba(255,170,60,.35)');
}
const BOLT = {
  semaforo: (b, tm) => {
    ctx.fillStyle = '#20242c';
    ctx.fillRect(-8, -17, 16, 34);
    const acceso = Math.floor(tm * 10) % 3;
    ['#ff3b30', '#ffd23a', '#34d158'].forEach((c, i) => disc(0, -10 + i * 10, 4, i === acceso ? c : 'rgba(255,255,255,.18)'));
  },
  libro: (b, tm) => {
    ctx.rotate(Math.sin(tm * 9 + b.x) * 0.5);
    ctx.fillStyle = '#7a3b22';
    ctx.fillRect(-13, -9, 26, 18);
    ctx.fillStyle = '#f3e6c4';
    ctx.fillRect(-10, -6, 22, 4);
    ctx.fillStyle = '#e0b04a';
    ctx.fillRect(-13, -9, 4, 18);
  },
  pomodoro: () => {
    disc(0, 0, 7, '#e8392b');
    disc(-2, -2, 2, '#ff9a8a');
    ctx.fillStyle = '#3f9b3a';
    ctx.fillRect(-3, -9, 6, 3);
  },
  sole: () => {
    ctx.fillStyle = 'rgba(255,225,120,.45)';
    ctx.fillRect(-26, -6, 40, 12);
    ctx.fillStyle = '#fff6c0';
    ctx.fillRect(-14, -3, 26, 6);
  },
  vento: (b, tm) => {
    ctx.strokeStyle = 'rgba(220,240,255,.85)';
    ctx.lineWidth = 2.5;
    for (const y of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(Math.sin(tm * 12 + y) * 4, y, 9, -1, 1.4);
      ctx.stroke();
    }
  },
  // blocchi di dati del floppy
  dati: (b, tm) => {
    const s = 5 + Math.sin(tm * 20 + b.x) * 1.5;
    ctx.fillStyle = 'rgba(80,220,255,.4)';
    ctx.fillRect(-s - 3, -s - 3, 2 * s + 6, 2 * s + 6);
    ctx.fillStyle = '#d6fbff';
    ctx.fillRect(-s, -s, 2 * s, 2 * s);
  },
  // proiettile dei soldati: una scia gialla
  palla: (b) => {
    const d = Math.sign(b.vx);
    ctx.fillStyle = 'rgba(255,190,60,.5)';
    ctx.fillRect(d > 0 ? -16 : 2, -2, 14, 4);
    disc(0, 0, 3.5, '#ffe27a');
  },
  // fiamma: lingue che guizzano
  fire: (b, t) => {
    const f = Math.sin(t * 40 + b.x) * 3;
    poly('#ff4a1a', [
      [9, 0],
      [2, -9],
      [-16 - f, -5],
      [-8, 0],
      [-19 + f, 5],
      [2, 9],
    ]);
    disc(1, 0, 6, '#ff9a2a');
    disc(3, 0, 3, '#ffe9a0');
  },
  // onda d'urto: cresta seghettata rasoterra, del colore della zona
  wave: (b, t) => {
    const c = WAVE_COL[zoneOf(lvl)],
      h = 12 + Math.sin(t * 30 + b.x) * 3;
    poly(c, [
      [-14, 8],
      [-8, -h * 0.5],
      [-4, 2],
      [2, -h],
      [6, 0],
      [10, -h * 0.6],
      [13, 8],
    ]);
    poly('#fff', [
      [-4, 8],
      [1, -h * 0.45],
      [6, 8],
    ]);
  },
  laser: () => ray(30, 5, '#ffe14a'), // Vigile Capo
  eye: () => ray(20, 7, '#ff2a4a'), // Panopticon
  sky: () => {
    ray(44, 6, '#3ad8ff');
    disc(0, 0, 6, '#d8f8ff');
  }, // Satellite-X, dall'alto
  plasma: (b, t) => {
    disc(0, 0, 10 + Math.sin(t * 25 + b.x) * 1.5, 'rgba(255,70,220,.35)');
    disc(0, 0, 6, '#ff46dc');
    disc(0, 0, 3, '#fff');
  },
  torta: (b, t) => {
    ctx.rotate(Math.sin(t * 12 + b.x) * 0.3);
    disc(0, 0, 11, 'rgba(255,140,40,.3)');
    poly('#b5651d', [
      [-10, 0],
      [10, 0],
      [7, 6],
      [-7, 6],
    ]);
    poly('#f2b347', [
      [-11, 1],
      [-6, -5],
      [0, -7],
      [6, -5],
      [11, 1],
    ]);
    disc(-3, -2, 1.5, '#a3341c');
    disc(3, -2, 1.5, '#a3341c');
  },
  cubo: (b, t) => {
    ctx.rotate(t * 9);
    ctx.fillStyle = '#c9975c';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 2;
    ctx.strokeRect(-7, -7, 14, 14);
  },
  sasso: () => {
    disc(0, 0, 6, '#8a7a6a');
    disc(-2, -2, 2, '#b8aa98');
  },
  drone: (b, t) => {
    disc(0, 0, 6, '#2affb0');
    disc(0, 0, 3, '#eafff6');
    ctx.strokeStyle = '#2affb0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9, t * 12, t * 12 + 3);
    ctx.stroke();
  },
  rocket: (b, t) => {
    poly('#ffb02a', [
      [-9, -3],
      [-18 - Math.sin(t * 50) * 3, 0],
      [-9, 3],
    ]);
    poly('#c8d0e0', [
      [-9, -5],
      [5, -5],
      [12, 0],
      [5, 5],
      [-9, 5],
    ]);
    poly('#ff4a4a', [
      [-9, -5],
      [-13, -9],
      [-4, -5],
    ]);
    poly('#ff4a4a', [
      [-9, 5],
      [-13, 9],
      [-4, 5],
    ]);
    poly('#ff4a4a', [
      [5, -5],
      [12, 0],
      [5, 5],
    ]);
  },
  // blocchi di pixel che sfarfallano
  glitch: (b, t) => {
    const k = Math.floor(t * 16 + b.x) % 3;
    ctx.fillStyle = ['#ff2ad0', '#2affff', '#fff'][k];
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = ['#2affff', '#fff', '#ff2ad0'][k];
    ctx.fillRect(-10 + k * 4, -3, 8, 4);
    ctx.fillRect(2 - k * 3, 3, 9, 3);
  },
  bomb: (b, t) => {
    ctx.rotate(t * 6);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      poly('#b070ff', [
        [-3, -6],
        [0, -12],
        [3, -6],
      ]);
    }
    disc(0, 0, 7, '#3a1a5a');
    disc(0, 0, 3, Math.floor(t * 8) % 2 ? '#ff5a5a' : '#ffd23a');
  },
  // tre archi: la sferzata della chela di Forgia-9
  slash: () => {
    ctx.lineCap = 'round';
    for (const [r, w, c] of [
      [20, 5, '#ffb02a'],
      [13, 4, '#ffe9a0'],
      [7, 3, '#fff'],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(-6, 0, r, -1.1, 1.1);
      ctx.stroke();
    }
  },
  gear: (b, t) => {
    ctx.rotate(t * 10);
    ctx.fillStyle = '#b8c4d8';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -2.5, 18, 5);
    }
    disc(0, 0, 6, '#b8c4d8');
    disc(0, 0, 2.5, '#3a4458');
  },
};
// Questi puntano nella direzione del movimento; gli altri restano dritti o girano da soli.
const AIMED = { slash: 1, fire: 1, laser: 1, eye: 1, sky: 1, rocket: 1 };
function drawBolt(b, tm) {
  ctx.save();
  ctx.translate(b.x, b.y);
  if (AIMED[b.k]) ctx.rotate(Math.atan2(b.vy, b.vx));
  BOLT[b.k](b, tm);
  ctx.restore();
}
// Tutti i piatti nella stessa scala: la cella dello sprite alta 32 px.
function drawFood(it) {
  const key = it.f < 5 ? 'food1' : 'food2',
    m = SP[key];
  spr(key, it.f % 5, it.x + 9, it.y + 20, (32 * m.refH) / m.ch);
}
// Principe oscuro: fogli a 3 righe (corsa, salto, fermo e spari), tutti nella scala della corsa.
function drawOscuro(p, cx, fy, flip) {
  const base = p.idx ? 'dsal' : 'dadam';
  const [s, f] =
    state === 'clear' || state === 'win'
      ? [2, 1]
      : p.sa > 0
        ? [3, 5]
        : !p.ground
          ? [2, p.vy < 0 ? 2 : 4]
          : Math.abs(p.vx) > 1
            ? [1, Math.floor(p.anim) % 8]
            : [3, 1];
  spr(base + s, f, cx, fy, (46 * SP[base + s].refH) / SP[base + '1'].refH, flip);
}
// cuore: riempimento 0, 0.5 (mezzo) o 1
function cuore(x, y, r, pieno, col, vuoto) {
  const forma = () => {
    ctx.beginPath();
    ctx.moveTo(x, y + r);
    ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r);
  };
  forma();
  ctx.fillStyle = vuoto;
  ctx.fill();
  if (pieno > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - r * 1.5, y - r * 1.5, r * 3 * (pieno >= 1 ? 1 : 0.5), r * 3);
    ctx.clip();
    forma();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
}
function drawCuoreOscuro(it, tm) {
  const x = it.x + 9,
    y = it.y + 8;
  disc(x, y, 15 + Math.sin(tm * 6) * 2, 'rgba(150,70,255,.35)');
  cuore(x, y, 11, 1, '#140820', '#140820');
  ctx.strokeStyle = '#c08bff';
  ctx.lineWidth = 2;
  ctx.stroke();
}
// La principessa Humanity, libera per la durata del bonus stage.
function drawHum(p, tm, cx, fy, flip) {
  const fr =
    state === 'clear' || state === 'win'
      ? 11
      : p.sa > 0
        ? p.sa > 0.18
          ? 8
          : 9
        : !p.ground
          ? p.vy < 0
            ? 6
            : 7
          : Math.abs(p.vx) > 1
            ? [2, 3, 4][Math.floor(p.anim) % 3]
            : Math.floor(tm * 1.6) % 7 === 0
              ? 1
              : 0;
  spr('hum', fr, cx, fy, 52, flip);
}
// fendente della lancia: una lama di luce
function drawLance(s) {
  const d = Math.sign(s.vx);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(d, 1);
  ctx.globalAlpha = Math.min(1, s.life * 5);
  poly('rgba(60,230,255,.45)', [
    [26, 0],
    [2, -18],
    [-30, -5],
    [-12, 0],
    [-30, 5],
    [2, 18],
  ]);
  poly('#3ae0ff', [
    [24, 0],
    [0, -11],
    [-16, 0],
    [0, 11],
  ]);
  poly('#eaffff', [
    [20, 0],
    [2, -4],
    [-8, 0],
    [2, 4],
  ]);
  ctx.restore();
}
function drawPlayer(p, tm) {
  if (p.out) return;
  if (p.inv > 0 && Math.floor(tm * 14) % 2) return;
  const key = p.idx ? 'salomon' : 'adam',
    cx = p.x + p.w / 2,
    fy = p.y + p.h,
    f = p.face < 0;
  if (p.ground) ombra(p);
  let fr = 0,
    run = false;
  if (state === 'clear' || state === 'win') fr = 11;
  else if (p.sa > 0) fr = 9;
  else if (!p.ground) fr = p.vy < 0 ? 6 : 7;
  else if (Math.abs(p.vx) > 1) {
    run = true;
    fr = Math.floor(p.anim) % 8;
  } else fr = Math.floor(tm * 1.6) % 7 === 0 ? 1 : 0;
  if (p.inv > 0) {
    ctx.globalAlpha = 0.5;
    spr(sfere(p), 0, cx, fy + 8, 64, 0, 0, 32);
    ctx.globalAlpha = 1;
  }
  if (p.hum) drawHum(p, tm, cx, fy + 1, f);
  else if (p.dark) drawOscuro(p, cx, fy + 1, f);
  else spr(run ? key + 'run' : key, fr, cx, fy + 1, 46, f);
  if (p.sjT > 0 || p.sbT > 0) {
    ctx.strokeStyle = p.sjT > 0 ? '#7cf' : '#fa5';
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, p.y + 14, 24, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (p.imT > 0 && (p.imT > 3 || Math.floor(tm * 10) % 2)) {
    const g = ctx.createRadialGradient(cx, p.y + 14, 6, cx, p.y + 14, 30 + Math.sin(tm * 8) * 3);
    g.addColorStop(0, 'rgba(255,230,120,0)');
    g.addColorStop(1, 'rgba(255,215,80,.55)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, p.y + 14, 34, 0, 7);
    ctx.fill();
  }
}
// Boss: posa della mossa in corso, altrimenti animazione di moto o posa ferma (tabella BOSSES).
function drawBoss(e, tm, cx, fy, flip) {
  const a = bossArt(),
    moving = Math.abs(e.vx) > 1 || (!a.fermo && a.key === 'pan') || (a.key === 'aid' && (e.form || 0) !== 1);
  let [s, f] = a.acts[e.act] || (moving ? a.walk[Math.floor(tm * (a.key === 'aid' ? 3 : 9)) % a.walk.length] : a.idle);
  if (e.flash > 0.15) [s, f] = a.hit; // travolto da una sfera o da una bomba
  if (e.flash > 0 && e.flash <= 0.15) ctx.globalAlpha = 0.65; // colpo normale: lampeggio leggero
  spr(bossSheet(e, s), f, cx, fy, a.th, flip);
  ctx.globalAlpha = 1;
}
// Adam spara sfere azzurre, Salomon rosse.
const sfere = (p) => (p && p.idx ? 'fxr' : 'fx');
function drawBot(e, tm) {
  const D = sprDef(e),
    cx = e.x + e.w / 2,
    fy = e.y + e.h + 1,
    f = e.dir < 0,
    z = zoneOf(lvl);
  if (e.st === 'ball' || e.st === 'roll' || e.st === 'held') {
    const B = 38,
      bx = cx + (e.st === 'ball' && e.ballT < 2 ? Math.sin(tm * 40) * 2 : 0),
      by = e.y + e.h / 2,
      warn = e.ballT < 2 && e.st !== 'roll';
    if (e.st === 'roll' && e.calore) fiamme(e, bx, by, B, tm);
    ctx.globalAlpha = warn && Math.floor(tm * 10) % 2 ? 0.55 : 1;
    if (e.oscura) disegnaArma('mano', 8 + (Math.floor(tm * 10) % 4), bx, by, (B * 1.15 * SP.mano.refH) / SP.mano.boomH);
    if (e.st === 'roll' && e.calore) disc(bx, by, B / 2 - 4, e.calore === 2 ? 'rgba(255,90,0,.6)' : 'rgba(255,165,40,.35)');
    else spr(sfere(e.owner), 0, bx, by + B / 2, B, 0, e.st === 'roll' ? tm * 9 * Math.sign(e.vx) : tm * 1.5, B / 2);
    ctx.globalAlpha = 1;
    if (e.st !== 'roll') {
      ctx.lineWidth = 3;
      ctx.strokeStyle = warn ? '#ff5a5a' : '#8fe';
      ctx.beginPath();
      ctx.arc(bx, by, B / 2 + 4, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.max(0, e.ballT)) / 7);
      ctx.stroke();
    }
    return;
  }
  let fr = 0;
  if (e.vicino) {
    drawVicino(e, tm, cx, fy, f);
    return;
  }
  if (e.t === 'boss') {
    drawBoss(e, tm, cx, fy, f);
    return;
  } else if (e.t === 'c' && zoneOf(lvl) === 5) fr = quadroPapero(e, tm);
  else if (e.t === 'c')
    fr =
      e.flash > 0
        ? 5
        : e.act === 'stun'
          ? 6
          : e.act === 'slam' || e.act === 'wind' || e.act === 'jump' || (e.act === 'charge' && zoneOf(lvl) === 4)
            ? 2
            : e.act === 'laser' || e.act === 'ingranaggi' || e.act === 'semafori'
              ? 4
              : Math.floor(tm * 3 + e.t0) % 2;
  else if (NUOVI[e.t]) fr = quadroNuovo(e, tm);
  else if (e.flash > 0) fr = D.hit;
  else if (
    (e.sf > 0 || e.dv > 0 || e.pull || e.act === 'flame' || e.act === 'alarm' || e.act === 'dash' || (e.t === 'p' && !e.hang && !e.ground)) &&
    D.atk != null
  )
    fr = D.atk;
  else if (e.act === 'lancia') fr = D.lancia;
  else if (
    D.wind != null &&
    (e.act === 'wind' || e.act === 'mira' || e.act === 'blink' || (['n', 'k'].includes(e.t) && e.cd < 0.5 && e.cd > 0) || inMira(e))
  )
    fr = D.wind;
  else if (D.air != null && !e.ground) fr = e.t === 'j' && LV[lvl].zombie && e.vy > 0 ? 2 : D.air;
  else fr = D.walk && !(SOLDATI[e.t] && !e.vx) ? D.walk[Math.floor(tm * 8 + e.t0) % D.walk.length] : D.idle;
  const bob =
    e.t === 'd' || e.t === 'y' || e.t === 'v'
      ? Math.sin(tm * 6 + e.t0) * 2
      : (e.t === 'p' || e.t === 'a') && Math.abs(e.vx) > 1
        ? Math.abs(Math.sin(tm * 10 + e.t0)) * 1.5
        : 0;
  const tint = LV[lvl].zombie && z === 4 ? 'hue-rotate(250deg) saturate(1.4)' : null;
  if (tint) ctx.filter = tint;
  const armato = e.corazza > 0 && !LV[lvl].zombie && ARMATURE[e.t];
  if (armato) {
    const A = armato,
      mira = A.mira != null && (e.act === 'mira' || e.act === 'lancia'),
      spara = A.spara != null && e.sf > 0;
    fr = (e.corazza === CORAZZA ? 0 : 4) + (mira ? A.mira : spara ? A.spara : e.vx ? Math.floor(tm * (A.passi > 2 ? 8 : 5) + e.t0) % A.passi : 0);
  }
  const th = e.t === 'c' ? 120 : D.th,
    key = armato ? armato.k : e.t === 'c' ? MK[z] : D.k;
  if (e.ground && !NUOVI[e.t]) ombra(e); // i sei nuovi l'ombra ce l'hanno gia' nel disegno
  if (e.t === 'l' && e.act === 'mira') {
    ctx.strokeStyle = Math.floor(tm * 12) % 2 ? 'rgba(255,60,60,.85)' : 'rgba(255,60,60,.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + e.dir * 20, fy - 25);
    ctx.lineTo(cx + e.dir * W, fy - 25);
    ctx.stroke();
  }
  if (e.stordito > 0)
    for (let i = 0; i < 3; i++) {
      const a = tm * 6 + i * 2.1,
        x = cx + Math.cos(a) * 13,
        y = e.y - 4 + Math.sin(a) * 4;
      poly('#ffe27a', [
        [x, y - 5],
        [x + 2, y - 1],
        [x + 5, y],
        [x + 2, y + 1],
        [x, y + 5],
        [x - 2, y + 1],
        [x - 5, y],
        [x - 2, y - 1],
      ]);
    }
  if (e.t === 'p' && e.hang) spr(key, fr, cx, fy, th, f, Math.PI, th / 2);
  else spr(key, fr, cx, fy - bob, th, f);
  if (inMira(e)) {
    // sta per sparare: punto esclamativo che lampeggia
    const y = e.y - 14;
    ctx.fillStyle = Math.floor(tm * 12) % 2 ? '#ff3b30' : '#ffd23a';
    ctx.fillRect(cx - 3, y - 12, 6, 11);
    ctx.fillRect(cx - 3, y + 1, 6, 5);
  }
  ctx.filter = 'none';
  if (e.ch > 0) {
    ctx.globalAlpha = 0.2 + e.ch * 0.15;
    spr(sfere(e.chi), 0, cx, e.y + e.h + 6, 40, 0, 0, 20);
    ctx.globalAlpha = 1;
  }
}
function drawHUD() {
  ctx.fillStyle = 'rgba(2,6,18,.72)';
  ctx.fillRect(0, 0, W, 32);
  ctx.font = 'bold 16px monospace';
  ctx.textBaseline = 'middle';
  players.forEach((p, i) => {
    const x = i ? W - 250 : 12;
    ctx.fillStyle = PCOL[i].body;
    ctx.fillText(PCOL[i].name, x, 16);
    ctx.fillStyle = '#fff';
    ctx.fillText(String(p.score).padStart(7, '0'), x + 80, 16);
    for (let k = 0; k < Math.max(3, Math.ceil(p.hp / 2)); k++)
      cuore(x + 166 + k * 16, 15, 7, (p.hp - k * 2) / 2, p.dark ? '#a050ff' : '#ff5a7a', '#3a2740');
  });
  players.forEach((p, i) => {
    if (p.out) return;
    const x = i ? W - 250 : 12,
      a = [];
    if (p.oneT > 0) a.push('1 COLPO ' + Math.ceil(p.oneT));
    if (p.sjT > 0) a.push('SALTO ' + Math.ceil(p.sjT));
    if (p.sbT > 0) a.push('PALLA ' + Math.ceil(p.sbT));
    if (p.imT > 0) a.push('IMMORTALE ' + Math.ceil(p.imT));
    if (p.armaT > 0 && p.arma) a.push('ARMA+ ' + Math.ceil(p.armaT));
    if (!p.arma) a.push('BOMBE ' + p.bombs);
    if (a.length) {
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = 'rgba(2,6,18,.7)';
      ctx.fillRect(x - 4, 33, a.join('  ').length * 7.4 + 8, 16);
      ctx.fillStyle = '#ffe9a0';
      ctx.fillText(a.join('  '), x, 41);
      ctx.font = 'bold 16px monospace';
    }
  });
  ctx.fillStyle = '#8fe';
  ctx.textAlign = 'center';
  ctx.fillText('QUADRO ' + lab(lvl) + (LV[lvl].boss ? ' · BOSS' : LV[lvl].mini ? ' · MINI-BOSS' : ''), W / 2, 16);
  if (LV[lvl].rain) {
    ctx.fillStyle = '#ffb27a';
    ctx.fillText('ONDATA ' + Math.min(4, Math.ceil(rainN / 5)) + '/4 · SALI ALLA PORTA', W / 2, 68);
  }
  ctx.textAlign = 'left';
  const b = enemies.find((e) => e.t === 'boss' || e.t === 'vic');
  if (b) {
    ctx.fillStyle = '#300';
    ctx.fillRect(W / 2 - 150, H - 28, 300, 10);
    ctx.fillStyle = '#f33';
    ctx.fillRect(W / 2 - 150, H - 28, (300 * Math.max(0, b.hp)) / b.maxHp, 10);
  }
}
// Principessa in gabbia: un disegno ogni due secondi (9, 7, 5, 3, 1) e l'ultimo per il game over.
// La cifra del display e' scritta sopra quella disegnata, cosi' compaiono anche i numeri pari.
function drawCage(n) {
  const fy = 546,
    th = 450,
    y = fy - th * 0.879;
  spr('cont', n > 0 ? Math.min(4, Math.max(0, Math.floor((9 - n) / 2))) : 5, W / 2, fy, th);
  ctx.fillStyle = '#1b0508';
  ctx.fillRect(W / 2 - 30, y - 17, 60, 34);
  center(String(n), y + 11, 32, '#ff4a3a');
}
// Cartello di inizio del bonus stage.
const POTERI = {
  sj: ['SUPER SALTO', "Salti piu' in alto per 15 secondi", '#6fe8ff'],
  sb: ['SUPER SFERE', 'Colpi grandi e lunghi per 15 secondi', '#5aa8ff'],
  bm: ['ARMA POTENZIATA', 'La tua arma è più forte', '#ff8a3a'],
  im: ['SCUDO', 'Sei invincibile per 20 secondi', '#ffd23a'],
  mr: ['UN COLPO SOLO', 'Basta un colpo a robot per 12 secondi', '#ffb02a'],
  zp: ['FULMINE', 'Spazza via tutti i robot sullo schermo', '#8fd8ff'],
  life: ['CUORE', "Un cuore in piu'", '#ff6a8a'],
  dk: ['PRINCIPE OSCURO', "Sfere nere di oscurita' finche' resisti", '#c58bff'],
};
function drawAnnuncio(tm) {
  const a = fx.find((f) => f.k === 'ann');
  if (!a || state !== 'play') return;
  const [nome, cosa, col] = POTERI[a.t],
    eta = 1.8 - a.life,
    k = Math.min(1, eta / 0.18),
    th = 120 * (k < 1 ? k * 1.15 : 1),
    cy = 140;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a.life / 0.35);
  ctx.fillStyle = 'rgba(2,6,18,.6)';
  ctx.fillRect(W / 2 - 210, cy - 74, 420, 200);
  if (a.t === 'dk') {
    ctx.save();
    ctx.translate(W / 2, cy);
    ctx.scale(th / 30, th / 30);
    drawCuoreOscuro({ x: -9, y: -9 }, tm);
    ctx.restore();
  } else if (a.t === 'zp' || a.t === 'mr') spr('fx', a.t === 'zp' ? 5 : 6, W / 2, cy + th * 0.54, th);
  else spr('ico', { sj: 0, sb: 1, bm: 2, im: 3, life: 4 }[a.t], W / 2, cy + th * 0.54, th);
  center(nome, cy + 84, 32, col);
  const chiP = players.find((q) => q.idx === a.chi) || players[0];
  center(
    (players.length > 1 ? PCOL[a.chi].name + ': ' : '') +
      (a.t === 'bm'
        ? !chiP.arma
          ? 'Tre bombe in più (tasto ' + (chiP.idx && players.length > 1 ? 'G' : 'C') + ')'
          : chiP.idx
            ? 'Disco più grande e più lontano'
            : 'Esplosione più grande'
        : cosa),
    cy + 112,
    16,
    '#fff',
  );
  ctx.restore();
}
function drawMulti() {
  const m = fx.find((f) => f.k === 'multi');
  if (!m || (state !== 'play' && state !== 'clear')) return;
  const [nome, col] = multiDi(m.n),
    k = Math.min(1, (1.8 - m.life) / 0.15),
    size = Math.round((44 + 6 * Math.min(m.n, 5)) * (1.6 - 0.6 * k));
  ctx.save();
  ctx.globalAlpha = Math.min(1, m.life / 0.35);
  ctx.font = 'bold ' + size + 'px monospace';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#0a0618';
  ctx.strokeText(nome, W / 2, 330);
  ctx.fillStyle = col;
  ctx.fillText(nome, W / 2, 330);
  center('x' + m.n, 368, 24, '#fff');
  ctx.restore();
}
function drawBonusLabel() {
  ctx.fillStyle = 'rgba(30,10,50,.85)';
  ctx.fillRect(130, 210, W - 260, 130);
  ctx.strokeStyle = '#ffd23a';
  ctx.lineWidth = 5;
  ctx.strokeRect(130, 210, W - 260, 130);
  center('BONUS STAGE', 272, 56, '#ffd23a');
  center('Humanity ha forzato la gabbia!', 301, 20, '#5fe0ff');
  center('Elimina tutti i robot per avere tutti i poteri!', 327, 16, '#fff');
}
function center(s, y, size, col) {
  ctx.font = 'bold ' + size + 'px monospace';
  ctx.fillStyle = col || '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(s, W / 2, y);
  ctx.textAlign = 'left';
}
function draw(tm) {
  ctx.save();
  if (shake > 0) ctx.translate(rnd(-3, 3), rnd(-3, 3));
  drawBG(tm);
  if (state === 'storia') {
    drawStoria(tm);
    ctx.restore();
    return;
  }
  if (state === 'title') {
    drawMenu();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(0, -Math.round(camY));
  drawTiles();
  items.forEach((it) => {
    if (it.life < 2 && Math.floor(tm * 10) % 2) return;
    if (it.t === 'food') {
      drawFood(it);
      return;
    }
    if (it.t === 'dk') {
      drawCuoreOscuro(it, tm);
      return;
    }
    if (it.t === 'let') {
      drawLettera(it, tm);
      return;
    }
    it.t === 'zp' || it.t === 'mr' || it.t === 'pg'
      ? spr('fx', { zp: 5, mr: 6, pg: 7 }[it.t], it.x + 9, it.y + 24, 28)
      : spr('ico', { sj: 0, sb: 1, bm: 2, im: 3, life: 4 }[it.t], it.x + 9, it.y + 24, 28);
  });
  drawTp(tm);
  bombsL.forEach((b) =>
    disegnaArma('bomba', b.ground ? 4 + Math.min(3, Math.floor((b.t / 1.3) * 4)) : Math.floor(b.t * 12) % 4, b.x + 8, b.y + 4, 28),
  );
  // chi sta sulla rampa passa dietro il corrimano, tutti gli altri davanti
  const disegna = (sopra) => {
    enemies.forEach((e) => {
      if (!e.rampa === !sopra) drawBot(e, tm);
    });
    players.forEach((p) => {
      if (!p.rampa === !sopra) drawPlayer(p, tm);
    });
  };
  disegna(true);
  (LV[lvl].rampe || []).forEach((q) => drawRampa(q, true));
  disegna(false);
  shots.forEach((s) =>
    s.disco
      ? disegnaArma('disco', (s.torna ? 0 : 4) + (Math.floor(tm * 16) % 4), s.x, s.y, s.grande ? 44 : 30, s.vx < 0 && !s.torna)
      : s.lance
        ? drawLance(s)
        : s.dark
          ? disegnaArma('mano', Math.floor(tm * 14) % 4, s.x, s.y, s.big ? 40 : 28, s.vx < 0)
          : spr(sfere(s.o), 3, s.x, s.y + (s.big ? 16 : 11), s.big ? 46 : 30, s.vx < 0),
  );
  bolts.forEach((b) => {
    if (BOLT[b.k]) {
      drawBolt(b, tm);
      return;
    }
    const rt = Math.atan2(b.vy, Math.abs(b.vx)) * (b.vx < 0 ? -1 : 1);
    if (b.slime) spr('slime', 0, b.x, b.y + 7, 14, b.vx < 0, rt, 7);
    else spr('fx', 4, b.x, b.y + 9, 24, b.vx < 0, rt, 9);
  });
  fx.forEach((f) => {
    if (f.k === 'ann' || f.k === 'multi') return;
    if (f.k === 'pezzi') {
      spr(f.key, 8 + Math.min(3, Math.floor((1 - f.life / f.l0) * 4)), f.x, f.y, f.th);
      return;
    }
    if (f.k === 'boom') {
      const s = SP[f.key];
      disegnaArma(f.key, (f.base || 8) + Math.min(3, Math.floor((1 - f.life / f.l0) * 4)), f.x, f.y, (f.th * s.refH) / s.boomH);
      return;
    }
    if (f.k === 'spr') {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      if (f.tint) ctx.filter = f.tint;
      spr(f.key, f.f, f.x, f.y, f.th, f.face, f.rot, f.th * 0.5);
      ctx.filter = 'none';
      ctx.globalAlpha = 1;
    } else if (f.k === 'burst') {
      const a = 1 - f.life / f.l0;
      ctx.globalAlpha = 1 - a * a;
      spr('fx', 9, f.x, f.y + f.th * (0.25 + a * 0.2), f.th * (0.6 + a * 0.9));
      ctx.globalAlpha = 1;
    } else if (f.k === 'p') {
      ctx.fillStyle = f.col;
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.fillRect(f.x, f.y, 4, 4);
      ctx.globalAlpha = 1;
    } else {
      ctx.font = 'bold 14px monospace';
      ctx.fillStyle = f.col;
      ctx.fillText(f.s, f.x, f.y);
    }
  });
  ctx.restore();
  drawHUD();
  drawModoHUD();
  drawLettere();
  drawAnnuncio(tm);
  drawMulti();
  if (bonus && state === 'play') {
    if (bonus.intro > 0) {
      const k = 1 - bonus.intro / 1.4,
        th = 20 + 190 * k;
      spr('portal', 0, bonus.px, bonus.py - camY + th / 2, th, 0, tm * 6, th / 2);
      center('BONUS STAGE', 130, 44, '#ffd23a');
    } else if (bonus.fine > 0) drawFineBonus();
    else if (bonus.t > 27.5) drawBonusLabel();
    else center('BONUS STAGE · ' + Math.ceil(bonus.t), 58, 26, '#ffd23a');
  }
  if (introT > 0 && state === 'play') {
    ctx.globalAlpha = Math.min(1, introT);
    if (lvl % 10 === 0) center('ZONA ' + (zoneOf(lvl) + 1) + ' · ' + ZN[zoneOf(lvl)].n.toUpperCase(), H / 2 - 70, 22, '#ffd23a');
    center(lab(lvl) + '  ' + LV[lvl].name, H / 2 - 20, 32, '#5fe0ff');
    center(LV[lvl].hint || 'Intrappola, raccogli e lancia le sfere', H / 2 + 20, 18, '#cde');
    ctx.globalAlpha = 1;
  }
  if (state === 'clear') center('QUADRO COMPLETATO!', H / 2, 40, '#ffd23a');
  if (state === 'frag') {
    ctx.fillStyle = 'rgba(0,10,30,.72)';
    ctx.fillRect(0, 0, W, H);
    const z = zoneOf(lvl);
    center('ZONA ' + (z + 1) + ' COMPLETATA', H / 2 - 90, 34, '#5fe0ff');
    center(ZN[z].n, H / 2 - 56, 20, '#cde');
    center('FRAMMENTO RECUPERATO:', H / 2 - 8, 22, '#fff');
    center(ZN[z].f.toUpperCase(), H / 2 + 34, 44, '#ffd23a');
    spr('princess', 0, W / 2, H - 20, 150 + 22 * z);
    drawTempoMondo(H / 2 + 66);
  }
  if (state === 'over') {
    ctx.fillStyle = 'rgba(0,0,0,.75)';
    ctx.fillRect(0, 0, W, H);
    drawCage(0);
    center(puoContinuare() ? 'A.I.D.A. ha vinto... per ora. Premi INVIO' : 'Gettoni finiti! Premi INVIO', 585, 18, '#cde');
    drawTempi(40);
  }
  if (state === 'win') {
    ctx.fillStyle = 'rgba(0,10,30,.75)';
    ctx.fillRect(0, 0, W, H);
    center('FINE', H / 2 - 70, 46, '#5fe0ff');
    center('La principessa HUMANITY è libera.', H / 2 - 20, 22, '#fff');
    center('Grazie, Adam e Salomon!', H / 2 + 14, 20, '#ffd23a');
    center('Punteggio: ' + players.map((p) => PCOL[p.idx].name + ' ' + p.score).join('   '), H / 2 + 60, 16, '#cde');
    drawTempi(H / 2 + 90);
    if (modo === 'coin') center('Gettoni avanzati: ' + gettoni, H / 2 + 84, 18, '#ffd23a');
    center('INVIO per ricominciare', H / 2 + 216, 16, '#8aa');
    spr('princess', 0, 100, 440, 230);
  }
  if (state === 'play' && players.length && players.every((p) => p.out)) {
    ctx.fillStyle = 'rgba(0,0,0,.75)';
    ctx.fillRect(0, 0, W, H);
    drawCage(Math.ceil(Math.max(0, ...players.map((p) => p.cont || 0))));
    center(
      (nPl === 1
        ? 'Premi 1 per continuare'
        : players
            .filter((p) => p.cont > 0)
            .map((p) => PCOL[p.idx].name + ': premi ' + (p.idx + 1))
            .join('     ')) + (modo === 'coin' ? '  ·  gettoni ' + gettoni : ''),
      582,
      20,
      '#9fd',
    );
  } else if (state === 'play')
    players.forEach((p) => {
      if (p.out && p.cont > 0)
        center(PCOL[p.idx].name + ': premi ' + (p.idx + 1) + ' per continuare (' + Math.ceil(p.cont) + ')', 60 + p.idx * 24, 18, '#ffd23a');
    });
  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(0, 0, W, H);
    center('PAUSA', H / 2, 54, '#fff');
    center('ESC = menù', H / 2 + 68, 16, '#8aa');
    center('P = riprendi · M = suono ' + (muted ? 'spento' : 'acceso') + ' · N = musica ' + (musicOn ? 'accesa' : 'spenta'), H / 2 + 40, 18, '#9fd');
  }
  ctx.restore();
}
