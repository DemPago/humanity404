'use strict';
// HUMANITY 404 — i cinque boss: mosse e pose.
// Ogni boss: un attacco si prepara (posa di avviso), parte, poi c'e' una pausa. Da stordito ('stun') e' il momento di colpirlo.
const bAct = (e, act, t) => {
  e.act = act;
  e.actT = t;
};
const bEnd = (e, pausa) => {
  e.act = null;
  e.cd = pausa;
};
// I boss sono disegnati piu' grandi delle mosse originali: i colpi partono piu' larghi, ma alla stessa altezza da terra.
let bMano = null;
const INGR = 1.45;
function bShot(x, y, vx, vy, k, life, g) {
  const e = bMano;
  if (e) {
    x = e.x + e.w / 2 + (x - e.x - e.w / 2) * INGR;
    if (y < e.y + e.h - 30) y += e.h - e.h0;
  }
  bolts.push({ x, y, vx, vy, k, life, g });
}
const bFloor = (e) => (nr - 1) * T - e.h;
const bMid = (e) => e.x + e.w / 2;
// colpo mirato al giocatore, con uno scarto in radianti
function bAim(x, y, near, off, sp, k) {
  const e = bMano;
  if (e) {
    x = e.x + e.w / 2 + (x - e.x - e.w / 2) * INGR;
    y = e.y + e.h - (e.y + e.h - y) * INGR;
  }
  const a = Math.atan2(near.y - y, near.x - x) + off;
  bolts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, k, life: 4 });
}
function bSky(near) {
  for (let k = -2; k <= 2; k++) bolts.push({ x: near.x + 10 + k * 56, y: camY + T + 6, vx: 0, vy: 220, k: 'sky', life: 3.2 });
}
// salto verso il giocatore; ritorna true finche' e' in aria
function bLeap(e, dt, waveList) {
  moveBody(e, dt);
  if (e.hitX) e.vx = 0;
  if (!e.ground) return true;
  shake = 0.4;
  waveList.forEach((v) => waves(e, v));
  bAct(e, 'stun', 1.2);
  return false;
}
function bJump(e, near, vy) {
  e.act = 'leap';
  e.vy = vy;
  e.vx = near ? Math.max(-260, Math.min(260, (near.x - bMid(e)) * 1.2)) : e.dir * 160;
  e.ground = false;
  beep(200, 0.25, 'square', 0.06);
}
// chi fluttua: oscilla fino a 'alto' pixel sopra il pavimento, da un muro all'altro
function bHover(e, dt, sp, alto) {
  e.vy = 0;
  e.fl = (e.fl || 0) + dt;
  e.x += e.dir * sp * dt;
  if (e.x < T || e.x + e.w > W - T) {
    e.dir = -e.dir;
    e.x = Math.max(T, Math.min(W - T - e.w, e.x));
  }
  e.y = bFloor(e) - alto * (1 - Math.cos(e.fl * 1.3));
}
function bSink(e, dt) {
  e.vy = 0;
  e.y += Math.min(Math.max(0, bFloor(e) - e.y), 420 * dt);
}

// Firewall (cerbero): alterna soffio, balzo e fuoco a terra; di coda se gli arrivi alle spalle.
function cerbero(e, dt, near) {
  const cx = bMid(e);
  if (e.act === 'leap') {
    bLeap(e, dt, [210]);
    return;
  }
  e.vx = 0;
  e.tailCd = (e.tailCd || 0) - dt;
  if (e.act) {
    e.actT -= dt;
    moveBody(e, dt);
    if (e.actT > 0) return;
    if (e.act === 'roar') {
      // tre fiammate dalle tre teste, verso di te
      bAct(e, 'breath', 0.6);
      beep(160, 0.5, 'sawtooth', 0.07);
      if (near) for (const a of [-0.3, 0, 0.3]) bAim(cx + e.dir * 58, e.y + 36, near, a, 260, 'fire');
    } else if (e.act === 'crouch') bJump(e, near, -640);
    else if (e.act === 'ground') {
      for (const v of [180, 300]) bShot(cx + e.dir * 50, e.y + e.h - 10, e.dir * v, 0, 'fire', 1.6);
      beep(120, 0.5, 'sawtooth', 0.07);
      bAct(e, 'burn', 0.5);
    } else if (e.act === 'turn') {
      bAct(e, 'tail', 0.35);
      bShot(cx - e.dir * 50, e.y + e.h - 26, -e.dir * 230, 0, 'fire', 0.45);
      beep(300, 0.2, 'square', 0.05);
    } else bEnd(e, e.act === 'stun' ? 0.5 : rnd(1, 1.7));
    return;
  }
  if (near) {
    const dietro = (near.x - cx) * e.dir < -30 && Math.abs(near.x - cx) < 150 && Math.abs(near.y - e.y - 50) < 80;
    if (dietro && e.tailCd <= 0) {
      bAct(e, 'turn', 0.3);
      e.tailCd = 3.5;
      moveBody(e, dt);
      return;
    }
    toward(e, near);
  }
  e.vx = near && Math.abs(near.x - cx) > 110 ? e.dir * (e.hp < e.maxHp / 2 ? 95 : 60) : 0;
  moveBody(e, dt);
  if (e.cd <= 0 && near && e.ground) {
    e.mossa = ((e.mossa || 0) % 3) + 1;
    const a = ['roar', 'crouch', 'ground'][e.mossa - 1];
    bAct(e, a, a === 'crouch' ? 0.55 : 0.7);
    if (a === 'roar') beep(90, 0.6, 'sawtooth', 0.08);
  }
}

// Forgia-9: martellata, salto e lancio di ingranaggi; chele se gli stai addosso.
function forgia(e, dt, near) {
  const cx = bMid(e);
  if (e.act === 'leap') {
    bLeap(e, dt, [190, 290]);
    return;
  }
  e.vx = 0;
  e.clawCd = (e.clawCd || 0) - dt;
  if (e.act) {
    e.actT -= dt;
    moveBody(e, dt);
    if (e.actT > 0) return;
    if (e.act === 'crouch' && e.raggiungi && near) {
      e.raggiungi = false;
      e.act = 'leap';
      balzo(e, near);
    } else if (e.act === 'crouch') bJump(e, near, -620);
    else if (e.act === 'raise') {
      waves(e, 240);
      bAct(e, 'slam', 0.5);
    } else if (e.act === 'windup') {
      for (const v of [100, 190, 280]) bShot(cx + e.dir * 40, e.y + 30, e.dir * v, -420, 'gear', 3.5, 900);
      beep(240, 0.2, 'square', 0.05);
      bAct(e, 'throw', 0.45);
    } else if (e.act === 'grab') {
      bShot(cx + e.dir * 56, e.y + 52, e.dir * 190, 0, 'slash', 0.35);
      beep(320, 0.2, 'square', 0.05);
      bAct(e, 'claw', 0.35);
    } else bEnd(e, e.act === 'stun' ? 0.5 : rnd(1, 1.6));
    return;
  }
  toward(e, near);
  if (near && e.ground && inAlto(e, near, dt)) {
    e.raggiungi = true;
    bAct(e, 'crouch', 0.5);
    moveBody(e, dt);
    return;
  }
  if (near && e.clawCd <= 0 && Math.abs(near.x - cx) < 130 && Math.abs(near.y - e.y - 50) < 70) {
    bAct(e, 'grab', 0.45);
    e.clawCd = 3;
    moveBody(e, dt);
    return;
  }
  e.vx = near && Math.abs(near.x - cx) > 120 ? e.dir * 48 : 0;
  moveBody(e, dt);
  if (e.cd <= 0 && near && e.ground) {
    e.mossa = ((e.mossa || 0) % 3) + 1;
    const a = ['raise', 'crouch', 'windup'][e.mossa - 1];
    bAct(e, a, a === 'raise' ? 0.8 : 0.55);
  }
}

// Panopticon: fluttua, mira col grande occhio, sgancia due spie e fa una scansione; dopo la scansione si surriscalda.
function panopticon(e, dt, near) {
  const cx = bMid(e);
  if (e.act === 'stun') {
    bSink(e, dt);
    e.actT -= dt;
    if (e.actT <= 0) {
      e.fl = 0;
      bEnd(e, 0.8);
    }
    return;
  }
  if (!e.act) {
    bHover(e, dt, 80, 70);
    if (e.cd <= 0 && near) {
      e.mossa = ((e.mossa || 0) % 3) + 1;
      const a = ['aim', 'spyW', 'scanW'][e.mossa - 1];
      bAct(e, a, a === 'aim' ? 0.5 : 0.6);
      e.dir = near.x > cx ? 1 : -1;
    }
    return;
  }
  e.vy = 0;
  e.actT -= dt;
  if (e.actT > 0) return;
  if (e.act === 'aim') {
    bAct(e, 'charge', 0.45);
    beep(600, 0.4, 'triangle', 0.05);
  } else if (e.act === 'charge') {
    for (let k = 0; k < 7; k++) bShot(cx + e.dir * (20 + k * 24), e.y + 40, e.dir * 340, 0, 'eye', 2.2);
    bAct(e, 'beam', 0.5);
    beep(260, 0.25, 'sawtooth', 0.05);
  } else if (e.act === 'spyW') {
    if (near) for (const d of [-1, 1]) bAim(cx + d * 55, e.y + 30, near, 0, 180, 'drone');
    bAct(e, 'spy', 0.5);
    beep(350, 0.2, 'square', 0.05);
  } else if (e.act === 'scanW') {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283 + 0.2;
      bShot(cx, e.y + 40, Math.cos(a) * 170, Math.sin(a) * 170, 'plasma', 3);
    }
    bAct(e, 'scan', 0.6);
    beep(420, 0.4, 'triangle', 0.06);
  } else if (e.act === 'scan') bAct(e, 'stun', 1.8);
  else bEnd(e, rnd(1.2, 1.8));
}

// Satellite-X: si teletrasporta, chiama il bombardamento o spara; poi ricarica i pannelli ed e' vulnerabile.
function satellite(e, dt, near) {
  e.vx = 0;
  moveBody(e, dt);
  if (!e.act) {
    if (e.cd <= 0 && near) {
      bAct(e, 'vanish', 0.4);
      beep(700, 0.3, 'triangle', 0.04);
    }
    return;
  }
  e.actT -= dt;
  if (e.actT > 0) return;
  const cx = bMid(e);
  if (e.act === 'vanish') {
    const xs = [3, 12, 21].map((c) => c * T - e.w / 2 + 16).filter((x) => !near || Math.abs(x - near.x) > 170);
    e.x = Math.max(T, Math.min(W - T - e.w, xs.length ? xs[Math.floor(Math.random() * xs.length)] : e.x));
    e.y = bFloor(e);
    e.vy = 0;
    toward(e, near);
    bAct(e, 'appear', 0.4);
  } else if (e.act === 'appear') {
    e.mossa = ((e.mossa || 0) % 3) + 1;
    const a = ['dishW', 'aimW', 'panels'][e.mossa - 1];
    bAct(e, a, a === 'panels' ? 0.9 : 0.7);
  } else if (e.act === 'dishW') {
    if (near) bSky(near);
    bAct(e, 'dish', 0.5);
    beep(260, 0.25, 'sawtooth', 0.05);
  } else if (e.act === 'aimW') {
    toward(e, near);
    if (near) for (const a of [-0.44, -0.22, 0, 0.22, 0.44]) bAim(cx + e.dir * 50, e.y + 62, near, a, 310, 'sky');
    bAct(e, 'fire', 0.45);
    beep(500, 0.2, 'sawtooth', 0.05);
  } else if (e.act === 'panels') bAct(e, 'stun', 1.3);
  else bEnd(e, e.act === 'stun' ? 0.2 : 0.4);
}

// A.I.D.A.: tre forme (occhio volante, corazzata, ologramma), due attacchi ciascuna.
function aida(e, dt, near) {
  const cx = bMid(e),
    fm = e.form || 0;
  if (e.act === 'leap') {
    bLeap(e, dt, [220]);
    return;
  }
  e.vx = 0;
  if (e.act === 'stun') {
    if (fm === 1) moveBody(e, dt);
    else bSink(e, dt);
    e.actT -= dt;
    if (e.actT <= 0) {
      e.fl = 0;
      bEnd(e, 0.8);
    }
    return;
  }
  if (!e.act) {
    if (fm === 1) {
      toward(e, near);
      e.vx = near && Math.abs(near.x - cx) > 130 ? e.dir * 55 : 0;
      moveBody(e, dt);
    } else bHover(e, dt, fm === 2 ? 70 : 55, fm === 2 ? 60 : 40);
    if (e.cd <= 0 && near) {
      e.mossa = (e.mossa || 0) + 1;
      e.dir = near.x > cx ? 1 : -1;
      bAct(e, 'charge', 0.6);
    }
    return;
  }
  if (fm === 1) moveBody(e, dt);
  else e.vy = 0;
  e.actT -= dt;
  if (e.actT > 0) return;
  if (e.act === 'charge') {
    const alt = e.mossa % 2 === 0;
    bAct(e, 'attack', 0.45);
    beep(260, 0.25, 'sawtooth', 0.05);
    if (!near) return;
    if (fm === 0) {
      for (const a of alt ? [-0.35, 0, 0.35] : [-0.12, 0.12]) bAim(cx, e.y + 40, near, a, alt ? 240 : 280, 'plasma');
    } else if (fm === 1) {
      if (alt) bJump(e, near, -600);
      else {
        for (let k = 0; k < 4; k++) bShot(cx + e.dir * 30, e.y + 30, e.dir * (150 + k * 55), -380, 'rocket', 3.5, 650);
        bAim(cx, e.y + 30, near, 0, 270, 'plasma');
      }
    } else if (alt) bSky(near);
    else {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * 6.283;
        bShot(cx, e.y + 40, Math.cos(a) * 200, Math.sin(a) * 200, 'glitch', 3);
      }
      if (Math.random() < 0.6) {
        burst(cx, e.y + 40, 50);
        e.x = Math.max(40, Math.min(W - 40 - e.w, near.x + rnd(-200, 200)));
      }
    }
  } else if (e.mossa % 4 === 0) bAct(e, 'stun', 1.5);
  else bEnd(e, rnd(1, 1.6));
}

// L'A.I.D.A. del 6-10 ha in piu' due mosse, una ogni tre attacchi, a turno.
// Riscrive le pagine: la piattaforma sotto di te e un'altra si sgretolano (poi ricompaiono).
function cancella(near) {
  const piano = LV[lvl].plat,
    piedi = Math.round((near.y + near.h) / T),
    col = Math.floor((near.x + near.w / 2) / T);
  const dista = ([r, a, b]) => Math.abs(r - piedi) * 10 + Math.max(0, a - col, col - b);
  const libere = piano.filter(([r, a]) => !pedane.some((q) => q.r === r && q.a === a)).sort((p, q) => dista(p) - dista(q));
  const altre = libere.slice(1),
    scelte = libere.slice(0, 1).concat(altre.length ? [altre[Math.floor(Math.random() * altre.length)]] : []);
  for (const [r, a, b] of scelte) pedane.push({ tipo: 'friabile', r, a, b, t: 0.9, via: 0, effimera: true });
  text(near.x - 30, near.y - 20, 'RISCRIVO!', '#c58bff');
  shake = 0.4;
  beep(90, 0.7, 'sawtooth', 0.07);
}
// Richiama due classici dalle sue pagine (mai piu' di due insieme).
const EVOCATI = ['dr', 'sh', 'pn', 'lu'];
function evoca(e) {
  const liberi = 2 - enemies.filter((o) => !o.dead && EVOCATI.includes(o.t)).length;
  // in campo restano al massimo quattro aiutanti: se e' pieno, i robot lasciano il posto ai classici
  const robot = enemies.filter((o) => o !== e && !o.dead && o.st === 'walk' && !EVOCATI.includes(o.t)),
    troppi = enemies.filter((o) => o !== e && !o.dead).length + liberi - 4;
  robot.slice(0, Math.max(0, troppi)).forEach((o) => {
    o.dead = true;
    burst(o.x + o.w / 2, o.y + o.h / 2, 40);
  });
  const posto = 4 - enemies.filter((o) => o !== e && !o.dead).length;
  for (let i = 0; i < Math.min(liberi, posto); i++) {
    const m = mkEnemy(EVOCATI[Math.floor(Math.random() * EVOCATI.length)], 2, i ? 19 : 5);
    m.volo = true;
    enemies.push(m);
    burst(m.x + m.w / 2, m.y + m.h / 2, 50);
  }
  text(e.x, e.y - 10, 'TORNATE, PERSONAGGI MIEI!', '#c58bff');
  beep(420, 0.6, 'triangle', 0.06);
}
function aidaFinale(e, dt, near) {
  if (e.act === 'charge' && e.actT <= dt && e.mossa % 3 === 0 && near) {
    e.spec = (e.spec || 0) + 1;
    bAct(e, 'attack', 0.7);
    if (e.spec % 2) cancella(near);
    else evoca(e);
    return;
  }
  aida(e, dt, near);
}
// Un boss per zona. w/h: rettangolo di gioco; th: altezza a schermo del primo fotogramma.
// Le pose sono [foglio, fotogramma]; walk e' l'animazione mentre si muove.
const giro = (n) => Array.from({ length: n }, (_, i) => [1, i]);
const BOSSES = [
  {
    key: 'cerb',
    ai: cerbero,
    w: 116,
    h: 80,
    th: 96,
    walk: giro(6),
    idle: [2, 0],
    hit: [2, 5],
    dead: [2, 7],
    acts: { stun: [2, 6], roar: [2, 1], breath: [2, 2], ground: [2, 3], burn: [2, 3], turn: [2, 0], tail: [2, 4], crouch: [1, 6], leap: [1, 7] },
  },
  {
    key: 'forg',
    ai: forgia,
    w: 100,
    h: 100,
    th: 108,
    walk: giro(6),
    idle: [2, 0],
    hit: [2, 5],
    dead: [2, 7],
    acts: { stun: [2, 6], crouch: [1, 6], leap: [1, 7], raise: [2, 1], slam: [2, 2], windup: [2, 0], throw: [2, 3], grab: [2, 0], claw: [2, 4] },
  },
  {
    key: 'pan',
    ai: panopticon,
    w: 100,
    h: 100,
    th: 112,
    walk: giro(5),
    idle: [2, 0],
    hit: [2, 5],
    dead: [2, 7],
    acts: { stun: [2, 6], aim: [1, 5], charge: [2, 1], beam: [2, 2], spyW: [2, 3], spy: [2, 3], scanW: [2, 4], scan: [2, 4] },
  },
  {
    key: 'stl',
    ai: satellite,
    w: 110,
    h: 84,
    th: 90,
    walk: giro(6),
    idle: [2, 0],
    hit: [2, 5],
    dead: [2, 7],
    fermo: true,
    acts: { stun: [2, 6], vanish: [1, 6], appear: [1, 7], dishW: [2, 4], dish: [2, 4], aimW: [2, 0], fire: [2, 3], panels: [2, 1] },
  },
  // A.I.D.A.: il foglio e' la forma, i fotogrammi sono fermo, moto, carica, attacco, colpito, sconfitto
  {
    key: 'aid',
    ai: aida,
    w: 100,
    h: 100,
    th: 114,
    walk: [
      [0, 0],
      [0, 1],
    ],
    idle: [0, 0],
    hit: [0, 4],
    dead: [0, 5],
    fermo: true,
    acts: { stun: [0, 4], charge: [0, 2], attack: [0, 3], leap: [0, 1] },
    forma: (e) => Math.min(2, (e.form || 0) + 1),
  }, // qui resta angelo
];
// al 6-10 e' nera e viola fin dall'inizio
BOSSES.push(Object.assign({}, BOSSES[4], { ai: aidaFinale, forma: () => 3 }));
// disegno una volta e mezza; il rettangolo di gioco cresce meno in altezza, cosi' si riesce ancora a scavalcarli
BOSSES.forEach((b) => {
  b.h0 = b.h;
  b.w = Math.round(b.w * 1.35);
  b.h = Math.round(b.h * 1.15);
  b.th = Math.round(b.th * 1.5);
});
const bossArt = () => BOSSES[zoneOf(lvl)];
const bossSheet = (e, s) => bossArt().key + (s || (bossArt().forma ? bossArt().forma(e) : (e.form || 0) + 1)); // foglio 0 = quello della forma attuale
