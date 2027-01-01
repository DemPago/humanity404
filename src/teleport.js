'use strict';
// HUMANITY 404 — teletrasporti a sorpresa.
// Ogni 5.000 punti compare un vortice: ci si entra con SU, come per le porte.
// Nelle torri (quadri 8): due volte su tre riporta alla base, dove aspettano tutti i piatti; la terza porta al checkpoint successivo
// (o, se sono gia' stati presi tutti, all'ultimo gradino in cima). Negli altri quadri sposta in un punto a caso.
const TP_OGNI = 5000,
  TP_DURATA = 8;
let tp = null,
  tpUsi = 0;

// punti fermi su cui si puo' stare: [x del centro, y del pavimento]
function tpPosti() {
  const out = [];
  (LV[lvl].plat || []).forEach(([r, a, b]) => {
    for (let c = a; c <= b; c += 3) out.push([c * T + 16, r * T]);
  });
  for (let c = 2; c <= 22; c += 4) out.push([c * T + 16, (nr - 1) * T]);
  return out.filter(([x, y]) => tile(Math.floor(x / T), Math.floor((y - 20) / T)) !== '#' && tile(Math.floor(x / T), Math.floor(y / T)) !== '.');
}
function tpMetti(p, x, y) {
  p.x = x - p.w / 2;
  p.y = y - p.h;
  p.vx = p.vy = 0;
  p.inv = 2;
  burst(x, y - 15, 70);
}
function tpUsa(chi) {
  const vivi = players.filter((q) => !q.out);
  tp = null;
  beep(300, 0.2, 'sawtooth', 0.06);
  beep(900, 0.5, 'triangle', 0.06);
  if (!(LV[lvl].rain && door)) {
    // quadro normale: un punto a caso, lontano dai nemici
    const posti = tpPosti().filter(([x, y]) => !enemies.some((e) => Math.hypot(e.x - x, e.y - y) < 130));
    const [x, y] = (posti.length ? posti : tpPosti())[Math.floor(Math.random() * (posti.length || tpPosti().length))];
    tpMetti(chi, x, y);
    text(x - 40, y - 50, 'ZAP!', '#6dffb0');
    return;
  }
  // nelle torri la visuale e' unica: si spostano tutti i giocatori insieme
  tpUsi++;
  if (tpUsi % 3 === 0) {
    const meta = cp < CPS.length ? cpPlat(cp) : LV[lvl].plat.reduce((a, q) => (q[0] < a[0] ? q : a));
    const x = ((meta[1] + meta[2] + 1) / 2) * T,
      y = meta[0] * T;
    vivi.forEach((p, i) => tpMetti(p, x + (vivi.length > 1 ? i * 30 - 15 : 0), y));
    text(x - 60, y - 60, 'SI SALE!', '#6dffb0');
  } else {
    const y = (nr - 1) * T;
    vivi.forEach((p) => tpMetti(p, (p.idx ? 22 : 2) * T + 16, y));
    for (let f = 0; f < 10; f++)
      items.push({
        t: 'food',
        f,
        pts: FOOD.find(([, piatti]) => piatti.includes(f))[0],
        gift: true,
        x: (3 + f * 2) * T - 9,
        y: y - 18,
        w: 18,
        h: 18,
        vx: 0,
        vy: 0,
        life: 14,
      });
    text(W / 2 - 110, y - 90, 'SCHERZETTO! BUON APPETITO', '#ffd23a');
  }
  camY = Math.max(0, Math.min(nr * T - H, vivi[0].y - H * 0.55));
}
// punti che contano per far uscire il vortice: i piatti regalati non valgono, se no non finirebbe piu'
const tpPunti = (p) => p.score - p.gift;
function tpStep(dt) {
  if (bonus || state !== 'play') return;
  if (tp) {
    tp.life -= dt;
    if (tp.life <= 0) {
      tp = null;
      return;
    }
    const chi = players.find((p) => !p.out && ov(p, tp) && (Q.get('auto') ? false : tasto(p, 'j', hit)));
    if (chi) tpUsa(chi);
    return;
  }
  const chi = players.filter((p) => !p.out && tpPunti(p) >= p.tpNext);
  if (!chi.length) return;
  chi.forEach((p) => {
    p.tpNext = (Math.floor(tpPunti(p) / TP_OGNI) + 1) * TP_OGNI;
  });
  // compare su una piattaforma in vista, lontano dai giocatori
  const inVista = tpPosti().filter(([, y]) => y > camY + 90 && y < camY + H),
    lontani = inVista.filter(([x, y]) => players.every((p) => p.out || Math.hypot(p.x - x, p.y - y) > 170));
  const scelta = lontani.length ? lontani : inVista;
  if (!scelta.length) return;
  const [x, y] = scelta[Math.floor(Math.random() * scelta.length)];
  tp = { x: x - 14, y: y - 44, w: 28, h: 44, life: TP_DURATA };
  text(x - 60, y - 60, 'TELETRASPORTO!', '#6dffb0');
  beep(520, 0.5, 'sine', 0.07);
}
// vortice verde e magenta, diverso dal portale del bonus
function drawTp(tm) {
  if (!tp || bonus || (tp.life < 2 && Math.floor(tm * 10) % 2)) return;
  const cx = tp.x + tp.w / 2,
    cy = tp.y + tp.h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(20,0,40,.65)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 24, 0, 0, 7);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = i % 2 ? '#ff5ad0' : '#6dffb0';
    ctx.lineWidth = 3 - i * 0.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18 - i * 4, 25 - i * 5.5, 0, tm * (4 + i) + i * 1.7, tm * (4 + i) + i * 1.7 + 4.2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText('SU ▲', cx, tp.y - 6);
  ctx.textAlign = 'left';
}
