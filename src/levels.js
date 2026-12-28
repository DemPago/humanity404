'use strict';
// HUMANITY 404 — i 50 quadri, le arene e le torri.
// ---------- livelli: piattaforme '=' (si attraversano da sotto), blocchi '#', nemici w=walker j=jumper s=shooter ----------
// Zona 1 (Periferia). Ordine: 1-6 normali, 1-7 zombie, 1-8 torre con porta, 1-9 tre piani, 1-10 boss. 'p' = ragno (appeso: riga = sotto cui pende), 'a' = bot con scudo, 'd' = drone, 'c' = Capo Bot.
const TOWER = (() => { const pl = []; [42, 39, 36, 33, 30, 27, 24, 21, 18, 15, 12, 9, 6].forEach((r, i) => pl.push(i % 3 === 0 ? [r, 1, 14] : i % 3 === 1 ? [r, 11, 23] : [r, 6, 18])); return pl; })();
const LV = [  // salto = ~116 px: i dislivelli tra superfici sono al massimo 3 righe (96 px)
  { name: 'Periferia della rete', plat: [[15, 1, 8], [15, 16, 23], [12, 5, 19], [9, 1, 8], [9, 16, 23], [6, 5, 19]], en: [['w', 14, 4], ['w', 14, 20], ['w', 11, 10], ['w', 5, 12]] },
  { name: 'Scala di dati', plat: [[15, 1, 7], [12, 5, 11], [9, 9, 15], [6, 13, 19], [3, 17, 23]], en: [['w', 14, 3], ['j', 11, 8], ['w', 8, 12], ['j', 5, 16], ['w', 2, 20], ['w', 17, 22]] },
  { name: 'Il pilastro', hint: 'Attenzione ai ragni appesi: si lasciano cadere!', plat: [[12, 1, 9], [12, 15, 23], [9, 5, 19], [6, 1, 9], [6, 15, 23]], solid: [[17, 11, 13], [16, 11, 13], [15, 11, 13]], en: [['s', 11, 4], ['s', 11, 20], ['w', 8, 10], ['j', 8, 15], ['p', 10, 8], ['p', 13, 5], ['p', 1, 12], ['w', 17, 5], ['j', 17, 20]] },
  { name: 'Il ponte', hint: 'I bot con lo scudo si colpiscono da dietro!', plat: [[15, 2, 22], [12, 1, 9], [12, 15, 23], [9, 7, 17], [6, 1, 8], [6, 16, 23], [3, 7, 17]], en: [['a', 14, 6], ['j', 14, 18], ['w', 11, 4], ['s', 11, 20], ['a', 8, 10], ['s', 5, 4], ['j', 5, 20], ['w', 2, 12]] },
  { name: 'Il Capo Bot', mini: true, chp: 22, hint: 'Salta le onde d\'urto. Una sfera lanciata lo stordisce!', plat: [[15, 1, 6], [15, 18, 23], [12, 8, 16]], en: [['c', 17, 12], ['w', 14, 3], ['w', 14, 21]] },
  { name: 'Zig-zag', hint: 'Droni in ronda: colpiscili quando passano alla tua altezza', plat: [[15, 1, 6], [15, 19, 23], [12, 8, 16], [9, 1, 9], [9, 15, 23], [6, 3, 21], [3, 9, 15]], en: [['s', 14, 3], ['a', 14, 21], ['d', 9, 12], ['s', 8, 5], ['d', 6, 20], ['w', 5, 8], ['p', 7, 12], ['w', 2, 12]] },
  { name: 'Notte degli zombie', zombie: true, hint: 'A.I.D.A. ha spento anche loro...', plat: [[12, 3, 12], [12, 13, 22], [9, 1, 9], [9, 15, 23], [6, 5, 19], [3, 1, 8], [3, 16, 23]], solid: [[17, 8, 8], [16, 8, 8], [15, 8, 8], [17, 16, 16], [16, 16, 16], [15, 16, 16]], en: [['w', 14, 8], ['j', 17, 12], ['s', 17, 20], ['w', 11, 6], ['j', 11, 18], ['s', 8, 3], ['w', 5, 12], ['w', 2, 5], ['w', 17, 4]] },
  { name: 'La torre dei dati', hint: 'Sali fino alla porta (SU per entrare). A ogni bandiera arriva un’ondata!', rows: 46, plat: TOWER, door: [6, 7], rain: { total: 20, wave: 5, every: 8 }, en: [] },
  { name: 'Tre piani', hint: 'Tre piani, tre strutture diverse', plat: [[15, 1, 6], [15, 18, 23], [12, 1, 9], [12, 15, 23], [9, 3, 10], [9, 14, 21], [6, 1, 5], [6, 9, 15], [6, 19, 23], [3, 2, 8], [3, 16, 22]], solid: [[17, 11, 13], [16, 11, 13], [15, 11, 13], [2, 12, 12], [1, 12, 12]], en: [['w', 14, 3], ['a', 14, 20], ['j', 17, 6], ['s', 17, 20], ['w', 11, 4], ['d', 8, 12], ['p', 13, 20], ['j', 8, 6], ['a', 8, 18], ['s', 5, 11], ['w', 5, 21], ['w', 2, 5], ['s', 2, 19]] },
  { name: 'FIREWALL', boss: true, bhp: 50, hint: 'Il guardiano della Periferia (sprite provvisorio)', plat: [[15, 2, 7], [15, 17, 22], [12, 9, 15]], en: [] },
];
const lab = (n) => (Math.floor(n / 10) + 1) + '-' + (n % 10 + 1), zoneOf = (n) => Math.floor(n / 10);
const ZN = [{ n: 'Periferia', f: 'la Voce' }, { n: 'Fabbrica', f: 'i Colori' }, { n: 'Città automatica', f: 'i Ricordi' }, { n: 'Orbita', f: 'i Sogni' }, { n: 'Nucleo', f: 'il Cuore' }];
const ZTINT = ['hue-rotate(110deg)', 'hue-rotate(190deg) saturate(1.3)', 'hue-rotate(40deg) saturate(1.2)', 'hue-rotate(260deg)', 'none'];
const ZT = [{ W: ['w'], J: ['j'], S: ['s'], A: ['a'], F: ['d'] }, { W: ['w', 'f'], J: ['j', 'm'], S: ['s', 'n'], A: ['a'], F: ['d'] }, { W: ['w', 'k', 'r'], J: ['j', 'r'], S: ['s', 't'], A: ['a', 't'], F: ['d'] },
  { W: ['w', 'h', 'g'], J: ['j', 'h'], S: ['s', 'h'], A: ['a', 'g'], F: ['d', 'y'] }, { W: ['w', 'x'], J: ['j', 'x'], S: ['s', 'q'], A: ['a', 'q'], F: ['d', 'v'] }];
const ROLE = { w: 'W', j: 'J', s: 'S', a: 'A', d: 'F', p: 'P' };
const TPL = {
  periferia: LV[0], scala: LV[1], pilastro: LV[2], ponte: LV[3], zigzag: LV[5], camere: LV[6], mini: LV[4], tower: LV[7], piani: LV[8], boss: LV[9],
  griglia: { plat: [[15, 2, 5], [15, 10, 14], [15, 19, 22], [12, 6, 9], [12, 15, 18], [9, 2, 5], [9, 10, 14], [9, 19, 22], [6, 6, 9], [6, 15, 18], [3, 2, 5], [3, 10, 14], [3, 19, 22]], en: [['w', 14, 3], ['j', 14, 12], ['s', 14, 20], ['w', 11, 7], ['w', 11, 17], ['j', 8, 3], ['s', 8, 12], ['w', 8, 20], ['j', 5, 7]] },
  cuore: { plat: [[15, 3, 9], [15, 15, 21], [12, 1, 5], [12, 19, 23], [12, 8, 16], [9, 4, 20], [6, 1, 9], [6, 15, 23], [3, 8, 16]], solid: [[17, 11, 13], [16, 11, 13]], en: [['s', 14, 5], ['s', 14, 19], ['w', 11, 3], ['w', 11, 21], ['j', 11, 12], ['w', 8, 8], ['s', 8, 16], ['j', 5, 4], ['w', 5, 20], ['w', 2, 12]] },
};
const mir = (L) => Object.assign({}, L, { plat: L.plat.map(([r, a, b]) => [r, 24 - b, 24 - a]), solid: (L.solid || []).map(([r, a, b]) => [r, 24 - b, 24 - a]), en: L.en.map(([t, r, c]) => [t, r, 24 - c]), door: L.door ? [L.door[0], 24 - L.door[1]] : undefined });
const NAMES = [null, ['Catena di montaggio', 'Fonderia', 'Pressa idraulica', 'Magazzino', 'Caldaie'], ['Incrocio', 'Viale dei semafori', 'Centrale di sorveglianza', 'Parcheggio', 'Tangenziale'], ['Hangar', 'Antenna parabolica', 'Corridoio orbitale', 'Modulo laboratorio', 'Pannelli solari'], ['Dati corrotti', 'Memoria frammentata', 'Il vuoto', 'Specchi di codice', 'Soglia del nucleo']];
const MINIS = ['Il Capo Bot', 'Il Caposquadra', 'Il Vigile Capo', 'Il Comandante', 'Il Cavaliere Corrotto'], ZOMBN = ['Notte degli zombie', 'Turno di notte zombie', 'Ora di punta zombie', 'Zombie nello spazio', 'Zombie glitch'];
const TOWN = ['La torre dei dati', 'La ciminiera', 'Il grattacielo', 'L\'antenna', 'La torre corrotta'], PIAN = ['Tre piani', 'Tre reparti', 'Tre livelli', 'Tre ponti', 'Tre strati'], BOSSN = ['FIREWALL', 'FORGIA-9', 'PANOPTICON', 'SATELLITE-X', 'A.I.D.A.'];
const ORDER = [null, ['griglia', 'ponte', 'cuore', 'pilastro', 'zigzag'], ['scala', 'zigzag', 'griglia', 'ponte', 'cuore'], ['pilastro', 'cuore', 'scala', 'griglia', 'zigzag'], ['cuore', 'griglia', 'ponte', 'zigzag', 'pilastro']];
function genEn(L, z, k) {
  const out = L.en.map(([t, r, c], i) => { const ro = ROLE[t]; if (ro === 'P') return ['p', r, c]; const lst = ZT[z][ro], al = lst.slice(0, Math.min(lst.length, 1 + Math.floor((k + 2) / 2))); return [al[(i + k) % al.length], r, c]; });
  if (z >= 2) out.push([ZT[z].W[k % ZT[z].W.length], 17, 4 + (k * 5) % 16]);
  return out;
}
for (let z = 1; z < 5; z++) {
  const fl = (L, k) => ((z + k) % 2 ? mir(L) : L);
  [0, 1, 2, 3, 5].forEach((slot, i) => { const L = fl(TPL[ORDER[z][i]], slot); LV.push({ name: NAMES[z][i], plat: L.plat, solid: L.solid, en: genEn(L, z, slot) }); if (slot === 3) { const M = fl(TPL.mini, 4); LV.push({ name: MINIS[z], mini: true, chp: 22 + 3 * z, hint: 'Salta le onde d\'urto. Una sfera lanciata lo stordisce!', plat: M.plat, en: [['c', 17, 12], [ZT[z].W[0], 14, z % 2 ? 21 : 3], [ZT[z].W[ZT[z].W.length - 1], 14, z % 2 ? 3 : 21]] }); } });
  const C = fl(TPL.camere, 6), zen = C.en.map(([t, r, c]) => [t === 'j' ? 'j' : t === 's' ? 's' : 'w', r, c]); if (z >= 2) zen.push(['w', 17, 10]);
  LV.push({ name: ZOMBN[z], zombie: true, hint: 'A.I.D.A. ha spento anche loro...', plat: C.plat, solid: C.solid, en: zen });
  const Tw = fl(TPL.tower, 7); LV.push({ name: TOWN[z], hint: 'Sali fino alla porta (SU per entrare). A ogni bandiera arriva un’ondata!', rows: 46, plat: Tw.plat, door: Tw.door, rain: { total: 20, wave: 5, every: Math.max(5, 8 - z) }, en: [] });
  const P = fl(TPL.piani, 8); LV.push({ name: PIAN[z], hint: 'Tre piani, tre strutture diverse', plat: P.plat, solid: P.solid, en: genEn(P, z, 6) });
  LV.push({ name: BOSSN[z], boss: true, bhp: 50 + 12 * z, hint: z === 4 ? 'L\'ultima sfida: A.I.D.A.!' : 'Il guardiano della zona (sprite provvisorio)', plat: TPL.boss.plat, en: [] });
}
LV[LV.length - 1].final = true;
// Arene di mini-boss e boss: una diversa per zona.
const MINI_P = [
  [[15, 1, 6], [15, 18, 23], [12, 8, 16], [9, 1, 6], [9, 18, 23], [6, 8, 16], [3, 2, 7], [3, 17, 22]],
  [[15, 4, 8], [15, 16, 20], [12, 1, 3], [12, 11, 13], [12, 21, 23], [9, 4, 9], [9, 15, 20], [6, 1, 4], [6, 10, 14], [6, 20, 23], [3, 5, 9], [3, 15, 19]],
  [[15, 1, 4], [15, 10, 14], [15, 20, 23], [12, 5, 9], [12, 15, 19], [9, 1, 3], [9, 10, 14], [9, 21, 23], [6, 4, 8], [6, 16, 20], [3, 9, 15]],
  [[15, 1, 7], [15, 17, 23], [12, 9, 15], [9, 1, 5], [9, 19, 23], [6, 7, 17], [3, 1, 6], [3, 18, 23]],
  [[15, 6, 18], [12, 1, 5], [12, 19, 23], [9, 7, 17], [6, 1, 6], [6, 18, 23], [3, 8, 16]],
];
const BOSS_P = [
  [[15, 2, 7], [15, 17, 22], [12, 9, 15], [9, 2, 7], [9, 17, 22], [6, 9, 15], [3, 2, 7], [3, 17, 22]],
  [[15, 1, 4], [15, 20, 23], [12, 5, 8], [12, 16, 19], [9, 10, 14], [6, 4, 8], [6, 16, 20], [3, 10, 14]],
  [[15, 4, 9], [15, 15, 20], [12, 1, 4], [12, 20, 23], [9, 6, 11], [9, 13, 18], [6, 1, 5], [6, 19, 23], [3, 8, 16]],
  [[15, 1, 5], [15, 10, 14], [15, 19, 23], [12, 5, 9], [12, 15, 19], [9, 1, 4], [9, 10, 14], [9, 20, 23], [6, 5, 9], [6, 15, 19], [3, 10, 14]],
  [[15, 3, 6], [15, 18, 21], [12, 8, 16], [9, 2, 6], [9, 18, 22], [6, 8, 16], [3, 2, 6], [3, 18, 22]],
];
const MINI_H = ['Salta le onde d\'urto. Una sfera lanciata lo stordisce!', 'Carica a testa bassa: sali in alto e colpiscilo quando sbatte!', 'Si teletrasporta e spara: non restare sulla sua linea!', 'Salta addosso: passagli sotto e schiva l\'onda!', 'Lancia bombe a parabola: avvicinati tra un lancio e l\'altro!'];
const BOSS_H = ['Soffia, balza e incendia: colpiscilo quando è stordito!', 'Martella, salta e lancia ingranaggi: non stargli addosso!', 'Occhio, spie e scansione: colpiscilo quando si surriscalda!', 'Si teletrasporta: colpiscilo mentre ricarica i pannelli!', 'L\'ultima sfida: A.I.D.A.!'];
LV.forEach((L, i) => { if (L.mini) { L.plat = MINI_P[zoneOf(i)]; L.hint = MINI_H[zoneOf(i)]; } if (L.boss) { L.plat = BOSS_P[zoneOf(i)]; L.hint = BOSS_H[zoneOf(i)]; } });
// Quadri passanti, in ogni zona: il 4 ha i buchi, il 6 i varchi nei muri, il 9 entrambi.
// Ogni mondo li ha in posti diversi: colonne dei buchi (mai sotto le partenze, 2 e 22) e righe dei varchi.
const BUCHI = [[[7, 9], [15, 17]], [[4, 6], [18, 20]], [[10, 14]], [[5, 7], [11, 13], [17, 19]], [[8, 10], [19, 20]]];
const VARCHI = [[[7, 8], [16, 17]], [[4, 5], [13, 14]], [[10, 11], [16, 17]], [[1, 2], [10, 11]], [[1, 2], [13, 14]]];
LV.forEach((L, i) => {
  const q = (i % 10) + 1; if (q !== 4 && q !== 6 && q !== 9) return;
  if (q !== 6) L.buchi = BUCHI[zoneOf(i)];
  if (q !== 4) L.varchi = VARCHI[zoneOf(i)];
  L.hint = q === 4 ? 'Buchi nel pavimento: chi cade rientra dall\'alto!' : q === 6 ? 'Varchi nei muri: esci da un lato, rientri dall\'altro!' : 'Buchi e varchi: qui non ci sono bordi!';
});
// Scale mobili (quadro 2) e scivoli (quadro 3), una per mondo. Una rampa parte dal bordo di una piattaforma (xt, yt)
// e scende di tre righe fino a (xb, yb), sul pavimento o su un'altra piattaforma: il posto si cerca nello schema del quadro.
function trovaRampa(L, dallAlto) {
  const piena = (r, c) => (L.solid || []).some(([y, a, b]) => y === r && c >= a && c <= b), piatta = (r, c) => L.plat.some(([y, a, b]) => y === r && c >= a && c <= b);
  const ordine = L.plat.slice().sort((p, q) => (dallAlto ? p[0] - q[0] : q[0] - p[0]));
  for (const lunga of [4, 3]) for (const [r, a, b] of ordine) for (const d of [1, -1]) {
    const primo = d > 0 ? b + 1 : a - 1, cols = Array.from({ length: lunga }, (_, i) => primo + d * i), ultimo = cols[cols.length - 1];
    if (ultimo < 1 || ultimo > 23 || r + 3 > 18) continue;
    if (cols.some((c) => piatta(r, c) || [r - 1, r, r + 1, r + 2].some((y) => piena(y, c)))) continue;
    if (r + 3 < 18 && !piatta(r + 3, ultimo)) continue;
    const xt = (d > 0 ? b + 1 : a) * 32;
    return { xt, yt: r * 32, xb: xt + d * lunga * 32, yb: (r + 3) * 32 };
  }
  return null;
}
// Sotto una rampa resta al massimo una piattaformina dove si arriva: il resto si toglie (il pavimento non si tocca).
function liberaSotto(L, q) {
  const r = q.yt / 32, d = Math.sign(q.xb - q.xt), lunga = Math.abs(q.xb - q.xt) / 32;
  const primo = d > 0 ? q.xt / 32 : q.xt / 32 - 1, ultimo = primo + d * (lunga - 1), piede = [ultimo, ultimo + d];
  const sotto = (c) => (c - primo) * d >= -2 && (ultimo - c) * d >= 0;   // anche sotto l'imbocco, che sporge di due caselle
  L.plat = L.plat.flatMap(([y, a, b]) => {
    if (y <= r || y > r + 3 || y >= 18) return [[y, a, b]];
    const pezzi = [];
    for (let c = a; c <= b; c++) {
      if (sotto(c) && !(y === r + 3 && piede.includes(c))) continue;
      const p = pezzi[pezzi.length - 1];
      if (p && p[2] === c - 1) p[2] = c; else pezzi.push([y, c, c]);
    }
    return pezzi.filter(([, x, z]) => z > x || (y === r + 3 && piede.includes(x)));
  });
  // l'appoggio in fondo e' largo almeno due caselle
  if (r + 3 < 18) for (const c of piede) if (c >= 1 && c <= 23 && !L.plat.some(([y, a, b]) => y === r + 3 && c >= a && c <= b)) L.plat.push([r + 3, c, c]);
}
LV.forEach((L, i) => {
  const q = (i % 10) + 1; if (q !== 2 && q !== 3) return;
  const rampa = trovaRampa(L, q === 3); if (!rampa) return;
  L.rampe = [Object.assign(rampa, { tipo: q === 2 ? 'scala' : 'scivolo' })];
  liberaSotto(L, rampa);
  L.hint = q === 2 ? 'Scala mobile: sali senza saltare!' : 'Attenzione allo scivolo!';
});
const PCOL = [{ name: 'ADAM', body: '#2f7bff', cape: '#1a3fa0' }, { name: 'SALOMON', body: '#3ccf7a', cape: '#1c7a45' }];
