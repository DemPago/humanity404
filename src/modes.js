'use strict';
// HUMANITY 404 — menu' iniziale, modalita' di gioco, gettoni, cronometro e record.
const CHI = [{ id: 'adam', n: 'ADAM', quanti: 1, solo: 0 }, { id: 'salomon', n: 'SALOMON', quanti: 1, solo: 1 }, { id: 'due', n: 'INSIEME', quanti: 2 }];
const MODI = [
  { id: 'arcade', n: 'ARCADE', d: 'Continua quante volte vuoi' },
  { id: 'coin', n: '20 COIN', d: 'Arriva in fondo con 20 gettoni in tutto' },
  { id: 'time', n: 'TIME', d: 'Ogni mondo cronometrato, con i gettoni usati' },
];
const GETTONI = 20;
// passo 0 chi gioca, 1 l'arma (una scelta a testa), 2 la modalita'
const menu = { passo: 0, chi: 0, modo: 0, quale: 0, armi: [0, 0] };
let armi = [0, 0];
const ARMI = [[{ n: 'RAGGIO', d: 'Rapido e preciso, uno alla volta' }, { n: 'BOMBE', d: 'Stordiscono il gruppo, poi lo spaccano' }], [{ n: 'RAGGIO', d: 'Rapido e preciso, uno alla volta' }, { n: 'DISCO', d: 'Va e torna: stordisce, poi spacca' }]];
const daArmare = () => { const c = CHI[menu.chi]; return c.quanti > 1 ? [0, 1] : [c.solo]; };
let modo = 'arcade', chi = 'adam', gettoni = GETTONI, tempoMondo = 0, gettoniMondo = 0, mondi = [], recordSalvati = false;
// con i parametri di prova nell'indirizzo i record non si salvano
const truccato = () => ['lvl', 'oscuro', 'pu', 'bonus', 'tp', 'auto', 'sim', 'boss'].some((k) => Q.get(k));
const fmt = (s) => { const d = Math.round(s * 10); return Math.floor(d / 600) + ':' + String(Math.floor(d / 10) % 60).padStart(2, '0') + '.' + (d % 10); };
function leggiRecord() { let r = {}; try { r = JSON.parse(localStorage.getItem('h404r') || '{}') || {}; } catch (e) {} return { punti: r.punti || {}, tempi: r.tempi || {} }; }
function scriviRecord(r) { try { localStorage.setItem('h404r', JSON.stringify(r)); } catch (e) {} }

function azzeraModi() { gettoni = GETTONI; tempoMondo = 0; gettoniMondo = 0; mondi = []; recordSalvati = false; }
const puoContinuare = () => modo !== 'coin' || gettoni > 0;
function spendiGettone() {
  gettoniMondo++; if (modo !== 'coin') return;
  gettoni--; if (gettoni <= 0) players.forEach((p) => { p.cont = 0; });
}
// Il boss e' caduto: si segnano tempo e gettoni del mondo.
function chiudiMondo() {
  const z = zoneOf(lvl); if (mondi[z]) return;
  const m = mondi[z] = { t: tempoMondo, g: gettoniMondo, record: false };
  tempoMondo = 0; gettoniMondo = 0;
  if (modo !== 'time' || truccato()) return;
  const r = leggiRecord(), l = r.tempi[chi] || (r.tempi[chi] = []);
  if (!l[z] || m.t < l[z].t) { l[z] = { t: m.t, g: m.g }; m.record = true; scriviRecord(r); }
}
function salvaPunti() {
  if (recordSalvati) return; recordSalvati = true; if (truccato()) return;
  const r = leggiRecord(), k = modo + '-' + chi, p = Math.max(0, ...players.map((q) => q.score));
  if (p > (r.punti[k] || 0)) { r.punti[k] = p; scriviRecord(r); }
}
function inizia(da) { const c = CHI[menu.chi]; armi = menu.armi.slice(); modo = MODI[menu.modo].id; newGame(c.quanti, da || 0, c.solo); }
// Le voci del secondo passo: le modalita' e, se si e' gia' andati avanti, CONTINUA dal quadro raggiunto.
const vociModo = () => (savedBest() > 0 ? [...MODI, { n: 'CONTINUA', d: 'Arcade dal quadro ' + lab(savedBest()) + ', il più avanti raggiunto (tasto C)', da: savedBest() }] : MODI);
// Tre passi: chi gioca, l'arma, la modalita'. Numeri, oppure frecce e INVIO; ESC torna indietro.
function menuStep() {
  const chiArma = daArmare()[menu.quale];
  if (hit.Escape || hit.Backspace) { if (menu.passo === 2) menu.passo = 1; else if (menu.passo === 1) { if (menu.quale) menu.quale--; else menu.passo = 0; } return; }
  const n = [CHI.length, 2, vociModo().length][menu.passo];
  if (menu.passo === 2 && menu.modo >= n) menu.modo = 0;
  let v = menu.passo === 0 ? menu.chi : menu.passo === 1 ? menu.armi[chiArma] : menu.modo;
  if (hit.ArrowLeft || hit.ArrowUp || hit.KeyA || hit.KeyW) v = modn(v - 1, n);
  if (hit.ArrowRight || hit.ArrowDown || hit.KeyD || hit.KeyS) v = modn(v + 1, n);
  let ok = hit.Enter;
  for (let i = 0; i < n; i++) if (hit['Digit' + (i + 1)] || hit['Numpad' + (i + 1)]) { v = i; ok = true; }
  if (menu.passo === 0) menu.chi = v; else if (menu.passo === 1) menu.armi[chiArma] = v; else menu.modo = v;
  if (menu.passo === 2 && hit.KeyC && savedBest() > 0) { menu.modo = 0; inizia(savedBest()); return; }
  if (!ok) return;
  beep(660, 0.1, 'triangle', 0.05);
  if (menu.passo === 0) { menu.passo = 1; menu.quale = 0; }
  else if (menu.passo === 1) { if (menu.quale < daArmare().length - 1) menu.quale++; else menu.passo = 2; }
  else { const da = vociModo()[menu.modo].da; if (da) menu.modo = 0; inizia(da); }   // CONTINUA riparte in modalita' arcade
}
function drawArmi() {
  const chiArma = daArmare()[menu.quale], nome = chiArma ? 'salomon' : 'adam';
  center(nome.toUpperCase() + ' · scegli l\'arma', 186, 22, PCOL[chiArma].body);
  ARMI[chiArma].forEach((a, i) => {
    const x = 70 + i * 345, s = i === menu.armi[chiArma]; riquadro(x, 212, 315, 260, s);
    spr(nome, 8, x + 70, 400, 100);
    if (!i) spr(chiArma ? 'fxr' : 'fx', 3, x + 200, 390, 70); else disegnaArma(chiArma ? 'disco' : 'bomba', 0, x + 200, 355, 90);
    ctx.textAlign = 'center'; ctx.font = 'bold 24px monospace'; ctx.fillStyle = s ? '#ffd23a' : '#cde'; ctx.fillText((i + 1) + ' ' + a.n, x + 157, 248); ctx.font = '13px monospace'; ctx.fillStyle = '#9fb4d0'; ctx.fillText(a.d, x + 157, 450); ctx.textAlign = 'left';
  });
  center('Si usa con il tasto dello sparo: ' + (chiArma ? 'F' : 'SPAZIO'), 510, 15, '#8fe');
  center('1 · 2  oppure frecce e INVIO · ESC indietro', 560, 20, '#ffd23a');
}
function riquadro(x, y, w, h, scelto) { ctx.fillStyle = scelto ? 'rgba(60,160,255,.22)' : 'rgba(10,20,45,.7)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = scelto ? '#ffd23a' : '#2a4a7a'; ctx.lineWidth = scelto ? 4 : 2; ctx.strokeRect(x, y, w, h); }
function drawMenu() {
  center('HUMANITY 404', 100, 56, '#5fe0ff'); center('Principessa non trovata', 134, 18, '#8aa');
  if (menu.passo === 1) { drawArmi(); return; }
  if (!menu.passo) {
    center('A.I.D.A. ha rapito la principessa HUMANITY. Chi va a salvarla?', 184, 17, '#cde');
    CHI.forEach((c, i) => {
      const x = 70 + i * 230, s = i === menu.chi; riquadro(x, 212, 200, 200, s);
      if (c.id !== 'salomon') spr('adam', 8, c.id === 'due' ? x + 65 : x + 100, 366, 100);
      if (c.id !== 'adam') spr('salomon', 8, c.id === 'due' ? x + 135 : x + 100, 366, 100);
      ctx.textAlign = 'center'; ctx.font = 'bold 20px monospace'; ctx.fillStyle = s ? '#ffd23a' : '#cde'; ctx.fillText((i + 1) + ' ' + c.n, x + 100, 396); ctx.textAlign = 'left';
    });
    center('ADAM:  frecce · SU salta · GIÙ due volte scendi · SPAZIO spara', 456, 15, PCOL[0].body); center('SALOMON:  A D · W salta · S due volte scendi · F spara', 484, 15, PCOL[1].body);
    center('Da soli vanno bene entrambi i gruppi di tasti', 510, 13, '#8aa');
    center('1 · 2 · 3  oppure frecce e INVIO', 560, 20, '#ffd23a'); return;
  }
  const r = leggiRecord(), id = CHI[menu.chi].id;
  center(CHI[menu.chi].n + ' · scegli la modalità', 184, 20, '#cde');
  vociModo().forEach((m, i) => {
    const y = 202 + i * 70, s = i === menu.modo; riquadro(100, y, 600, 62, s);
    ctx.font = 'bold 24px monospace'; ctx.fillStyle = s ? '#ffd23a' : '#cde'; ctx.fillText((i + 1) + ' ' + m.n, 120, y + 28);
    ctx.font = '14px monospace'; ctx.fillStyle = '#9fb4d0'; ctx.fillText(m.d, 120, y + 49);
    if (m.id) { ctx.textAlign = 'right'; ctx.fillText('record ' + (r.punti[m.id + '-' + id] || 0), 682, y + 28); ctx.textAlign = 'left'; }
  });
  const t = r.tempi[id] || [];
  center('Tempi migliori:  ' + [0, 1, 2, 3, 4].map((z) => 'M' + (z + 1) + ' ' + (t[z] ? fmt(t[z].t) + ' (' + t[z].g + 'g)' : '—')).join('  '), 508, 12, '#8fe');
  center('INVIO gioca · ESC indietro', 560, 20, '#ffd23a');
}
// Riga sotto il quadro: gettoni rimasti, oppure cronometro del mondo.
function drawModoHUD() {
  if (modo === 'arcade') return;
  center(modo === 'coin' ? 'GETTONI ' + gettoni : fmt(tempoMondo) + ' · gettoni ' + gettoniMondo, LV[lvl].rain ? 90 : 68, 16, modo === 'coin' && gettoni <= 3 ? '#ff6a5a' : '#ffd23a');
}
function drawTempoMondo(y) {
  const m = mondi[zoneOf(lvl)]; if (modo !== 'time' || !m) return;
  center('TEMPO ' + fmt(m.t) + ' · GETTONI USATI ' + m.g + (m.record ? ' · NUOVO RECORD!' : ''), y, 20, '#9fd');
}
function drawTempi(y) {
  if (modo !== 'time') return;
  mondi.forEach((m, z) => { if (m) center('MONDO ' + (z + 1) + '   ' + fmt(m.t) + '   gettoni ' + m.g, y + z * 22, 15, '#9fd'); });
}
