'use strict';
// HUMANITY 404 — pedane speciali: nastro (trascina), molla (lancia in alto), friabile (si sbriciola e poi ritorna).
// Le caselle restano normali piattaforme: qui si ricorda solo cosa hanno di speciale.
let pedane = [];
const NASTRO_V = 125,
  MOLLA_V = 820;
// Ascensore: una piattaforma che va su e giu' tra due righe. Per i corpi vale come una rampa piatta (vedi moveBody).
const ASC_VEL = 55,
  ASC_SOSTA = 1.5;
let ascensori = [];
function preparaPedane(L) {
  pedane = [];
  const A = L.ascensore;
  ascensori = A
    ? [
        {
          tipo: 'ascensore',
          xt: A.a * T,
          xb: (A.b + 1) * T,
          yt: A.basso * T,
          yb: A.basso * T,
          alto: A.alto * T,
          basso: A.basso * T,
          verso: -1,
          sosta: ASC_SOSTA,
        },
      ]
    : [];
  if (L.pedane) {
    pedane = L.pedane.map((q) => Object.assign({ t: q.tipo === 'molla' ? 0 : null, via: 0 }, q));
    viaDaiMuri();
    return;
  } // le torri le hanno scritte a mano
  const n = LV.indexOf(L);
  if (n < 1 || L.boss || L.mini || L.rain || L.bonus || L.segreto) return; // il primo quadro resta semplice
  const capi = (L.rampe || []).flatMap((q) => [q.yt / T, q.yb / T]); // dove arrivano le rampe non si tocca nulla
  const adatte = L.plat.filter(([r, a, b]) => b - a >= 2 && !(L.zombie && r === 15) && !capi.includes(r) && grid[r][a] === '=' && grid[r][b] === '=');
  // uno solo per quadro, cosi' si nota: i tre tipi a rotazione
  const scelte = [['nastro', 'friabile', 'molla'][n % 3]],
    libere = adatte.slice().sort((p, s) => s[0] - p[0]);
  for (const tipo of scelte) {
    const i = tipo === 'molla' ? 0 : Math.floor(n / 3 + (tipo === 'nastro' ? 1 : 2)) % Math.max(1, libere.length),
      [s] = libere.splice(Math.min(i, libere.length - 1), 1);
    if (!s) continue;
    const [r, a, b] = s,
      c = Math.floor((a + b) / 2);
    if (tipo === 'molla' && r < 8) continue; // sotto il soffitto non lancia
    if (tipo === 'molla') pedane.push({ tipo, r, a: c, b: c + 1, t: 0 });
    else if (tipo === 'nastro') pedane.push({ tipo, r, a, b, dir: Math.floor(n / 3) % 2 ? 1 : -1 });
    else pedane.push({ tipo, r, a, b, t: null, via: 0 });
  }
  if (L.zombie) pedane.push({ tipo: 'friabile', r: 15, a: 9, b: 15, t: null, via: 0 }); // il tetto della casetta
  viaDaiMuri();
}
// un nastro non spinge mai contro un muro: se finisce li', gira al contrario
function viaDaiMuri() {
  for (const q of pedane) {
    if (q.tipo !== 'nastro') continue;
    const chiuso = (d) => grid[q.r][d > 0 ? q.b + 1 : q.a - 1] === '#';
    if (chiuso(q.dir) && !chiuso(-q.dir)) q.dir = -q.dir;
  }
}
// il nastro prende anche chi ci tocca con un piede solo: cosi' ti porta fino a buttarti giu', senza lasciarti sul bordo
function nastroSotto(b) {
  const r = Math.round((b.y + b.h) / T);
  return pedane.find((q) => q.tipo === 'nastro' && q.r === r && b.x + (b.w || 0) > q.a * T && b.x < (q.b + 1) * T);
}
// la pedana speciale sotto i piedi (la molla solo se ci si sta sopra col centro del corpo)
function pedanaSotto(b) {
  const r = Math.round((b.y + b.h) / T),
    cx = b.x + b.w / 2;
  return pedane.find((q) => q.r === r && !q.via && cx >= q.a * T && cx < (q.b + 1) * T);
}
function pedaneStep(dt) {
  for (const q of ascensori) {
    if (q.sosta > 0) {
      q.sosta -= dt;
      continue;
    }
    q.yt = q.yb = Math.max(q.alto, Math.min(q.basso, q.yt + q.verso * ASC_VEL * dt));
    if (q.yt === q.alto || q.yt === q.basso) {
      q.verso = -q.verso;
      q.sosta = ASC_SOSTA;
    }
  }
  for (const p of players) {
    if (p.out || !p.ground || p.rampa) continue;
    const q = pedanaSotto(p);
    if (!q) continue;
    if (q.tipo === 'molla') {
      if (!p.atterrato) continue;
      p.vy = -MOLLA_V;
      p.ground = false;
      q.t = 0.25;
      beep(520, 0.18, 'square', 0.05);
    } else if (q.tipo === 'friabile' && q.t == null) {
      q.t = 0.7;
      beep(140, 0.2, 'sawtooth', 0.04);
    }
  }
  for (const q of pedane) {
    if (q.tipo === 'molla') q.t = Math.max(0, q.t - dt);
    if (q.tipo !== 'friabile' || q.t == null) continue;
    if (q.via) {
      q.via -= dt;
      if (q.via <= 0) {
        q.via = 0;
        q.t = null;
        for (let c = q.a; c <= q.b; c++) grid[q.r][c] = '=';
        if (q.effimera) q.fine = true;
      }
      continue;
    }
    q.t -= dt;
    if (q.t <= 0) {
      q.via = 3.5;
      for (let c = q.a; c <= q.b; c++) {
        grid[q.r][c] = '.';
        pop(c * T + T / 2, q.r * T + 6, '#c98a4a');
      }
      beep(90, 0.3, 'sawtooth', 0.05);
    }
  }
  if (pedane.some((q) => q.fine)) pedane = pedane.filter((q) => !q.fine); // le pagine cancellate da A.I.D.A. tornano come prima
}
// ---------- disegno ----------
// nastro del mondo: testata, tratto centrale che scorre, coda. Verso sinistra si specchia tutto.
function drawNastro(q, im, m, t) {
  const w = (q.b - q.a + 1) * T,
    h = 28,
    k = h / 56,
    sx = m.sx * k,
    mz = m.mz * k,
    dx = m.dx * k,
    dentro = w + 8 - sx - dx;
  ctx.save();
  ctx.translate(q.a * T + w / 2, q.r * T - 4);
  ctx.scale(q.dir, 1);
  ctx.translate(-w / 2 - 4, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(sx - 0.5, 0, dentro + 1, h);
  ctx.clip();
  for (let x = sx - mz + ((t * NASTRO_V) % mz); x < sx + dentro; x += mz) ctx.drawImage(im, m.sx, 0, m.mz, 56, x, 0, mz + 0.5, h);
  ctx.restore();
  ctx.drawImage(im, 0, 0, m.sx, 56, 0, 0, sx, h);
  ctx.drawImage(im, m.sx + m.mz, 0, m.dx, 56, sx + dentro, 0, dx, h);
  ctx.restore();
}
// La pedana che cede, finche' e' intatta, fa tutt'uno con la piattaforma: la disegna drawTiles insieme al resto.
// Solo quando si crepa o crolla quelle caselle diventano sue.
const casellaFriabile = (r, c) => pedane.some((q) => q.tipo === 'friabile' && q.t != null && q.r === r && c >= q.a && c <= q.b);
// Crepa e crollo usano i disegni delle trappole (1 incrinata, 2 spaccata, 3 crollo, 4 monconi).
function drawFriabile(q, t) {
  const y = q.r * T,
    z = zoneOf(lvl),
    intera = () => drawPlat(q.a * T, y, (q.b - q.a + 1) * T, z);
  if (!q.via && q.t == null) return; // intatta: e' gia' disegnata
  if (q.via && q.via < 0.4) {
    ctx.globalAlpha = 1 - q.via / 0.4;
    intera();
    ctx.globalAlpha = 1;
    return;
  } // ritorna
  if (!trappolaPronta()) {
    if (!q.via) intera();
    return;
  }
  for (const [c, passo] of moduli(q.a, q.b)) disegnaModulo(c, q.r, passo, q, t);
}
const trappolaPronta = () => {
  const im = IMG['trap' + (zoneOf(lvl) + 1)];
  return im && im.complete && im.naturalWidth > 0;
};
// il pezzo che si rompe, diviso in moduli di circa tre caselle
function moduli(a, b) {
  const lun = b - a + 1,
    n = Math.max(1, Math.round(lun / 3)),
    passo = lun / n;
  return Array.from({ length: n }, (_, i) => [a + i * passo, passo]);
}
// un modulo dei disegni delle trappole, nello stato in cui si trova la pedana q (senza q: integro)
function disegnaModulo(c, r, passo, q, t) {
  const k = 'trap' + (zoneOf(lvl) + 1),
    im = IMG[k],
    m = SP[k],
    sy = 30 / m.ih;
  const w = passo * T,
    sx = (w + 4) / m.iw,
    dw = m.cw * sx,
    dh = m.ch * sy,
    x = c * T - 2 - (dw - w - 4) / 2,
    y = r * T - m.top * sy;
  let stato = 0,
    trema = 0,
    giu = 0,
    alfa = 1;
  if (q && q.via) {
    if (q.via < 3) stato = 4;
    else {
      stato = 3;
      giu = (3.5 - q.via) * 40;
      alfa = Math.min(1, (q.via - 3) * 2.5);
    }
  } else if (q && q.t != null) {
    stato = q.t > 0.4 ? 1 : 2;
    trema = Math.sin(t * 55) * 1.5;
  }
  ctx.globalAlpha = alfa;
  ctx.drawImage(im, stato * m.cw, 0, m.cw, m.ch, x + trema, y + giu, dw, dh);
  ctx.globalAlpha = 1;
}
function drawPedane() {
  const t = performance.now() / 1000;
  for (const q of ascensori) {
    // due guide sottili, la piattaforma e le frecce del verso
    ctx.fillStyle = 'rgba(160,200,255,.22)';
    for (const x of [q.xt + 4, q.xb - 6]) ctx.fillRect(x, q.alto, 2, q.basso - q.alto + 10);
    drawPlat(q.xt, q.yt, q.xb - q.xt, zoneOf(lvl));
    const cx = (q.xt + q.xb) / 2,
      v = q.verso;
    for (const d of [-18, 18])
      poly('#ffd23a', [
        [cx + d - 6, q.yt + 7 - 4 * v],
        [cx + d, q.yt + 7 + 4 * v],
        [cx + d + 6, q.yt + 7 - 4 * v],
      ]);
  }
  for (const q of pedane) {
    const x = q.a * T,
      y = q.r * T,
      w = (q.b - q.a + 1) * T;
    if (q.tipo === 'nastro') {
      const k = 'nastro' + (zoneOf(lvl) + 1);
      if (IMG[k].complete && IMG[k].naturalWidth) {
        drawNastro(q, IMG[k], SP[k], t);
        continue;
      }
    }
    if (q.tipo === 'nastro') {
      // finche' il disegno non e' caricato: tappeto scuro con frecce
      ctx.fillStyle = '#15161f';
      ctx.fillRect(x, y - 3, w, 13);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y - 3, w, 13);
      ctx.clip();
      const k = (((t * NASTRO_V * q.dir) % 24) + 24) % 24;
      for (let i = -24; i < w + 24; i += 24)
        poly('#ffd23a', [
          [x + i + k - 5 * q.dir, y - 2],
          [x + i + k + 4 * q.dir, y + 3.5],
          [x + i + k - 5 * q.dir, y + 9],
          [x + i + k - 1 * q.dir, y + 3.5],
        ]);
      ctx.restore();
      for (const cx of [x + 5, x + w - 5]) {
        disc(cx, y + 4, 7, '#8a93ad');
        disc(cx, y + 4, 2.5, '#2a2f42');
      }
    } else if (q.tipo === 'friabile') {
      drawFriabile(q, t);
    } else if (IMG['molla' + (zoneOf(lvl) + 1)].naturalWidth) {
      // trampolino del mondo: fermo, schiacciato, lancio, ritorno
      const k = 'molla' + (zoneOf(lvl) + 1);
      spr(k, q.t > 0.18 ? 1 : q.t > 0.07 ? 2 : q.t > 0 ? 3 : 0, x + w / 2, y + 3, (SP[k].refH * (w + 8)) / 128);
    } else {
      // finche' il disegno non e' caricato: piastra rossa su due spirali
      const su = q.t > 0 ? 8 : 0;
      ctx.strokeStyle = '#dfe6f5';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const cx of [x + 14, x + w - 14])
        for (let i = 0; i < 4; i++) {
          const yy = y + 2 - (10 + su) * (i / 4);
          ctx.moveTo(cx - 7, yy);
          ctx.lineTo(cx + 7, yy - (10 + su) / 8);
        }
      ctx.stroke();
      ctx.fillStyle = '#e8364a';
      ctx.fillRect(x + 2, y - 11 - su, w - 4, 7);
      ctx.fillStyle = '#ffd23a';
      ctx.fillRect(x + 8, y - 10 - su, w - 16, 2);
    }
  }
}
