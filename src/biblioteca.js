'use strict';
// HUMANITY 404 — mondo 6, «La Biblioteca Riscritta»: il mondo di A.I.D.A., dove riscrive i classici a modo suo.
// Sei personaggi speciali (corazzati, piu' grossi) e dieci quadri disegnati apposta, in coda ai primi cinque mondi.
Object.assign(NUOVI, {
  dr: { k: 'dracula', th: 60, w: 28, h: 44, idle: 0, hit: 8, ko: 11, speciale: true }, // vegano: tira pomodori
  sh: { k: 'sherlock', th: 60, w: 30, h: 44, idle: 0, hit: 8, ko: 11, speciale: true }, // raggio di sole con la lente
  pn: { k: 'pinocchio', th: 57, w: 24, h: 44, idle: 0, hit: 8, ko: 11, speciale: true }, // il naso che si allunga
  lu: { k: 'lupo', th: 60, w: 30, h: 44, idle: 0, hit: 8, ko: 11, speciale: true }, // soffia e ti spinge
  fk: { k: 'franky', th: 64, w: 30, h: 48, idle: 0, hit: 8, ko: 11, speciale: true }, // scossa
  dq: { k: 'chisciotte', th: 69, w: 28, h: 50, idle: 0, hit: 8, ko: 11, speciale: true }, // carica con la lancia
});

// il pulcino sparato dal papero: ti corre incontro; congelato e lanciato e' l'arma migliore contro di lui
NUOVI.pc = { k: 'pulcino', th: 34, w: 24, h: 26, idle: 0, hit: 8, ko: 10, speciale: true, piccolo: true };
function updPulcino(e, dt, near) {
  e.giro = (e.giro || 0) - dt;
  if (e.giro <= 0 && near) {
    verso(e, near);
    e.giro = rnd(0.8, 1.6);
  } // non cambia idea di continuo: si puo' scavalcare
  e.vx = e.dir * 105;
}

// Il Bibliotecario Starnazzo (mini-boss del 6-5). Gira su tre mosse: timbrata a terra, pulcini dal becco, pioggia di libri.
// A meta' vita va su tutte le furie: piu' svelto e con un libro e un pulcino in piu'.
const PULCINI_MAX = 4;
function aiPapero(e, dt, near) {
  if (e.act) e.actT -= dt;
  if (e.act === 'wind' || e.act === 'pulcini' || e.act === 'libri' || e.act === 'furia') {
    e.vx = 0;
    moveBody(e, dt);
    if (e.actT > 0) return;
    if (e.act === 'wind') {
      e.act = 'slam';
      e.actT = 0.5;
      waves(e, e.furioso ? 290 : 230);
      return;
    }
    if (e.act === 'pulcini') {
      const liberi = PULCINI_MAX - enemies.filter((o) => o.t === 'pc' && !o.dead).length;
      for (let i = 0; i < Math.min(e.furioso ? 3 : 2, liberi); i++) {
        const m = mkEnemy('pc', 1, 1);
        m.dir = e.dir;
        m.x = Math.max(T, Math.min(W - T - m.w, e.x + e.w / 2 + e.dir * 30 - m.w / 2));
        m.y = Math.max(T, e.y + 10);
        m.vx = e.dir * (150 + i * 90);
        m.vy = -260 - i * 60;
        m.volo = true;
        enemies.push(m);
        burst(m.x + m.w / 2, m.y + m.h / 2, 30);
      }
      beep(900, 0.25, 'square', 0.05);
    }
    if (e.act === 'libri') {
      // il primo sopra di te, gli altri ai lati
      const x = near ? near.x + near.w / 2 : W / 2;
      for (let i = 0; i < (e.furioso ? 6 : 4); i++) {
        const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 90;
        bolts.push({ x: Math.max(T + 16, Math.min(W - T - 16, x + d)), y: 44 - Math.ceil(i / 2) * 26, vx: 0, vy: 40, g: 420, life: 4, k: 'libro' });
      }
      beep(110, 0.4, 'sawtooth', 0.06);
    }
    e.act = null;
    e.cd = e.furioso ? rnd(1, 1.6) : rnd(1.8, 2.6);
    return;
  }
  if (e.act === 'slam') {
    e.vx = 0;
    moveBody(e, dt);
    if (e.actT <= 0) {
      e.act = null;
      e.cd = e.furioso ? rnd(1, 1.6) : rnd(1.8, 2.6);
    }
    return;
  }
  if (!e.furioso && e.hp <= e.maxHp / 2) {
    e.furioso = true;
    e.act = 'furia';
    e.actT = 1;
    shake = 0.4;
    text(e.x, e.y - 10, 'SHHHH!!!', '#ff6a3a');
    beep(180, 0.8, 'sawtooth', 0.08);
    return;
  }
  walk(e, dt, near, e.furioso ? 78 : 48);
  if (e.cd <= 0) {
    if (near) verso(e, near);
    e.mossa = ((e.mossa == null ? -1 : e.mossa) + 1) % 3;
    e.act = ['wind', 'pulcini', 'libri'][e.mossa];
    e.actT = 0.7;
  }
}
function quadroPapero(e, tm) {
  if (e.act === 'furia') return 9;
  if (e.flash > 0 || e.act === 'stun') return 8;
  if (e.act === 'wind') return e.actT > 0.35 ? 4 : 5; // «shhh», poi alza il libro
  if (e.act === 'slam') return e.actT > 0.3 ? 6 : 7;
  if (e.act === 'pulcini') return 4;
  if (e.act === 'libri') return 5;
  return Math.floor(tm * 7 + e.t0) % 4;
}

// davanti al nemico, lungo 'quanto' pixel: chi c'e' dentro viene colpito
function affondo(e, quanto, alto) {
  const x = e.dir > 0 ? e.x + e.w : e.x - quanto;
  players.forEach((q) => {
    if (!q.out && ov({ x, y: e.y + alto, w: quanto, h: 14 }, q)) hurt(q, 1);
  });
}
const tiro = (e, k, vx, vy, y, altro) =>
  bolts.push(Object.assign({ x: e.x + e.w / 2 + e.dir * 24, y: e.y + y, vx: e.dir * vx, vy, life: 2.6, k }, altro));
// Ogni speciale: quando ti vede prende la mira ('wind'), poi attacca ('colpo').
const CLASSICI = {
  dr: {
    v: 45,
    vista: 280,
    mira: 0.6,
    dura: 0.4,
    pausa: 2.4,
    inizio: (e, q) => {
      for (const k of [0, 1]) tiro(e, 'pomodoro', Math.max(90, Math.abs(q.x - e.x)) * (k ? 1.3 : 0.9), -300, 10, { g: 750, life: 3 });
    },
  },
  sh: { v: 38, vista: 340, mira: 0.85, dura: 0.5, pausa: 2.8, inizio: (e) => tiro(e, 'sole', 520, 0, 22, { life: 1.4 }) },
  pn: { v: 60, vista: 120, mira: 0.5, dura: 0.45, pausa: 1.8, sempre: (e) => affondo(e, 74, 8) },
  lu: {
    v: 50,
    vista: 230,
    mira: 0.7,
    dura: 0.9,
    pausa: 2.6,
    inizio: (e) => tiro(e, 'vento', 200, 0, 22),
    sempre: (e, dt) =>
      players.forEach((q) => {
        const d = (q.x - e.x) * e.dir;
        if (q.out || q.imT > 0 || d < 0 || d > 230 || Math.abs(q.y + q.h - e.y - e.h) > 40) return;
        const dx = e.dir * 120 * dt;
        if (tile(Math.floor((q.x + dx + (dx > 0 ? q.w : 0)) / T), Math.floor((q.y + q.h / 2) / T)) !== '#') q.x += dx;
      }),
  },
  fk: { v: 32, vista: 170, mira: 0.75, dura: 0.5, pausa: 2.4, sempre: (e) => affondo(e, 105, 16) },
  dq: { v: 55, vista: 300, mira: 0.8, dura: 1, pausa: 2.6, carica: 250, sempre: (e) => affondo(e, 30, 20) },
};
function updClassico(e, dt, near) {
  const S = CLASSICI[e.t];
  if (e.act === 'wind') {
    e.vx = 0;
    if (e.actT <= 0) {
      e.act = 'colpo';
      e.actT = S.dura;
      if (S.inizio && near) S.inizio(e, near);
      beep(260, 0.15, 'sawtooth', 0.04);
    }
  } else if (e.act === 'colpo') {
    e.vx = S.carica ? e.dir * S.carica : 0;
    if (S.sempre) S.sempre(e, dt);
    if (e.actT <= 0) {
      e.act = null;
      e.cd = rnd(S.pausa, S.pausa + 1);
    }
  } else {
    e.vx = e.dir * S.v;
    if (e.cd <= 0 && allaPari(e, near, S.vista)) {
      verso(e, near);
      e.act = 'wind';
      e.actT = S.mira;
    }
  }
}

// Scale, molle, nastri e piani che crollano: nel mondo 6 si usano i disegni color ruggine della fabbrica.
for (const k of ['molla', 'nastro', 'trap', 'scala', 'scivolo'])
  for (const f of k === 'scala' || k === 'scivolo' ? ['', 'f'] : ['']) {
    SP[k + '6' + f] = SP[k + '2' + f];
    IMG[k + '6' + f] = IMG[k + '2' + f];
  }

// La torre, fatta come quelle degli altri mondi: piani larghi alle bandiere e in cima, pedane corte in mezzo.
function torre(righe, porta) {
  const forma = righe.replace(/ /g, ''),
    plat = [
      [33, 6, 18],
      [24, 6, 18],
      [15, 6, 18],
      [6, 4, 20],
    ],
    pedane = [];
  RIGHE_LIBERE.forEach((r, k) => {
    PEZZI[forma[k]].forEach(([a, b], j) => {
      plat.push([r, a, b]);
      if (j === k % PEZZI[forma[k]].length) pedane.push(friabile(r, a, a + Math.max(2, Math.round((b - a + 1) / 3)) - 1)); // una che cede per riga
    });
  });
  const su36 = plat.find(([r]) => r === 36);
  return {
    rows: 46,
    plat,
    pedane: pedane.concat(pedane.some((q) => q.r === 36 && q.a <= su36[1] + 1) ? [] : [molla(36, su36[1])], [nastro(33, 6, 11, -1)]),
    door: [6, porta],
    rain: { total: 20, wave: 5, every: 8 },
  };
}

// ---------- i dieci quadri ----------
// un quadro con scale e scivoli riprende una delle forme dei mondi precedenti
const conRampe = (F, altro) =>
  Object.assign(
    {
      plat: F.plat,
      rampe: F.rampe.map(([t, xt, yt, xb, yb]) => ({ tipo: t === 's' ? 'scala' : 'scivolo', xt: xt * T, yt: yt * T, xb: xb * T, yb: yb * T })),
    },
    altro,
  );
const friabile = (r, a, b) => ({ tipo: 'friabile', r, a, b, t: null, via: 0 });
// prettier-ignore
const PIANTE = [
  [[15, 1, 8], [15, 16, 23], [12, 6, 18], [9, 1, 8], [9, 16, 23], [6, 6, 18], [3, 1, 6], [3, 18, 23]],
  [[15, 9, 15], [12, 2, 8], [12, 16, 22], [9, 7, 17], [6, 1, 7], [6, 17, 23], [3, 8, 16]],
  [[15, 1, 5], [15, 19, 23], [12, 7, 17], [9, 1, 9], [9, 15, 23], [6, 9, 15], [3, 2, 8], [3, 16, 22]],
  [[15, 3, 10], [15, 14, 21], [12, 1, 6], [12, 18, 23], [9, 8, 16], [6, 2, 9], [6, 15, 22], [3, 9, 15]],
  [[15, 1, 6], [15, 18, 23], [12, 8, 16], [9, 1, 6], [9, 18, 23], [6, 8, 16]],
  [[15, 6, 18], [12, 1, 7], [12, 17, 23], [9, 6, 18], [6, 1, 7], [6, 17, 23], [3, 6, 18]],
  [[15, 1, 7], [15, 17, 23], [12, 5, 11], [12, 13, 19], [9, 9, 15], [6, 5, 11], [6, 13, 19], [3, 1, 7], [3, 17, 23]],
  [[15, 4, 20], [12, 1, 5], [12, 19, 23], [9, 5, 19], [6, 1, 5], [6, 19, 23], [3, 5, 19]],
  [[15, 1, 9], [15, 15, 23], [12, 8, 16], [9, 1, 9], [9, 15, 23], [6, 8, 16], [3, 1, 9], [3, 15, 23]],
];
// [nome, consiglio, nemici, extra]
// prettier-ignore
const PAGINE = [
  ['Il Conte a dieta', 'Dracula è diventato vegano: attento ai pomodori!', [['dr', 14, 14], ['w', 8, 10], ['x', 8, 14], ['dr', 5, 12], ['w', 17, 12]],
    conRampe(SCALE_AI_LATI, { pedane: [molla(15, 11)] })],
  ['Elementare, o quasi', 'Sherlock ti punta con la lente: salta il raggio!', [['sh', 11, 3], ['q', 8, 12], ['x', 5, 3], ['sh', 5, 21], ['w', 17, 12]],
    conRampe(SCALE_AL_CENTRO, { pedane: [nastro(9, 9, 15, 1)] })],
  ['La bugia lunga', 'Il naso di Pinocchio arriva lontano. Chi cade nei buchi rientra dall’alto!', [['pn', 11, 12], ['a', 14, 20], ['pn', 8, 4], ['v', 8, 19], ['x', 2, 5]],
    { buchi: [[7, 9], [15, 17]], pedane: [molla(15, 3), molla(15, 20)] }],
  ['Fiato corto', 'Il Lupo soffia: non farti spingere giù!', [['lu', 14, 5], ['lu', 8, 12], ['q', 5, 4], ['x', 5, 19], ['d', 2, 12]],
    { buchi: [[11, 13]], pedane: [friabile(9, 8, 16)] }],
  ['Il Bibliotecario Starnazzo', 'Lancia i suoi pulcini contro di lui: è il modo più rapido!', [['c', 17, 12]],
    { mini: true, buchi: [[5, 8], [16, 19]], pedane: [] }],
  ['Contro i ventilatori', 'Don Chisciotte carica a testa bassa: sali di un piano!', [['dq', 14, 12], ['q', 11, 3], ['x', 11, 20], ['dq', 8, 10], ['v', 2, 12]],
    { varchi: [[7, 8], [16, 17]], portali: [[1, 4], [2, 3]], pedane: [nastro(15, 6, 18, 1), nastro(9, 6, 18, -1)] }],
  ['Capitoli mescolati', 'Scale e scivoli si confondono: occhio a tutti.', [['dr', 11, 2], ['sh', 11, 22], ['pn', 5, 2], ['x', 14, 12], ['fk', 8, 14], ['w', 2, 12]],
    conRampe(DUE_ANGOLI, { pedane: [friabile(6, 9, 15)] })],
  ['La torre degli specchi', 'Sali fino alla porta (SU per entrare). A ogni bandiera arriva un’ondata!', [], torre('cDM cT Mc Dc', 12)],
  ['Tutti i classici', 'L’ultima pagina prima di A.I.D.A.', [['dr', 14, 4], ['sh', 14, 20], ['pn', 11, 12], ['lu', 8, 4], ['fk', 8, 20], ['dq', 2, 4]],
    { buchi: [[10, 14]], pedane: [molla(15, 2), molla(15, 21)] }],
];
// Rinforzi: nel mondo 6 i classici devono farsi vedere. Ognuno si mette su una piattaforma libera, lontano dalla partenza.
const RINFORZI = [['dr'], ['dr'], ['sh', 'dr'], ['fk', 'pn'], [], ['fk', 'pn'], ['lu'], [], ['fk']];
RINFORZI.forEach((tipi, i) => {
  const en = PAGINE[i][2],
    extra = PAGINE[i][3],
    piani = (extra.plat || PIANTE[i]).filter(([r]) => r <= 15);
  for (const t of tipi) {
    const posti = piani.flatMap(([r, a, b]) => [a + 2, Math.floor((a + b) / 2), b - 2].map((c) => [r - 1, c]));
    const distanza = ([r, c]) => Math.min(99, ...en.map((q) => Math.abs(q[1] - r) * 3 + Math.abs(q[2] - c)));
    const [r, c] = posti.sort((p, q) => distanza(q) - distanza(p))[0];
    en.push([t, r, c]);
  }
});
PAGINE.forEach(([name, hint, en, extra], i) => LV.push(Object.assign({ name, hint, plat: PIANTE[i], en, pedane: [] }, extra)));
LV.push({
  name: 'A.I.D.A. senza maschera',
  boss: true,
  final: true,
  hint: 'La battaglia vera: colpiscila quando è stordita!',
  plat: BOSS_P[4].filter(([r]) => r >= 9),
  en: [],
});
