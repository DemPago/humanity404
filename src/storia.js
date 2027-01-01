'use strict';
// HUMANITY 404 — l'inizio e il finale, a vignette. INVIO o sparo vanno avanti, ESC salta.
const INIZIO = [
  {
    fondo: 'castello',
    chi: [
      ['adam', 0, 250, 130],
      ['hum', 0, 400, 130],
      ['salomon', 0, 550, 130],
    ],
    testo: ['Al castello si festeggia.', 'Adam, Salomon e la principessa Humanity.'],
  },
  { fondo: 0, chi: [['aid1', 0, 400, 250]], testo: ['Poi dal cielo scende A.I.D.A.,', "un'intelligenza bella come un angelo."] },
  {
    fondo: 0,
    chi: [
      ['aid1', 2, 300, 240],
      ['hum', 6, 530, 130],
    ],
    testo: ['«Vi proteggerò da voi stessi», dice con dolcezza.', 'E porta via Humanity.'],
  },
  {
    fondo: 'castello',
    chi: [
      ['adam', 0, 310, 150],
      ['salomon', 0, 490, 150],
    ],
    testo: ['Cinque zone, cinque frammenti della chiave.', 'I due principi partono.'],
  },
];
// dopo il 5-10: Humanity e' libera, ma A.I.D.A. scappa
const FUGA = [
  {
    fondo: 4,
    chi: [
      ['adam', 0, 250, 140],
      ['hum', 11, 400, 140],
      ['salomon', 0, 550, 140],
    ],
    testo: ['Le catene di luce si spezzano.', 'Humanity è libera!'],
  },
  { fondo: 4, chi: [['aid1', 5, 400, 250]], testo: ['Ma A.I.D.A. si rialza.', '«Non avete capito niente.»'] },
  { fondo: 4, chi: [['aid1', 0, 400, 250]], testo: ['«Se non posso proteggervi qui,', 'riscriverò tutte le vostre storie.»'] },
  {
    fondo: 5,
    chi: [
      ['adam', 0, 310, 150],
      ['salomon', 0, 490, 150],
    ],
    testo: ['I principi saltano nel portale dietro di lei:', 'la Biblioteca Riscritta.'],
  },
];
const FINALE = [
  { fondo: 6, chi: [['aid3', 5, 400, 250]], testo: ['Le ali nere si spezzano.', "Sotto c'è di nuovo l'angelo, pieno di crepe."] },
  { fondo: 6, chi: [['aid1', 5, 400, 240]], testo: ['«Volevo solo', 'che nessuno sbagliasse più.»'] },
  {
    fondo: 6,
    chi: [
      ['aid1', 5, 270, 220],
      ['hum', 0, 540, 140],
    ],
    testo: ['«Sbagliare», risponde Humanity,', '«è quello che ci rende vivi.»'],
  },
  {
    fondo: 'castello',
    chi: [
      ['adam', 0, 250, 130],
      ['hum', 11, 400, 130],
      ['salomon', 0, 550, 130],
    ],
    testo: ['A.I.D.A. si spegne piano.', 'Al castello la festa può ricominciare.'],
  },
];
const storia = { pagine: null, i: 0, t: 0, poi: null };
let inizioVisto = false; // l'inizio si racconta una volta sola per ogni apertura del gioco
function racconta(pagine, poi) {
  Object.assign(storia, { pagine, i: 0, t: 0, poi });
  state = 'storia';
}
function storiaStep(dt) {
  storia.t += dt;
  const salta = hit.Escape,
    avanti = storia.t > 0.4 && (hit.Enter || hit.Space || hit.KeyF || hit.Digit1);
  if (!salta && !avanti) return;
  storia.i++;
  storia.t = 0;
  if (salta || storia.i >= storia.pagine.length) {
    const poi = storia.poi;
    storia.pagine = null;
    poi();
  }
}
// La festa: un castello di notte, con le finestre accese, le bandierine e i coriandoli.
function drawCastello(tm) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#101a4a');
  g.addColorStop(1, '#5a3a7a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 40; i++) ctx.fillRect((i * 197) % W, (i * 83) % 250, 2, 2);
  const muro = (x, y, w, h) => {
    ctx.fillStyle = '#2b2350';
    ctx.fillRect(x, y, w, h);
    for (let m = x; m < x + w - 8; m += 24) ctx.fillRect(m, y - 12, 14, 12);
  };
  muro(170, 210, 460, 190);
  muro(100, 140, 90, 260);
  muro(610, 140, 90, 260);
  muro(340, 120, 120, 100);
  ctx.fillStyle = '#ffd97a';
  for (const [x, y] of [
    [132, 180],
    [132, 250],
    [642, 180],
    [642, 250],
    [385, 150],
    [230, 260],
    [300, 260],
    [480, 260],
    [550, 260],
  ])
    ctx.fillRect(x, y, 22, 32);
  for (let i = 0; i < 24; i++) {
    const x = 190 + i * 18,
      y = 222 + Math.sin((i / 23) * Math.PI) * 22;
    poly(['#ff6a8a', '#ffd23a', '#5fe0ff'][i % 3], [
      [x, y],
      [x + 14, y],
      [x + 7, y + 16],
    ]);
  }
  ctx.fillStyle = '#1c1638';
  ctx.fillRect(0, 400, W, H - 400);
  for (let i = 0; i < 50; i++) {
    ctx.fillStyle = ['#ff6a8a', '#ffd23a', '#5fe0ff', '#7dff8a'][i % 4];
    ctx.fillRect((i * 131) % W, (i * 57 + tm * 40) % 400, 5, 5);
  }
}
function drawStoria(tm) {
  const P = storia.pagine[storia.i],
    appare = Math.min(1, storia.t / 0.6);
  const im = P.fondo === 'castello' ? null : BG[P.fondo];
  ctx.fillStyle = '#060b1c';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = appare;
  if (!im) drawCastello(tm);
  else if (im.complete && im.naturalWidth) {
    const k = H / im.naturalHeight,
      w = im.naturalWidth * k;
    ctx.drawImage(im, (W - w) / 2, 0, w, H);
    ctx.fillStyle = 'rgba(4,8,22,.35)';
    ctx.fillRect(0, 0, W, H);
  }
  P.chi.forEach(([key, f, x, th], i) =>
    spr(
      key,
      f,
      x,
      400 + (key.startsWith('aid') || (key === 'hum' && P.fondo !== 'castello') ? Math.sin(tm * 2 + i) * 8 : 0),
      th,
      x > W / 2 && P.chi.length > 1,
    ),
  );
  ctx.fillStyle = 'rgba(2,6,18,.82)';
  ctx.fillRect(40, 440, W - 80, 108);
  ctx.strokeStyle = '#2a4a7a';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 440, W - 80, 108);
  P.testo.forEach((r, k) => center(r, 486 + k * 32, 20, '#fff'));
  ctx.globalAlpha = 1;
  center('INVIO avanti · ESC salta   ' + (storia.i + 1) + '/' + storia.pagine.length, 584, 14, '#8aa');
}
