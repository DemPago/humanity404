'use strict';
// HUMANITY 404 — il bonus stage.
// ---------- bonus stage ----------
let bonus = null,
  wantBonus = null;
// Il bonus stage esce una volta per mondo: da un quadro estratto a sorte (tra il 2 e il 7) il primo nemico eliminato lascia il pugno.
// Se non viene raccolto ci riprova con i nemici successivi. Cosi' non capita mai in due quadri di seguito.
let bonusDa = [],
  bonusFatti = [];
function sorteggiaBonus() {
  bonusDa = [0, 1, 2, 3, 4, 5].map(() => [1, 2, 3, 5, 6][Math.floor(Math.random() * 5)]);
  bonusFatti = [];
}
const bonusDovuto = () =>
  !bonus &&
  !wantBonus &&
  !bonusFatti[zoneOf(lvl)] &&
  !LV[lvl].boss &&
  !LV[lvl].mini &&
  !LV[lvl].segreto &&
  lvl % 10 >= bonusDa[zoneOf(lvl)] &&
  !items.some((i) => i.t === 'pg' && !i.dead);
const GADGET = ['g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9'];
const BONUS_L = {
  name: 'BONUS STAGE',
  bonus: true,
  plat: [
    [15, 2, 7],
    [15, 17, 22],
    [12, 8, 16],
    [9, 2, 8],
    [9, 16, 22],
    [6, 8, 16],
  ],
  en: [],
};
const BONUS_POS = [
  [14, 4],
  [14, 20],
  [11, 10],
  [11, 14],
  [8, 5],
  [8, 19],
  [5, 10],
  [5, 14],
  [17, 9],
  [17, 15],
];
const KEEP = ['x', 'y', 'vx', 'vy', 'face', 'ground', 'hold', 'bomb', 'sjT', 'sbT', 'oneT', 'imT', 'inv'];
// Mette da parte il quadro in corso e apre la stanza bonus; all'uscita tutto torna com'era.
function enterBonus() {
  const who = wantBonus;
  wantBonus = null;
  bonusFatti[zoneOf(lvl)] = true;
  const snap = {
    L: LV[lvl],
    grid,
    nr,
    camY,
    enemies,
    shots,
    bolts,
    items,
    fx,
    door,
    rainN,
    rainT,
    cp,
    bombsL,
    introT,
    pedane,
    ascensori,
    pl: players.map((p) => {
      const o = {};
      KEEP.forEach((k) => {
        o[k] = p[k];
      });
      return o;
    }),
  };
  bonus = {
    snap,
    t: 30,
    intro: 1.4,
    px: who.x + who.w / 2,
    py: who.y + who.h / 2,
    end: null,
    hit: [],
    score: players.reduce((a, p) => a + p.score, 0),
    who,
  };
  beep(520, 0.5, 'triangle', 0.07);
}
function openRoom() {
  LV[lvl] = BONUS_L;
  build(BONUS_L);
  enemies = BONUS_POS.map(([r, c], i) => mkEnemy(GADGET[i], r, c));
  bonus.who.hum = true; // chi ha preso il pugno combatte con la principessa
  shots = [];
  bolts = [];
  items = [];
  fx = [];
  bombsL = [];
  door = null;
  cp = 0;
  introT = 0;
  camY = Math.max(0, nr * T - H);
  players.forEach((p) => {
    p.hold = null;
    p.bomb = null;
    if (!p.out) spawn(p);
  });
}
// Finire il bonus stage da' tutti i poteri; chi viene colpito li perde.
function allPowers(p) {
  p.sjT = p.sbT = 15;
  p.oneT = 12;
  p.imT = 20;
  p.armaT = 15;
}
function losePowers(p) {
  p.sjT = p.sbT = p.oneT = p.imT = 0;
  p.armaT = 0;
  bombsL = bombsL.filter((q) => q.o !== p);
  p.bomb = null;
}
// La stanza e' finita (tutti eliminati, tempo scaduto o colpito): si ferma tutto e si mostra com'e' andata, poi si torna.
function fineBonus() {
  const vinto = !enemies.length && !bonus.end;
  bonus.fine = 3.2;
  bonus.vinto = vinto;
  bonus.punti = players.reduce((a, p) => a + p.score, 0) - bonus.score + (vinto ? 5000 : 0);
  shots = [];
  bolts = [];
  if (vinto) {
    if (typeof setTimeout === 'function') [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.25, 'triangle', 0.07), i * 130));
    annunciaVoce('Bonus complete!');
  } else beep(200, 0.5, 'sawtooth', 0.05);
}
function drawFineBonus() {
  ctx.fillStyle = 'rgba(4,8,22,.72)';
  ctx.fillRect(0, 0, W, H);
  center(bonus.vinto ? 'BONUS COMPLETE!' : bonus.end || 'TEMPO SCADUTO', 250, 56, bonus.vinto ? '#ffd23a' : '#ff6a5a');
  center(bonus.vinto ? 'TUTTI I POTERI!' : bonus.end ? 'senza poteri' : 'ne restavano ' + enemies.length, 310, 26, '#9fd');
  center('+' + bonus.punti + ' punti', 360, 30, '#fff');
}
function exitBonus() {
  const b = bonus,
    s = b.snap,
    clear = !enemies.length;
  if (clear) b.who.score += 5000;
  const won = players.reduce((a, p) => a + p.score, 0) - b.score;
  LV[lvl] = s.L;
  ({ grid, nr, camY, enemies, shots, bolts, items, fx, door, rainN, rainT, cp, bombsL, introT, pedane, ascensori } = s);
  players.forEach((p, i) => {
    Object.assign(p, s.pl[i]);
    p.hum = false;
    if (p.out) return;
    p.inv = 2;
    if (b.hit.includes(p)) losePowers(p);
    else if (clear) allPowers(p);
  });
  bonus = null;
  text(W / 2 - 110, camY + 150, (b.end ? b.end + ' SENZA POTERI' : clear ? 'TUTTI I POTERI!' : 'TEMPO!') + '  +' + won, '#ffd23a');
  beep(660, 0.4, 'triangle', 0.06);
}
