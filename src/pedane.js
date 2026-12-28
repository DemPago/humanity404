'use strict';
// HUMANITY 404 — pedane speciali: nastro (trascina), molla (lancia in alto), friabile (si sbriciola e poi ritorna).
// Le caselle restano normali piattaforme: qui si ricorda solo cosa hanno di speciale.
let pedane = [];
const NASTRO_V = 65, MOLLA_V = 820;
function preparaPedane(L) {
  pedane = [];
  if (L.pedane) { pedane = L.pedane.map((q) => Object.assign({ t: q.tipo === 'molla' ? 0 : null, via: 0 }, q)); return; }   // le torri le hanno scritte a mano
  const n = LV.indexOf(L); if (n < 1 || L.boss || L.mini || L.rain || L.bonus || L.segreto) return;   // il primo quadro resta semplice
  const capi = (L.rampe || []).flatMap((q) => [q.yt / T, q.yb / T]);   // dove arrivano le rampe non si tocca nulla
  const adatte = L.plat.filter(([r, a, b]) => b - a >= 2 && !capi.includes(r) && grid[r][a] === '=' && grid[r][b] === '=');
  // uno solo per quadro, cosi' si nota: i tre tipi a rotazione
  const scelte = [['nastro', 'friabile', 'molla'][n % 3]], libere = adatte.slice().sort((p, s) => s[0] - p[0]);
  for (const tipo of scelte) {
    const i = tipo === 'molla' ? 0 : Math.floor(n / 3 + (tipo === 'nastro' ? 1 : 2)) % Math.max(1, libere.length), [s] = libere.splice(Math.min(i, libere.length - 1), 1);
    if (!s) continue; const [r, a, b] = s, c = Math.floor((a + b) / 2);
    if (tipo === 'molla') pedane.push({ tipo, r, a: c, b: c + 1, t: 0 });
    else if (tipo === 'nastro') pedane.push({ tipo, r, a, b, dir: Math.floor(n / 3) % 2 ? 1 : -1 });
    else pedane.push({ tipo, r, a, b, t: null, via: 0 });
  }
}
// la pedana speciale sotto i piedi (la molla solo se ci si sta sopra col centro del corpo)
function pedanaSotto(b) {
  const r = Math.round((b.y + b.h) / T), cx = b.x + b.w / 2;
  return pedane.find((q) => q.r === r && !q.via && cx >= q.a * T && cx < (q.b + 1) * T);
}
function pedaneStep(dt) {
  for (const p of players) {
    if (p.out || !p.ground || p.rampa) continue;
    const q = pedanaSotto(p); if (!q) continue;
    if (q.tipo === 'molla') { p.vy = -MOLLA_V; p.ground = false; q.t = 0.25; beep(520, 0.18, 'square', 0.05); }
    else if (q.tipo === 'friabile' && q.t == null) { q.t = 0.7; beep(140, 0.2, 'sawtooth', 0.04); }
  }
  for (const q of pedane) {
    if (q.tipo === 'molla') q.t = Math.max(0, q.t - dt);
    if (q.tipo !== 'friabile' || q.t == null) continue;
    if (q.via) { q.via -= dt; if (q.via <= 0) { q.via = 0; q.t = null; for (let c = q.a; c <= q.b; c++) grid[q.r][c] = '='; } continue; }
    q.t -= dt;
    if (q.t <= 0) { q.via = 3.5; for (let c = q.a; c <= q.b; c++) { grid[q.r][c] = '.'; pop(c * T + T / 2, q.r * T + 6, '#c98a4a'); } beep(90, 0.3, 'sawtooth', 0.05); }
  }
}
// ---------- disegno ----------
// nastro del mondo: testata, tratto centrale che scorre, coda. Verso sinistra si specchia tutto.
function drawNastro(q, im, m, t) {
  const w = (q.b - q.a + 1) * T, h = 28, k = h / 56, sx = m.sx * k, mz = m.mz * k, dx = m.dx * k, dentro = w + 8 - sx - dx;
  ctx.save(); ctx.translate(q.a * T + w / 2, q.r * T - 4); ctx.scale(q.dir, 1); ctx.translate(-w / 2 - 4, 0);
  ctx.save(); ctx.beginPath(); ctx.rect(sx - 0.5, 0, dentro + 1, h); ctx.clip();
  for (let x = sx - mz + ((t * NASTRO_V) % mz); x < sx + dentro; x += mz) ctx.drawImage(im, m.sx, 0, m.mz, 56, x, 0, mz + 0.5, h);
  ctx.restore();
  ctx.drawImage(im, 0, 0, m.sx, 56, 0, 0, sx, h); ctx.drawImage(im, m.sx + m.mz, 0, m.dx, 56, sx + dentro, 0, dx, h);
  ctx.restore();
}
const friabilePronta = () => { const im = IMG['friab' + (zoneOf(lvl) + 1)]; return im && im.complete && im.naturalWidth > 0; };
// vero se quella casella la disegna la pedana friabile, non la piattaforma normale
const casellaFriabile = (r, c) => friabilePronta() && pedane.some((q) => q.tipo === 'friabile' && q.r === r && c >= q.a && c <= q.b);
// stati: integra, incrinata, fratturata, crollo; poi restano le due staffe. Le pedane lunghe ripetono il modulo da 3 caselle.
function drawFriabile(q, t) {
  const k = 'friab' + (zoneOf(lvl) + 1), im = IMG[k], m = SP[k], x = q.a * T - 4, w = (q.b - q.a + 1) * T + 8;
  const n = Math.max(1, Math.round(w / 100)), largo = w / n, s = largo / m.iw, dw = m.cw * s, dh = m.ch * s, y = q.r * T - m.top * s;
  if (q.via && q.via < 3) {   // sole staffe, ai due estremi
    ctx.drawImage(im, 4 * m.cw, 0, m.cw / 2, m.ch, x - (dw - largo) / 2, y, dw / 2, dh);
    ctx.drawImage(im, 4.5 * m.cw, 0, m.cw / 2, m.ch, x + w - dw / 2 + (dw - largo) / 2, y, dw / 2, dh); return;
  }
  const stato = q.via ? 3 : q.t == null ? 0 : q.t > 0.4 ? 1 : 2, trema = !q.via && q.t != null ? Math.sin(t * 55) * 1.5 : 0;
  ctx.save(); if (q.via) ctx.globalAlpha = Math.min(1, (q.via - 3) * 2.5);
  for (let i = 0; i < n; i++) ctx.drawImage(im, stato * m.cw, 0, m.cw, m.ch, x + i * largo - (dw - largo) / 2 + trema, y + (q.via ? (3.5 - q.via) * 40 : 0), dw, dh);
  ctx.restore();
}
// Torri: ogni piattaforma e' fatta di moduli uguali (le strette di tre), e il terzo che cede e' uno di quelli:
// finche' non ci si sale non si distingue dagli altri.
const trappolaPronta = () => { const im = IMG['trap' + (zoneOf(lvl) + 1)]; return im && im.complete && im.naturalWidth > 0; };
function moduli(a, b) {
  const lun = b - a + 1, n = lun <= 9 ? 3 : Math.round(lun / 3), passo = lun / n;
  return Array.from({ length: n }, (_, i) => [a + i * passo, passo]);
}
function drawTrappole(t) {
  const k = 'trap' + (zoneOf(lvl) + 1), im = IMG[k], m = SP[k], sy = 30 / m.ih;
  for (const [r, a, b] of LV[lvl].plat) {
    if (r * T < camY - 3 * T || r * T > camY + H + T) continue;
    for (const [c, passo] of moduli(a, b)) {
      const q = pedane.find((p) => p.tipo === 'friabile' && p.r === r && Math.abs(p.a - c) < 0.5);
      const w = passo * T, sx = (w + 4) / m.iw, dw = m.cw * sx, dh = m.ch * sy, x = c * T - 2 - (dw - w - 4) / 2, y = r * T - m.top * sy;
      let stato = 0, trema = 0, giu = 0, alfa = 1;
      if (q && q.via) { if (q.via < 3) stato = 4; else { stato = 3; giu = (3.5 - q.via) * 40; alfa = Math.min(1, (q.via - 3) * 2.5); } }
      else if (q && q.t != null) { stato = q.t > 0.4 ? 1 : 2; trema = Math.sin(t * 55) * 1.5; }
      ctx.globalAlpha = alfa; ctx.drawImage(im, stato * m.cw, 0, m.cw, m.ch, x + trema, y + giu, dw, dh); ctx.globalAlpha = 1;
    }
  }
}
function drawPedane() {
  const t = performance.now() / 1000;
  for (const q of pedane) {
    const x = q.a * T, y = q.r * T, w = (q.b - q.a + 1) * T;
    if (q.tipo === 'nastro') { const k = 'nastro' + (zoneOf(lvl) + 1); if (IMG[k].complete && IMG[k].naturalWidth) { drawNastro(q, IMG[k], SP[k], t); continue; } }
    if (q.tipo === 'nastro') {   // finche' il disegno non e' caricato: tappeto scuro con frecce
      ctx.fillStyle = '#15161f'; ctx.fillRect(x, y - 3, w, 13); ctx.save(); ctx.beginPath(); ctx.rect(x, y - 3, w, 13); ctx.clip();
      const k = ((t * NASTRO_V * q.dir) % 24 + 24) % 24;
      for (let i = -24; i < w + 24; i += 24) poly('#ffd23a', [[x + i + k - 5 * q.dir, y - 2], [x + i + k + 4 * q.dir, y + 3.5], [x + i + k - 5 * q.dir, y + 9], [x + i + k - 1 * q.dir, y + 3.5]]);
      ctx.restore(); for (const cx of [x + 5, x + w - 5]) { disc(cx, y + 4, 7, '#8a93ad'); disc(cx, y + 4, 2.5, '#2a2f42'); }
    } else if (q.tipo === 'friabile' && LV[lvl].pedane && trappolaPronta()) {
      continue;   // nelle torri la disegna drawTrappole, insieme alle pedane sane
    } else if (q.tipo === 'friabile' && friabilePronta()) {
      drawFriabile(q, t);
    } else if (q.tipo === 'friabile') {   // finche' il disegno non e' caricato
      if (q.via) { ctx.strokeStyle = 'rgba(220,160,100,.35)'; ctx.setLineDash([5, 5]); ctx.strokeRect(x, y - 2, w, 14); ctx.setLineDash([]); continue; }
      const trema = q.t == null ? 0 : Math.sin(t * 60) * 2;
      for (let c = 0; c < q.b - q.a + 1; c++) {
        const bx = x + c * T + trema, by = y - 3 + (c % 2 ? trema / 2 : 0);
        ctx.fillStyle = '#7a4a26'; ctx.fillRect(bx + 1, by, T - 2, 17); ctx.fillStyle = '#c98a4a'; ctx.fillRect(bx + 2, by + 1, T - 4, 6);
        ctx.strokeStyle = '#2b170a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx + 8, by + 1); ctx.lineTo(bx + 15, by + 8); ctx.lineTo(bx + 11, by + 16); ctx.moveTo(bx + 15, by + 8); ctx.lineTo(bx + 25, by + 11); ctx.stroke();
      }
    } else if (IMG['molla' + (zoneOf(lvl) + 1)].naturalWidth) {   // trampolino del mondo: fermo, schiacciato, lancio, ritorno
      const k = 'molla' + (zoneOf(lvl) + 1);
      spr(k, q.t > 0.18 ? 1 : q.t > 0.07 ? 2 : q.t > 0 ? 3 : 0, x + w / 2, y + 3, SP[k].refH * (w + 8) / 128);
    } else {   // finche' il disegno non e' caricato: piastra rossa su due spirali
      const su = q.t > 0 ? 8 : 0;
      ctx.strokeStyle = '#dfe6f5'; ctx.lineWidth = 2.5; ctx.beginPath();
      for (const cx of [x + 14, x + w - 14]) for (let i = 0; i < 4; i++) { const yy = y + 2 - (10 + su) * (i / 4); ctx.moveTo(cx - 7, yy); ctx.lineTo(cx + 7, yy - (10 + su) / 8); }
      ctx.stroke(); ctx.fillStyle = '#e8364a'; ctx.fillRect(x + 2, y - 11 - su, w - 4, 7); ctx.fillStyle = '#ffd23a'; ctx.fillRect(x + 8, y - 10 - su, w - 16, 2);
    }
  }
}
