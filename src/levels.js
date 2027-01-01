'use strict';
// HUMANITY 404 — i 50 quadri, le arene e le torri.
// ---------- livelli: piattaforme '=' (si attraversano da sotto), blocchi '#', nemici w=walker j=jumper s=shooter ----------
// Zona 1 (Periferia). Ordine: 1-6 normali, 1-7 zombie, 1-8 torre con porta, 1-9 tre piani, 1-10 boss. 'p' = ragno (appeso: riga = sotto cui pende), 'a' = bot con scudo, 'd' = drone, 'c' = Capo Bot.
const TOWER = (() => {
  const pl = [];
  [42, 39, 36, 33, 30, 27, 24, 21, 18, 15, 12, 9, 6].forEach((r, i) => pl.push(i % 3 === 0 ? [r, 1, 14] : i % 3 === 1 ? [r, 11, 23] : [r, 6, 18]));
  return pl;
})();
// prettier-ignore
const LV = [  // salto = ~116 px: i dislivelli tra superfici sono al massimo 3 righe (96 px)
  { name: 'Periferia della rete', plat: [[15, 1, 8], [15, 16, 23], [12, 5, 19], [9, 1, 8], [9, 16, 23], [6, 5, 19]], en: [['w', 14, 4], ['w', 14, 20], ['w', 11, 10], ['w', 5, 12]] },
  { name: 'Scala di dati', plat: [[15, 1, 7], [12, 5, 11], [9, 9, 15], [6, 13, 19], [3, 17, 23]], en: [['w', 14, 3], ['j', 11, 8], ['w', 8, 12], ['j', 5, 16], ['w', 2, 20], ['w', 17, 22]] },
  { name: 'Il pilastro', hint: 'Attenzione ai ragni appesi: si lasciano cadere!', plat: [[12, 1, 9], [12, 15, 23], [9, 5, 19], [6, 1, 9], [6, 15, 23]], solid: [[17, 11, 13], [16, 11, 13], [15, 11, 13]], en: [['s', 11, 4], ['s', 11, 20], ['w', 8, 10], ['j', 8, 15], ['p', 10, 8], ['p', 13, 5], ['p', 1, 12], ['w', 17, 5], ['j', 17, 20]] },
  { name: 'Il ponte', hint: 'I bot con lo scudo si colpiscono da dietro!', plat: [[15, 2, 22], [12, 1, 9], [12, 15, 23], [9, 7, 17], [6, 1, 8], [6, 16, 23], [3, 7, 17]], en: [['a', 14, 6], ['j', 14, 18], ['w', 11, 4], ['s', 11, 20], ['a', 8, 10], ['s', 5, 4], ['j', 5, 20], ['w', 2, 12]] },
  { name: 'Il Capo Bot', mini: true, hint: 'Salta le onde d\'urto. Una sfera lanciata lo stordisce!', plat: [[15, 1, 6], [15, 18, 23], [12, 8, 16]], en: [['c', 17, 12], ['w', 14, 3], ['w', 14, 21]] },
  { name: 'Zig-zag', hint: 'Droni in ronda: colpiscili quando passano alla tua altezza', plat: [[15, 1, 6], [15, 19, 23], [12, 8, 16], [9, 1, 9], [9, 15, 23], [6, 3, 21], [3, 9, 15]], en: [['s', 14, 3], ['a', 14, 21], ['d', 9, 12], ['s', 8, 5], ['d', 6, 20], ['w', 5, 8], ['p', 7, 12], ['w', 2, 12]] },
  { name: 'Notte degli zombie', zombie: true, hint: 'A.I.D.A. ha spento anche loro...', plat: [[12, 3, 12], [12, 13, 22], [9, 1, 9], [9, 15, 23], [6, 5, 19], [3, 1, 8], [3, 16, 23]], solid: [[17, 8, 8], [16, 8, 8], [15, 8, 8], [17, 16, 16], [16, 16, 16], [15, 16, 16]], en: [['w', 14, 8], ['j', 17, 12], ['s', 17, 20], ['w', 11, 6], ['j', 11, 18], ['s', 8, 3], ['w', 5, 12], ['w', 2, 5], ['w', 17, 4]] },
  { name: 'La torre dei dati', hint: 'Sali fino alla porta (SU per entrare). A ogni bandiera arriva un’ondata!', rows: 46, plat: TOWER, door: [6, 7], rain: { total: 20, wave: 5, every: 8 }, en: [] },
  { name: 'Tre piani', hint: 'Tre piani, tre strutture diverse', plat: [[15, 1, 6], [15, 18, 23], [12, 1, 9], [12, 15, 23], [9, 3, 10], [9, 14, 21], [6, 1, 5], [6, 9, 15], [6, 19, 23], [3, 2, 8], [3, 16, 22]], solid: [[17, 11, 13], [16, 11, 13], [15, 11, 13], [2, 12, 12], [1, 12, 12]], en: [['w', 14, 3], ['a', 14, 20], ['j', 17, 6], ['s', 17, 20], ['w', 11, 4], ['d', 8, 12], ['p', 13, 20], ['j', 8, 6], ['a', 8, 18], ['s', 5, 11], ['w', 5, 21], ['w', 2, 5], ['s', 2, 19]] },
  { name: 'FIREWALL', boss: true, hint: 'Il guardiano della Periferia (sprite provvisorio)', plat: [[15, 2, 7], [15, 17, 22], [12, 9, 15]], en: [] },
];
const lab = (n) => Math.floor(n / 10) + 1 + '-' + ((n % 10) + 1),
  zoneOf = (n) => Math.floor(n / 10);
const ZN = [
  { n: 'Periferia', f: 'la Voce' },
  { n: 'Fabbrica', f: 'i Colori' },
  { n: 'Città automatica', f: 'i Ricordi' },
  { n: 'Orbita', f: 'i Sogni' },
  { n: 'Nucleo', f: 'il Cuore' },
  { n: 'La Biblioteca Riscritta', f: 'le Storie' },
];
const ZTINT = ['hue-rotate(110deg)', 'hue-rotate(190deg) saturate(1.3)', 'hue-rotate(40deg) saturate(1.2)', 'hue-rotate(260deg)', 'none'];
const ZT = [
  { W: ['w'], J: ['j'], S: ['s'], A: ['a'], F: ['d'] },
  { W: ['w', 'f'], J: ['j', 'm'], S: ['s', 'n'], A: ['a'], F: ['d'] },
  { W: ['w', 'k', 'r'], J: ['j', 'r'], S: ['s', 't'], A: ['a', 't'], F: ['d'] },
  { W: ['w', 'h', 'g'], J: ['j', 'h'], S: ['s', 'h'], A: ['a', 'g'], F: ['d', 'y'] },
  { W: ['w', 'x'], J: ['j', 'x'], S: ['s', 'q'], A: ['a', 'q'], F: ['d', 'v'] },
  { W: ['x', 'q'], J: ['x'], S: ['q'], A: ['a'], F: ['v'] },
];
const ROLE = { w: 'W', j: 'J', s: 'S', a: 'A', d: 'F', p: 'P' };
// prettier-ignore
const TPL = {
  periferia: LV[0], scala: LV[1], pilastro: LV[2], ponte: LV[3], zigzag: LV[5], camere: LV[6], mini: LV[4], tower: LV[7], piani: LV[8], boss: LV[9],
  griglia: { plat: [[15, 2, 5], [15, 10, 14], [15, 19, 22], [12, 6, 9], [12, 15, 18], [9, 2, 5], [9, 10, 14], [9, 19, 22], [6, 6, 9], [6, 15, 18], [3, 2, 5], [3, 10, 14], [3, 19, 22]], en: [['w', 14, 3], ['j', 14, 12], ['s', 14, 20], ['w', 11, 7], ['w', 11, 17], ['j', 8, 3], ['s', 8, 12], ['w', 8, 20], ['j', 5, 7]] },
  cuore: { plat: [[15, 3, 9], [15, 15, 21], [12, 1, 5], [12, 19, 23], [12, 8, 16], [9, 4, 20], [6, 1, 9], [6, 15, 23], [3, 8, 16]], solid: [[17, 11, 13], [16, 11, 13]], en: [['s', 14, 5], ['s', 14, 19], ['w', 11, 3], ['w', 11, 21], ['j', 11, 12], ['w', 8, 8], ['s', 8, 16], ['j', 5, 4], ['w', 5, 20], ['w', 2, 12]] },
};
const mir = (L) =>
  Object.assign({}, L, {
    plat: L.plat.map(([r, a, b]) => [r, 24 - b, 24 - a]),
    solid: (L.solid || []).map(([r, a, b]) => [r, 24 - b, 24 - a]),
    en: L.en.map(([t, r, c]) => [t, r, 24 - c]),
    door: L.door ? [L.door[0], 24 - L.door[1]] : undefined,
  });
const NAMES = [
  null,
  ['Catena di montaggio', 'Fonderia', 'Pressa idraulica', 'Magazzino', 'Caldaie'],
  ['Incrocio', 'Viale dei semafori', 'Centrale di sorveglianza', 'Parcheggio', 'Tangenziale'],
  ['Hangar', 'Antenna parabolica', 'Corridoio orbitale', 'Modulo laboratorio', 'Pannelli solari'],
  ['Dati corrotti', 'Memoria frammentata', 'Il vuoto', 'Specchi di codice', 'Soglia del nucleo'],
];
const MINIS = ['Il Capo Bot', 'Il Caposquadra', 'Il Vigile Capo', 'Il Comandante', 'Il Cavaliere Corrotto'],
  ZOMBN = ['Notte degli zombie', 'Turno di notte zombie', 'Ora di punta zombie', 'Zombie nello spazio', 'Zombie glitch'];
const TOWN = ['La torre dei dati', 'La ciminiera', 'Il grattacielo', "L'antenna", 'La torre corrotta'],
  PIAN = ['Tre piani', 'Tre reparti', 'Tre livelli', 'Tre ponti', 'Tre strati'],
  BOSSN = ['FIREWALL', 'FORGIA-9', 'PANOPTICON', 'SATELLITE-X', 'A.I.D.A.'];
const ORDER = [
  null,
  ['griglia', 'ponte', 'cuore', 'pilastro', 'zigzag'],
  ['scala', 'zigzag', 'griglia', 'ponte', 'cuore'],
  ['pilastro', 'cuore', 'scala', 'griglia', 'zigzag'],
  ['cuore', 'griglia', 'ponte', 'zigzag', 'pilastro'],
];
function genEn(L, z, k) {
  const out = L.en.map(([t, r, c], i) => {
    const ro = ROLE[t];
    if (ro === 'P') return ['p', r, c];
    const lst = ZT[z][ro],
      al = lst.slice(0, Math.min(lst.length, 1 + Math.floor((k + 2) / 2)));
    return [al[(i + k) % al.length], r, c];
  });
  if (z >= 2) out.push([ZT[z].W[k % ZT[z].W.length], 17, 4 + ((k * 5) % 16)]);
  return out;
}
for (let z = 1; z < 5; z++) {
  const fl = (L, k) => ((z + k) % 2 ? mir(L) : L);
  [0, 1, 2, 3, 5].forEach((slot, i) => {
    const L = fl(TPL[ORDER[z][i]], slot);
    LV.push({ name: NAMES[z][i], plat: L.plat, solid: L.solid, en: genEn(L, z, slot) });
    if (slot === 3) {
      const M = fl(TPL.mini, 4);
      LV.push({
        name: MINIS[z],
        mini: true,
        hint: "Salta le onde d'urto. Una sfera lanciata lo stordisce!",
        plat: M.plat,
        en: [
          ['c', 17, 12],
          [ZT[z].W[0], 14, z % 2 ? 21 : 3],
          [ZT[z].W[ZT[z].W.length - 1], 14, z % 2 ? 3 : 21],
        ],
      });
    }
  });
  const C = fl(TPL.camere, 6),
    zen = C.en.map(([t, r, c]) => [t === 'j' ? 'j' : t === 's' ? 's' : 'w', r, c]);
  if (z >= 2) zen.push(['w', 17, 4]);
  LV.push({ name: ZOMBN[z], zombie: true, hint: 'A.I.D.A. ha spento anche loro...', plat: C.plat, solid: C.solid, en: zen });
  const Tw = fl(TPL.tower, 7);
  LV.push({
    name: TOWN[z],
    hint: 'Sali fino alla porta (SU per entrare). A ogni bandiera arriva un’ondata!',
    rows: 46,
    plat: Tw.plat,
    door: Tw.door,
    rain: { total: 20, wave: 5, every: Math.max(5, 8 - z) },
    en: [],
  });
  const P = fl(TPL.piani, 8);
  LV.push({ name: PIAN[z], hint: 'Tre piani, tre strutture diverse', plat: P.plat, solid: P.solid, en: genEn(P, z, 6) });
  LV.push({
    name: BOSSN[z],
    boss: true,
    hint: z === 4 ? "L'ultima sfida: A.I.D.A.!" : 'Il guardiano della zona (sprite provvisorio)',
    plat: TPL.boss.plat,
    en: [],
  });
}
LV[LV.length - 1].fuga = true; // al 5-10 A.I.D.A. scappa nel suo mondo (vedi biblioteca.js)
// Arene di mini-boss e boss: una diversa per zona.
// prettier-ignore
const MINI_P = [
  [[15, 1, 6], [15, 18, 23], [12, 8, 16], [9, 1, 6], [9, 18, 23], [6, 8, 16], [3, 2, 7], [3, 17, 22]],
  [[15, 4, 8], [15, 16, 20], [12, 1, 3], [12, 11, 13], [12, 21, 23], [9, 4, 9], [9, 15, 20], [6, 1, 4], [6, 10, 14], [6, 20, 23], [3, 5, 9], [3, 15, 19]],
  [[15, 1, 4], [15, 10, 14], [15, 20, 23], [12, 5, 9], [12, 15, 19], [9, 1, 3], [9, 10, 14], [9, 21, 23], [6, 4, 8], [6, 16, 20], [3, 9, 15]],
  [[15, 1, 7], [15, 17, 23], [12, 9, 15], [9, 1, 5], [9, 19, 23], [6, 7, 17], [3, 1, 6], [3, 18, 23]],
  [[15, 6, 18], [12, 1, 5], [12, 19, 23], [9, 7, 17], [6, 1, 6], [6, 18, 23], [3, 8, 16]],
];
// prettier-ignore
const BOSS_P = [
  [[15, 2, 7], [15, 17, 22], [12, 9, 15], [9, 2, 7], [9, 17, 22], [6, 9, 15], [3, 2, 7], [3, 17, 22]],
  [[15, 1, 4], [15, 20, 23], [12, 5, 8], [12, 16, 19], [9, 10, 14], [6, 4, 8], [6, 16, 20], [3, 10, 14]],
  [[15, 4, 9], [15, 15, 20], [12, 1, 4], [12, 20, 23], [9, 6, 11], [9, 13, 18], [6, 1, 5], [6, 19, 23], [3, 8, 16]],
  [[15, 1, 5], [15, 10, 14], [15, 19, 23], [12, 5, 9], [12, 15, 19], [9, 1, 4], [9, 10, 14], [9, 20, 23], [6, 5, 9], [6, 15, 19], [3, 10, 14]],
  [[15, 3, 6], [15, 18, 21], [12, 8, 16], [9, 2, 6], [9, 18, 22], [6, 8, 16], [3, 2, 6], [3, 18, 22]],
];
const MINI_H = [
  "Salta le onde d'urto. Una sfera lanciata lo stordisce!",
  'Carica a testa bassa: sali in alto e colpiscilo quando sbatte!',
  'Si teletrasporta e spara: non restare sulla sua linea!',
  "Salta addosso: passagli sotto e schiva l'onda!",
  "Lancia bombe a parabola: avvicinati tra un lancio e l'altro!",
];
const BOSS_H = [
  'Soffia, balza e incendia: colpiscilo quando è stordito!',
  'Martella, salta e lancia ingranaggi: non stargli addosso!',
  'Occhio, spie e scansione: colpiscilo quando si surriscalda!',
  'Si teletrasporta: colpiscilo mentre ricarica i pannelli!',
  "L'ultima sfida: A.I.D.A.!",
];
LV.forEach((L, i) => {
  if (L.mini) {
    L.plat = MINI_P[zoneOf(i)].filter(([r]) => r >= 6); // piu' in alto il mini-boss finirebbe sotto la barra
    L.hint = MINI_H[zoneOf(i)];
  }
  if (L.boss) {
    L.plat = BOSS_P[zoneOf(i)].filter(([r]) => r >= 9); // solo in basso: il boss resta tutto inquadrato
    L.hint = BOSS_H[zoneOf(i)];
  }
});
// Primo mini-boss: le due piattaforme a meta' altezza sono nastri che portano al centro, con un robottino sopra.
{
  const L = LV[4];
  L.pedane = [
    { tipo: 'nastro', r: 9, a: 1, b: 6, dir: 1 },
    { tipo: 'nastro', r: 9, a: 18, b: 23, dir: -1 },
  ];
  L.en = L.en.concat([
    ['w', 8, 3],
    ['w', 8, 21],
  ]);
}
// Quadro 6: i quattro varchi sono collegati in modo diverso da un mondo all'altro.
// prettier-ignore
const PORTALI = [[[1, 2], [3, 4]], [[1, 3], [2, 4]], [[1, 4], [2, 3]], [[1, 3], [2, 4]], [[1, 4], [2, 3]]];
LV.forEach((L, i) => {
  if (i % 10 === 5) {
    L.portali = PORTALI[zoneOf(i)];
    L.hint = 'Quattro varchi: quelli dello stesso colore sono collegati!';
  }
});
// Arene dei mini-boss: due varchi nel pavimento e nel soffitto. Chi cade rientra dall'alto, boss compreso,
// cosi' le piattaforme alte servono.
LV.forEach((L) => {
  if (L.mini)
    L.buchi = [
      [5, 8],
      [16, 19],
    ];
});
// Quadri ridisegnati: piattaforme, pezzi speciali e nemici rimessi ai loro posti (stessi tipi di prima).
const rifai = (i, plat, pedane, posti) => {
  const L = LV[i];
  L.plat = plat;
  if (pedane) L.pedane = pedane;
  L.en = L.en.map(([t], k) => [t, ...(posti[k] || posti[posti.length - 1])]);
};
const nastro = (r, a, b, dir) => ({ tipo: 'nastro', r, a, b, dir }),
  molla = (r, a) => ({ tipo: 'molla', r, a, b: a + 1 });
// 4-4: quasi tutta nastri
rifai(
  33,
  [
    [15, 1, 9],
    [15, 15, 23],
    [12, 8, 16],
    [9, 1, 9],
    [9, 15, 23],
    [6, 8, 16],
    [3, 1, 7],
    [3, 17, 23],
  ],
  [nastro(15, 1, 9, 1), nastro(15, 15, 23, -1), nastro(12, 8, 16, 1), nastro(9, 1, 9, -1), nastro(9, 15, 23, 1), nastro(6, 8, 16, -1)],
  [
    [14, 3],
    [14, 20],
    [11, 14],
    [8, 4],
    [8, 20],
    [5, 10],
    [5, 14],
    [2, 3],
    [2, 21],
    [17, 15],
  ],
);
// 5-1: una X con il centro che si sbriciola
rifai(
  40,
  [
    [15, 1, 7],
    [15, 17, 23],
    [12, 5, 11],
    [12, 13, 19],
    [9, 9, 15],
    [6, 5, 11],
    [6, 13, 19],
    [3, 1, 7],
    [3, 17, 23],
  ],
  [{ tipo: 'friabile', r: 9, a: 9, b: 15 }],
  [
    [14, 4],
    [14, 20],
    [11, 7],
    [11, 17],
    [8, 10],
    [8, 14],
    [5, 8],
    [5, 16],
    [2, 4],
    [2, 20],
    [17, 5],
  ],
);
// 2-5: un solo passaggio, si cade in basso a destra e si rientra in alto a sinistra
rifai(
  14,
  [
    [15, 1, 7],
    [15, 17, 23],
    [12, 7, 17],
    [9, 1, 7],
    [9, 17, 23],
    [6, 7, 17],
  ],
  null,
  [
    [17, 12],
    [14, 21],
    [14, 3],
  ],
);
delete LV[14].buchi;
LV[14].salto = { giu: [16, 19], su: [5, 8] };
// 3-5: piattaforme dove si teletrasporta il Vigile, con le molle (non sotto il soffitto)
rifai(
  24,
  [
    [15, 9, 15],
    [12, 3, 8],
    [12, 16, 21],
    [9, 9, 15],
    [6, 3, 8],
    [6, 16, 21],
  ],
  [molla(15, 9), molla(12, 3), molla(12, 20), molla(9, 14)],
  [
    [17, 12],
    [11, 5],
    [11, 19],
  ],
);
// Quadri zombie: un tetto (che cede) unisce le due colonne; nella casetta solo tre zombie che sputano.
// Il 3-7 e' invece il quadro dei soldati (vedi sotto).
LV.forEach((L) => {
  if (L.zombie) {
    L.plat = L.plat.concat([[15, 9, 15]]);
    L.en = L.en
      .filter(([, r, c]) => !(r === 17 && c > 8 && c < 16))
      .concat([
        ['s', 17, 10],
        ['s', 17, 12],
        ['s', 17, 14],
      ]);
  }
});
// 3-7: al posto degli zombie, un posto di blocco di soldati. Stessa pianta, con il tetto che cede sopra la casamatta.
Object.assign(LV[26], {
  name: 'Posto di blocco',
  zombie: false,
  soldati: true,
  hint: 'Guarda la mira: quando prendono posizione, spostati o salta!',
  pedane: [{ tipo: 'friabile', r: 15, a: 9, b: 15 }],
  en: [
    ['u', 14, 12],
    ['u', 8, 4],
    ['i', 11, 6],
    ['i', 8, 19],
    ['b', 5, 12],
    ['l', 2, 4],
    ['l', 11, 19],
    ['u', 17, 10],
    ['i', 17, 14],
  ],
});
// Quadri passanti, in ogni zona: il 4 ha i buchi, il 6 i varchi nei muri, il 9 entrambi.
// Ogni mondo li ha in posti diversi: colonne dei buchi (mai sotto le partenze, 2 e 22) e righe dei varchi.
// prettier-ignore
const BUCHI = [[[7, 9], [15, 17]], [[4, 6], [18, 20]], [[10, 14]], [[5, 7], [11, 13], [17, 19]], [[8, 10], [19, 20]]];
// prettier-ignore
const VARCHI = [[[7, 8], [16, 17]], [[4, 5], [13, 14]], [[10, 11], [16, 17]], [[1, 2], [10, 11]], [[1, 2], [13, 14]]];
LV.forEach((L, i) => {
  const q = (i % 10) + 1;
  if (q !== 4 && q !== 6 && q !== 9) return;
  if (q !== 6) L.buchi = BUCHI[zoneOf(i)];
  if (q !== 4) L.varchi = VARCHI[zoneOf(i)];
  L.hint =
    q === 4
      ? "Buchi nel pavimento: chi cade rientra dall'alto!"
      : q === 6
        ? "Varchi nei muri: esci da un lato, rientri dall'altro!"
        : 'Buchi e varchi: qui non ci sono bordi!';
});
// Quadri 2 e 3: piattaforme vere con poche rampe e pochi pezzi speciali. Due forme a testa, che si alternano tra i mondi.
// ogni rampa: [s = scala | v = scivolo, colonna in cima, riga in cima, colonna in fondo, riga in fondo]
// prettier-ignore
const SCALE_AI_LATI = {   // dal centro due scale portano ai lati, poi si sale saltando
  plat: [[15, 8, 16], [12, 1, 3], [12, 21, 23], [9, 6, 18], [6, 9, 15], [3, 2, 7], [3, 17, 22]],
  rampe: [['s', 4, 12, 10, 15], ['s', 21, 12, 15, 15]],
  pedane: [['molla', 15, 11, 12]],
  posti: [[14, 14], [11, 2], [11, 22], [8, 10], [8, 14], [5, 12], [2, 4], [2, 20], [17, 12]], ragno: [7, 12],
};
// prettier-ignore
const SCALE_AL_CENTRO = {   // dai lati del pavimento due scale portano al centro
  plat: [[15, 9, 15], [12, 1, 5], [12, 9, 15], [12, 19, 23], [9, 9, 15], [6, 1, 6], [6, 18, 23], [3, 9, 15]],
  rampe: [['s', 9, 15, 3, 18], ['s', 16, 15, 22, 18]],
  pedane: [['nastro', 9, 9, 15]],
  posti: [[14, 12], [11, 3], [11, 21], [8, 12], [5, 3], [5, 21], [2, 12], [17, 12], [17, 1]], ragno: [10, 12],
};
// Il quadro 3: piattaforme vere, solo quattro rampe e tre pezzi speciali.
// prettier-ignore
const DUE_SCALE = {   // due scale a V, due molle, due nastri contrari e l'ascensore che completa il piano in alto
  plat: [[15, 1, 5], [15, 19, 23], [12, 7, 17], [9, 1, 5], [9, 10, 14], [9, 19, 23], [6, 9, 10], [6, 14, 15], [3, 3, 8], [3, 16, 21]],   // sotto ogni scivolo c'e' un appoggio, in cima e in fondo
  rampe: [['v', 16, 6, 21, 9], ['v', 9, 6, 4, 9], ['s', 6, 15, 12, 18], ['s', 19, 15, 13, 18]],
  pedane: [['molla', 15, 2, 3], ['molla', 15, 21, 22], ['nastro', 12, 7, 17, 1], ['nastro', 9, 10, 14, -1]],
  ascensore: { a: 9, b: 15, alto: 3, basso: 6 },
  posti: [[14, 4], [14, 20], [11, 9], [11, 15], [8, 2], [8, 22], [8, 12], [2, 6], [2, 18]], ragno: [10, 12],
  extra: [[2, 4], [2, 20]],
};
// prettier-ignore
const DUE_ANGOLI = {   // le scale salgono dagli angoli al centro; dalla cima due scivoli verso i lati
  plat: [[15, 8, 16], [12, 1, 5], [12, 19, 23], [9, 6, 18], [6, 1, 5], [6, 9, 15], [6, 19, 23], [3, 9, 15]],
  rampe: [['v', 16, 3, 21, 6], ['v', 9, 3, 4, 6], ['s', 8, 15, 2, 18], ['s', 17, 15, 23, 18]],
  pedane: [['molla', 12, 2, 3], ['nastro', 9, 6, 18], ['friabile', 6, 9, 15]],
  posti: [[14, 12], [11, 2], [11, 22], [8, 10], [8, 14], [5, 2], [5, 22], [2, 12], [17, 12]], ragno: [10, 12],
};
// una forma per mondo
const FORME = {
  2: [SCALE_AI_LATI, SCALE_AL_CENTRO, SCALE_AI_LATI, SCALE_AL_CENTRO, SCALE_AI_LATI],
  3: [DUE_SCALE, DUE_ANGOLI, DUE_SCALE, DUE_ANGOLI, DUE_SCALE],
};
LV.forEach((L, i) => {
  const q = (i % 10) + 1;
  if (!FORME[q]) return;
  const z = zoneOf(i),
    F = FORME[q][z],
    specchio = (z >> 1) % 2 === 1,
    col = (c) => (specchio ? 25 - c : c),
    cella = (c) => (specchio ? 24 - c : c);
  L.plat = F.plat.map(([r, a, b]) => (specchio ? [r, 24 - b, 24 - a] : [r, a, b]));
  L.solid = [];
  L.rampe = F.rampe.map(([t, xt, yt, xb, yb]) => ({
    tipo: t === 's' ? 'scala' : 'scivolo',
    xt: col(xt) * T,
    yt: yt * T,
    xb: col(xb) * T,
    yb: yb * T,
  }));
  if (F.pedane)
    L.pedane = F.pedane.map(([tipo, r, a, b, verso = 1]) => ({
      tipo,
      r,
      a: specchio ? 24 - b : a,
      b: specchio ? 24 - a : b,
      dir: (z % 2 ? -1 : 1) * verso,
    }));
  L.ascensore = F.ascensore; // le forme sono simmetriche: non serve specchiarlo
  let n = 0;
  L.en = L.en.map(([t]) => {
    const [r, c] = t === 'p' ? F.ragno : F.posti[n++ % F.posti.length];
    return [t, r, cella(c)];
  });
  if (F.extra) L.en = L.en.concat(F.extra.map(([r, c]) => [z ? ZT[z].W[0] : 'w', r, cella(c)]));
  L.hint = q === 2 ? 'Le scale mobili ti danno un passaggio!' : 'Scale, scivoli e qualche sorpresa!';
});
// 3-1 "Incrocio": la scalinata raddoppiata a specchio, cosi' le due si incrociano
{
  const L = LV[20];
  L.plat = L.plat.concat(L.plat.map(([r, a, b]) => [r, 24 - b, 24 - a]));
}
// Le torri (quadro 8): una forma per mondo. Alle righe delle bandiere e in cima una piattaforma larga e solida;
// nelle righe intermedie pedane corte, e della prima di ogni riga cede un terzo.
// prettier-ignore
const PEZZI = { s: [[1, 9]], c: [[8, 16]], d: [[15, 23]], D: [[3, 8], [16, 21]], T: [[1, 6], [10, 15], [18, 23]], M: [[6, 11], [13, 18]] };
const TORRI = ['scd cs dc sc', 'DTD TM DT TD', 'csc Md Ms cd', 'TDT DM TD DT', 'sMd DT cs MD'];
const RIGHE_LIBERE = [42, 39, 36, 30, 27, 21, 18, 12, 9];
LV.forEach((L, i) => {
  if (!L.rain) return;
  const z = zoneOf(i),
    forma = TORRI[z].replace(/ /g, '');
  L.plat = [
    [33, 6, 18],
    [24, 6, 18],
    [15, 6, 18],
    [6, 4, 20],
  ];
  L.pedane = [];
  L.door = [6, [7, 17, 12, 6, 18][z]];
  RIGHE_LIBERE.forEach((r, k) => {
    PEZZI[forma[k]].forEach(([a, b], j) => {
      L.plat.push([r, a, b]);
      if (j !== k % PEZZI[forma[k]].length) return; // una sola per riga
      const terzo = Math.max(2, Math.round((b - a + 1) / 3)),
        quale = (k + z) % 3,
        da = quale === 0 ? a : quale === 2 ? b - terzo + 1 : a + Math.floor((b - a + 1 - terzo) / 2);
      L.pedane.push({ tipo: 'friabile', r, a: da, b: da + terzo - 1 });
    });
  });
  const molla = L.plat.find(([r]) => r === 36),
    nastro = L.plat.filter(([r]) => r === 18).pop();
  if (!L.pedane.some((q) => q.r === 36 && q.a <= molla[1] + 1)) L.pedane.push({ tipo: 'molla', r: 36, a: molla[1], b: molla[1] + 1 });
  L.pedane.push({ tipo: 'nastro', r: 33, a: 6, b: 11, dir: z % 2 ? -1 : 1 });
});
const PCOL = [
  { name: 'ADAM', body: '#2f7bff', cape: '#1a3fa0' },
  { name: 'SALOMON', body: '#3ccf7a', cape: '#1c7a45' },
];
// qualche soldato anche fuori dal posto di blocco: prende il posto di un robot, nello stesso punto
[
  [22, 'w', 'u'],
  [28, 'w', 'i'],
  [33, 'w', 'l'],
  [41, 'x', 'b'],
  [48, 'w', 'u'],
].forEach(([n, via, t]) => {
  const e = LV[n].en.find((q) => q[0] === via);
  e[0] = t;
});
// Meno robot base e astronauti, piu' i tipi che si vedevano poco: [mondo, chi lascia il posto, a chi, quanti quadri].
// Un cambio per quadro, partendo dagli ultimi; il primo quadro e quelli speciali restano come sono.
[
  [0, 'w', 'j', 2],
  [0, 'w', 'a', 2],
  [0, 'w', 'd', 2],
  [1, 'w', 'n', 3],
  [3, 'h', 'g', 3],
  [3, 'h', 'y', 3],
  [3, 'h', 'l', 1],
  [4, 'w', 'v', 3],
  [4, 'w', 'b', 2],
].reduce((usati, [z, via, tipo, quanti]) => {
  for (let n = z * 10 + 9; n > Math.max(0, z * 10 - 1) && quanti > 0; n--) {
    const v = LV[n];
    if (v.mini || v.boss || v.rain || v.zombie || v.soldati || v.segreto || usati.has(n + tipo)) continue;
    const e = [...v.en].reverse().find((q) => q[0] === via && !(q[1] >= 16 && q[2] < 6));
    if (!e) continue;
    e[0] = tipo;
    usati.add(n + tipo);
    quanti--;
  }
  return usati;
}, new Set());
