'use strict';
// HUMANITY 404 — protagonisti, comandi, bombe, oggetti e "Continua".
// ---------- creazione ----------
function mkPlayer(i) {
  return {
    idx: i,
    x: 0,
    y: 0,
    w: 20,
    h: 30,
    sa: 0,
    hold: null,
    hc: 0,
    vx: 0,
    vy: 0,
    face: i ? -1 : 1,
    ground: false,
    hp: 6,
    tapGiu: 0,
    giuT: 0,
    hum: false,
    dark: false,
    arma: armi[i] || 0,
    armaT: 0,
    serie: 0,
    serieT: 0,
    score: 0,
    inv: 0,
    shotCd: 0,
    sjT: 0,
    sbT: 0,
    oneT: 0,
    imT: 0,
    bombs: armi[i] ? 0 : 3,
    bomb: null,
    out: false,
    anim: 0,
    gift: 0,
    tpNext: TP_OGNI,
  };
}
// Torri: tre checkpoint (righe delle piattaforme). Ognuno fa cadere un'ondata e diventa il punto di rientro.
const CPS = [33, 24, 15];
let cp = 0;
const cpPlat = (i) => LV[lvl].plat.find(([r]) => r === CPS[i]);
function spawn(p) {
  p.slancio = p.nastro = p.scivola = 0;
  p.x = (p.idx ? 22 : 2) * T + 5;
  p.y = (nr - 1) * T - p.h;
  p.vx = p.vy = 0;
  p.inv = 2.5;
  if (cp > 0 && LV[lvl].rain) {
    const [r, a, b] = cpPlat(cp - 1);
    p.x = ((a + b) / 2) * T + (p.idx ? 24 : -16);
    p.y = r * T - p.h;
  }
}

// ---------- input ----------
function nearestE(p, pref) {
  let best = null,
    bd = 1e9;
  enemies.forEach((e) => {
    if (e.dead || e.st === 'held') return;
    const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y) * 1.5 - (pref && e.st === 'ball' ? 200 : 0);
    if (d < bd) {
      bd = d;
      best = e;
    }
  });
  return best;
}
function input(p) {
  if (Q.get('auto')) {
    const t = door ? { x: door.x, y: door.y, w: door.w, h: door.h, st: 'door' } : nearestE(p, true);
    if (!t) return {};
    const dx = t.x - p.x,
      dy = t.y + t.h - (p.y + p.h);
    const want = t.st === 'ball' || t.st === 'door' ? 0 : 120;
    return {
      l: dx < -want - 6,
      r: dx > want + 6,
      j: dy < -40 && p.ground && Math.random() < 0.08,
      s: t.st === 'door' || (t.st === 'walk' && Math.abs(dy) < 30 && Math.abs(dx) < 240),
      t: true,
      u: true,
      b: p.bomb
        ? nearestE(p) && Math.abs(nearestE(p).x - p.bomb.x) < 90 && Math.abs(nearestE(p).y - p.bomb.y) < 60
        : p.bombs > 0 && Math.random() < 0.02,
    };
  }
  return {
    l: tasto(p, 'l', keys),
    r: tasto(p, 'r', keys),
    j: tasto(p, 'j', hit),
    s: tasto(p, 's', keys),
    t: tasto(p, 's', hit),
    u: tasto(p, 'j', hit),
    d: tasto(p, 'd', hit),
    b: tasto(p, 'b', hit),
  };
}
// da soli valgono entrambi i gruppi di tasti
const tasto = (p, a, dove) => (players.length === 1 ? CTRL : [CTRL[p.idx]]).some((k) => dove[k[a]]);

// ---------- logica ----------
// dmg e' in mezzi cuori: 1 = colpo a distanza, 2 = contatto. Da principe oscuro ogni colpo vale un cuore intero.
function hurt(p, dmg) {
  if (p.inv > 0 || p.imT > 0 || p.out) return;
  if (bonus) {
    bonus.end = 'COLPITO!';
    bonus.hit.push(p);
    return;
  }
  if (p.hold) {
    liberaDa(p.hold, p);
    p.hold.st = 'ball';
    p.hold.vy = -200;
    p.hold = null;
  }
  p.hp -= p.dark ? 2 : dmg;
  p.serie = p.serieT = 0;
  p.inv = 2;
  shake = 0.25;
  beep(120, 0.4, 'sawtooth', 0.06);
  pop(p.x + 11, p.y + 14, '#7cf');
  if (p.hp > 0) return;
  const d = p.dark ? (p.idx ? 'dsal2' : 'dadam2') : null;
  ghost(d || (p.idx ? 'salomon' : 'adam'), d ? 6 : 10, p.x + 10, p.y + 30, 46, -p.face * 120, p.face);
  p.hp = 0;
  p.out = true;
  p.cont = puoContinuare() ? 9 : 0;
  p.dark = false;
  p.sjT = p.sbT = p.oneT = 0;
}
// Cinque nemici di fila (a pochi secondi l'uno dall'altro, senza farsi colpire) fanno cadere il cuore nero: chi lo raccoglie
// diventa principe oscuro finche' non finisce i cuori.
function serieOscura(p, e) {
  p.serie = p.serieT > 0 ? p.serie + 1 : 1;
  p.serieT = 6;
  if (p.serie < 5 || p.dark || items.some((i) => i.t === 'dk' && !i.dead)) return;
  p.serie = 0;
  items.push({ t: 'dk', x: e.x + e.w / 2 - 9, y: e.y + e.h / 2 - 9, w: 18, h: 18, vx: 0, vy: -260, life: 8 });
  text(e.x - 10, e.y - 20, '5 DI FILA!', '#c08bff');
}
// Due stili: 0 classica (raggio, piu' le bombe speciali con C), 1 Bomb Mode (bombe per Adam, disco per Salomon).
// Il raggio congela (e la sfera si lancia). Bombe e disco invece STORDISCONO al primo colpo e SPACCANO al secondo:
// un gruppo per volta, ma uno ogni secondo e mezzo e con i soli punti base, senza cibo.
// Contro boss e mini-boss solo danno (raggio 1 a colpo, bomba e disco 6), senza stordirli.
const ATTESA = 1.5,
  STORDITO = 3;
function spara(p) {
  p.sa = 0.22;
  if (p.dark) {
    // principe oscuro, qualunque arma abbia scelto: la mano d'ombra, un tocco e il nemico e' una sfera nera
    p.shotCd = 0.3;
    shots.push({ x: p.x + p.w / 2 + p.face * 22, y: p.y + 14, vx: p.face * 430, life: p.sbT > 0 ? 0.65 : 0.5, big: p.sbT > 0, dark: true, o: p });
    beep(240, 0.14, 'sawtooth', 0.05);
    return;
  }
  if (p.arma && !p.idx) {
    if (!p.bomb) {
      p.shotCd = ATTESA;
      tiraBomba(p);
    }
    return;
  }
  if (p.arma) {
    // disco: va e torna; finche' non torna non se ne lancia un altro
    if (shots.some((s) => s.disco && s.o === p)) return;
    p.shotCd = ATTESA;
    shots.push({
      disco: true,
      x: p.x + p.w / 2 + p.face * 14,
      y: p.y + 14,
      vx: p.face * 430,
      vy: 0,
      t: 0,
      life: 3,
      colpiti: new Set(),
      grande: p.armaT > 0,
      o: p,
    });
    beep(520, 0.15, 'sawtooth', 0.04);
    return;
  }
  p.shotCd = 0.26;
  for (const dy of p.armaT > 0 ? [5, 21] : [13])
    shots.push({ x: p.x + 11 + p.face * 12, y: p.y + dy, vx: p.face * 470, life: p.sbT > 0 ? 0.65 : 0.3, big: p.sbT > 0, o: p });
  beep(700, 0.07, 'square', 0.03);
}
// bomba lanciata ad arco, una alla volta
function tiraBomba(p) {
  p.bomb = { x: p.x + p.w / 2 - 8 + p.face * 8, y: p.y, w: 16, h: 16, vx: p.face * 230, vy: -330, t: 0, o: p, grande: p.armaT > 0 };
  bombsL.push(p.bomb);
  beep(300, 0.1, 'triangle', 0.05);
}
// Colpo di bomba o disco su un nemico. 'verso' serve allo scudo (le bombe lo aggirano). Torna true se il nemico va in pezzi.
function stordisci(e, p, danno, verso) {
  if (e.dead || e.st === 'held') return false;
  if (e.vicino) {
    colpisciVicino(e, 1, p);
    return false;
  }
  if (e.t === 'boss' || e.t === 'c') {
    e.hp -= danno;
    e.flash = 0.2;
    if (e.hp <= 0) (e.t === 'boss' ? bossDown : capoDown)(e, p);
    return false;
  }
  if (e.st !== 'walk' || (e.t === 'a' && !e.senza && !(e.corazza > 0) && verso && verso * e.dir < 0)) return false;
  if (e.corazza > 0) {
    scorazza(e);
    return false;
  }
  if (e.stordito > 0 || p.oneT > 0 || p.dark) {
    killBot(e, { owner: p, chain: 0, vx: (verso || 0) * 200 });
    return true;
  }
  e.stordito = STORDITO;
  e.flash = 0.12;
  e.act = null;
  e.vx = 0;
  e.ch = 0;
  beep(600, 0.12, 'triangle', 0.05);
  return false;
}
function detonate(b, p) {
  if (b.dead) return;
  b.dead = true;
  if (p) p.bomb = null;
  const cx = b.x + 8,
    cy = b.y + 8,
    R = b.grande ? 135 : 90;
  fx.push({ k: 'boom', key: 'bomba', x: cx, y: cy, vy: 0, th: R * 2, life: 0.45, l0: 0.45 });
  shake = 0.3;
  beep(70, 0.4, 'sawtooth', 0.08);
  let rotti = 0;
  enemies.forEach((e) => {
    const dx = Math.max(e.x - cx, 0, cx - e.x - e.w),
      dy = Math.max(e.y - cy, 0, cy - e.y - e.h);
    if (Math.hypot(dx, dy) <= R && stordisci(e, p, 6)) rotti++;
  });
  if (rotti > 1) multi(rotti);
  bolts = bolts.filter((q) => Math.hypot(q.x - cx, q.y - cy) > R);
}
function bombaStep(b, dt) {
  b.vy = Math.min(b.vy + G * dt, 700);
  moveBody(b, dt);
  b.t += dt;
  if (b.hitX) b.vx = -b.vx * 0.5;
  if (b.ground) b.vx = 0;
  if (b.t > 1.3 || enemies.some((e) => !e.dead && (e.st === 'walk' || e.t === 'boss' || e.t === 'c') && ov(b, e))) detonate(b, b.o);
}
// Il disco: in andata finche' non ha fatto la sua strada o tocca un muro, poi torna in mano. Colpisce una volta per passata,
// quindi chi e' preso all'andata e ripreso al ritorno va in pezzi con un lancio solo. Boss e mini-boss contano una volta per lancio.
function discoStep(s, dt) {
  const p = s.o,
    r = s.grande ? 20 : 13;
  s.t += dt;
  s.life -= dt;
  if (!s.torna && (s.t > (s.grande ? 0.62 : 0.45) || tile(Math.floor((s.x + Math.sign(s.vx) * r) / T), Math.floor(s.y / T)) === '#')) {
    s.torna = true;
    s.colpiti = new Set([...s.colpiti].filter((e) => e.t === 'boss' || e.t === 'c' || e.vicino));
  }
  if (s.torna) {
    const dx = p.x + p.w / 2 - s.x,
      dy = p.y + 14 - s.y,
      d = Math.hypot(dx, dy) || 1;
    s.vx = (dx / d) * 470;
    s.vy = (dy / d) * 470;
    if (d < 20 || p.out) s.life = 0;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (wraps()) wrapPos(s);
  enemies.forEach((e) => {
    if (e.dead || s.colpiti.has(e) || !ov({ x: s.x - r, y: s.y - r, w: r * 2, h: r * 2 }, e)) return;
    s.colpiti.add(e);
    fx.push({ k: 'boom', key: 'disco', x: e.x + e.w / 2, y: e.y + e.h / 2, vy: 0, th: 48, life: 0.3, l0: 0.3 });
    if (stordisci(e, p, 6, Math.sign(s.vx))) {
      s.rotti = (s.rotti || 0) + 1;
      if (s.rotti > 1) multi(s.rotti);
    }
  });
}
function throwBall(p) {
  const e = p.hold;
  p.hold = null;
  e.st = 'roll';
  e.owner = p;
  e.bounce = 0;
  e.rollT = 6;
  e.chain = 0;
  e.percorso = 0;
  e.calore = 0;
  e.spenta = false;
  e.vx = p.face * 360;
  e.vy = -120;
  p.sa = 0.22;
  e.x = p.x + (p.face > 0 ? p.w + 2 : -e.w - 2);
  e.y = p.y + p.h - e.h - 2;
  if (tile(Math.floor((e.x + (p.face > 0 ? e.w : 0)) / T), Math.floor((e.y + e.h / 2) / T)) === '#') e.x = p.x;
  beep(260, 0.15, 'square', 0.05);
}
function ghost(key, f, x, y, th, vx, face) {
  fx.push({ k: 'spr', key, f, x, y, th, vx, vy: -330, rot: 0, vr: vx < 0 ? -6 : 6, face: face < 0, life: 1.1 });
}
function burst(x, y, th) {
  fx.push({ k: 'burst', x, y, th: th || 40, life: 0.35, l0: 0.35 });
}
function pop(x, y, col) {
  for (let i = 0; i < 14; i++) fx.push({ k: 'p', x, y, vx: rnd(-160, 160), vy: rnd(-220, 60), life: rnd(0.3, 0.7), col });
}
function text(x, y, s, col) {
  fx.push({ k: 't', x, y, vy: -40, life: 0.9, s, col: col || '#fff' });
}
// Serie di uccisioni con una sfera lanciata (come in Snow Bros): dal secondo nemico cade un piatto, sempre piu' ricco.
// Numeri dei piatti: 0 suppli', 1 cacio e pepe, 2 carbonara, 3 amatriciana, 4 maritozzo, 5 pizza, 6 lasagna, 7 cannolo, 8 gelato, 9 tiramisu'.
const FOOD = [
  [500, [0, 4]],
  [1000, [7, 8]],
  [2000, [9, 5]],
  [4000, [1, 3]],
  [8000, [2, 6]],
];
function dropFood(x, y, chain) {
  if (chain < 2 || LV[lvl].bonus) return;
  const [pts, dishes] = FOOD[Math.min(chain - 2, FOOD.length - 1)];
  items.push({ t: 'food', f: dishes[Math.floor(Math.random() * dishes.length)], pts, x: x - 9, y: y - 9, w: 18, h: 18, vx: 0, vy: -320, life: 9 });
}
function dropItem(x, y) {
  if (LV[lvl].bonus || LV[lvl].segreto) return;
  const lt = letteraDovuta();
  if (lt >= 0) {
    items.push({ t: 'let', k: lt, x: x - 9, y: y - 9, w: 18, h: 18, vx: 0, vy: -220, life: 15 });
    return;
  }
  if (bonusDovuto()) {
    items.push({ t: 'pg', x: x - 9, y: y - 9, w: 18, h: 18, vx: 0, vy: -200, life: 12 });
    return;
  }
  if (Math.random() > 0.28) return;
  const q = Math.random(),
    t = q < 0.05 ? 'zp' : q < 0.15 ? 'mr' : ['sj', 'sb', 'bm', 'im'][Math.floor(Math.random() * (Math.random() < 0.15 ? 4 : 3))];
  items.push({ t, x: x - 9, y: y - 9, w: 18, h: 18, vx: 0, vy: -200, life: 9 });
}
// Il potere appena preso si vede in grande per un attimo, senza fermare il gioco.
function annuncia(t, p) {
  fx = fx.filter((f) => f.k !== 'ann');
  fx.push({ k: 'ann', t, chi: players.indexOf(p), life: 1.8, still: true });
}
// Fulmine: distrugge tutti i nemici sullo schermo (mini-boss e boss esclusi) e i loro colpi.
function zap(p) {
  shake = 0.5;
  beep(90, 0.6, 'sawtooth', 0.09);
  bolts = [];
  players.forEach((q) => {
    q.hold = null;
  });
  enemies.forEach((e) => {
    if (e.dead || e.t === 'boss' || e.t === 'c' || e.vicino) return;
    burst(e.x + e.w / 2, e.y + e.h / 2, 60);
    killBot(e, { owner: p, chain: 0, vx: 0 });
  });
}
// Si attraversano solo le piattaforme sottili (e le rampe): muri, blocchi pieni e ultimo piano reggono.
function scendi(p) {
  if (!p.rampa) {
    const r = Math.floor((p.y + p.h + 1) / T);
    if (r >= nr - 1) return false;
    for (let c = Math.floor(p.x / T); c <= Math.floor((p.x + p.w - 0.01) / T); c++) if (tile(c, r) === '#') return false;
  }
  p.y += 2;
  p.vy = 120;
  p.ground = false;
  p.rampa = null;
  p.giuT = 0.25;
  beep(240, 0.1, 'triangle', 0.03);
  return true;
}
function updPlayer(p, dt) {
  if (p.out) return;
  const I = input(p),
    sp = 165;
  p.armaT -= dt;
  p.inv = Math.max(0, p.inv - dt);
  p.sa -= dt;
  p.hc -= dt;
  p.shotCd -= dt;
  p.sjT -= dt;
  p.sbT -= dt;
  p.oneT -= dt;
  p.imT -= dt;
  p.serieT -= dt;
  let verso = (I.r ? 1 : 0) - (I.l ? 1 : 0);
  if (p.capovolto) {
    if (verso === p.capovolto) verso = -verso;
    else p.capovolto = 0;
  }
  p.vx = verso * sp;
  if (verso) p.face = verso;
  if (p.vx) p.anim += dt * 12;
  if (I.j && p.ground) {
    p.vy = p.sjT > 0 ? -745 : -610;
    beep(330, 0.1, 'triangle', 0.03);
  }
  // due volte giu' per scendere di un piano
  p.tapGiu -= dt;
  p.giuT -= dt;
  if (I.d) {
    if (p.tapGiu > 0 && p.ground && scendi(p)) p.tapGiu = 0;
    else p.tapGiu = 0.35;
  }
  p.vy = Math.min(p.vy + G * dt, 720);
  moveBody(p, dt);
  if (p.hold) {
    if (I.t && p.hc <= 0) throwBall(p);
  } else if (I.s && p.shotCd <= 0 && p.hum) {
    p.shotCd = 0.4;
    p.sa = 0.25;
    shots.push({ x: p.x + 11 + p.face * 30, y: p.y + 13, vx: p.face * 620, life: 0.45, lance: true, o: p });
    beep(1180, 0.12, 'sawtooth', 0.04);
  } else if (I.s && p.shotCd <= 0) spara(p);
  if (I.b && !p.arma && p.bombs > 0 && !p.bomb && !p.hold && !p.hum) {
    p.bombs--;
    p.sa = 0.22;
    tiraBomba(p);
  } // classica: la bomba speciale
  enemies.forEach((e) => {
    if (e.dead || !ov(p, e)) return;
    if (e.st === 'ball') {
      if (!p.hold) {
        e.st = 'held';
        e.owner = p;
        p.hold = e;
        p.hc = 0.25;
        beep(520, 0.1, 'triangle', 0.05);
      }
    } else if (e.st === 'walk' && e.act !== 'stun' && !e.ch && !(e.stordito > 0) && ov(p, e, 4)) hurt(p, 2);
  });
  if (door && I.u && state === 'play' && ov(p, door)) {
    state = 'clear';
    timer = 2.2;
    players.forEach((q) => {
      q.score += 1000;
    });
    beep(660, 0.4, 'triangle', 0.06);
  }
  items.forEach((it) => {
    if (it.dead || !ov(p, it)) return;
    it.dead = true;
    if (it.t === 'food') {
      p.score += it.pts;
      if (it.gift) p.gift += it.pts;
      text(p.x - 10, p.y - 10, '+' + it.pts, '#ffd23a');
      beep(1040, 0.12, 'triangle', 0.05);
      return;
    }
    if (it.t === 'sj') p.sjT = 15;
    if (it.t === 'sb') p.sbT = 15;
    if (it.t === 'bm') {
      if (p.arma) p.armaT = 15;
      else p.bombs += 3;
    }
    if (it.t === 'im') p.imT = 20;
    if (it.t === 'mr') p.oneT = 12;
    if (it.t === 'zp') zap(p);
    if (it.t === 'let') {
      lettere[it.k] = true;
      p.score += 500;
      text(p.x - 20, p.y - 10, lettere.every(Boolean) ? 'BOSS! Il giardino ti aspetta' : 'LETTERA ' + 'BOSS'[it.k], '#ffd23a');
      beep(1200, 0.25, 'triangle', 0.06);
      return;
    }
    if (it.t === 'pg') wantBonus = p;
    else annuncia(it.t, p);
    if (it.t === 'life') p.hp = Math.min(10, p.hp + 2);
    if (it.t === 'dk') p.dark = true;
    p.score += 50;
    beep(880, 0.15, 'triangle', 0.05);
    text(
      p.x - 20,
      p.y - 10,
      {
        sj: 'SUPER SALTO',
        sb: 'SUPER PALLA',
        bm: 'BOMBE',
        im: 'IMMORTALE 20s',
        life: '+1 CUORE',
        dk: 'PRINCIPE OSCURO!',
        mr: 'UN SOLO COLPO',
        zp: 'FULMINE!',
        pg: 'BONUS STAGE!',
      }[it.t],
      '#7cf',
    );
  });
}
// Continua da sala giochi: chi ha finito le vite ha 9 secondi per premere il proprio numero (1 o 2).
function contStep(dt) {
  players.forEach((p) => {
    if (!p.out || !(p.cont > 0)) return;
    p.cont -= dt;
    if ((players.length === 1 ? [1, 2] : [p.idx + 1]).some((n) => hit['Digit' + n] || hit['Numpad' + n]) && puoContinuare()) {
      spendiGettone();
      p.out = false;
      p.cont = 0;
      p.hp = 6;
      p.sjT = p.sbT = p.oneT = 0;
      spawn(p);
      beep(660, 0.3, 'triangle', 0.06);
    }
  });
}
