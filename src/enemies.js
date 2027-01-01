'use strict';
// HUMANITY 404 — nemici, mini-boss, boss e loro sprite.
// Vita dei boss contata in "colpi di ruota" (una sfera lanciata che li prende). Un colpo vale COLPO punti:
// uno sparo ne toglie 1 (2 con le super sfere), una bomba due colpi.
const COLPO = 4,
  COLPI = { boss: 10, c: 3, vic: 5, din: 2, don: 2 };
function mkEnemy(t, r, c) {
  const S = {
      boss: [100, 100],
      c: [62, 90],
      p: [34, 20],
      a: [28, 34],
      d: [30, 26],
      j: [24, 28],
      f: [28, 34],
      m: [34, 36],
      n: [36, 22],
      k: [26, 34],
      r: [40, 22],
      t: [26, 42],
      y: [30, 28],
      g: [30, 32],
      ...Object.fromEntries(Object.entries(NUOVI).map(([k, v]) => [k, [v.w, v.h]])),
      u: [24, 40],
      i: [24, 40],
      b: [28, 40],
      l: [24, 40],
      h: [24, 36],
      v: [28, 30],
      x: [26, 36],
      q: [30, 28],
    }[t] || [24, 30],
    w = S[0],
    h = S[1],
    hp = t === 'boss' ? 50 : t === 'c' ? 26 : 1;
  return {
    t,
    x: c * T + (T - w) / 2,
    y: t === 'p' ? r * T : (r + 1) * T - h,
    w,
    h,
    vx: 0,
    vy: 0,
    dir: Math.random() < 0.5 ? -1 : 1,
    st: 'walk',
    ch: 0,
    chT: 0,
    ballT: 0,
    cd: rnd(1, 2.5),
    bounce: 0,
    sf: 0,
    hp,
    maxHp: hp,
    flash: 0,
    ground: false,
    chain: 0,
    owner: null,
    t0: Math.random() * 9,
    spawnCd: 5,
    hang: t === 'p',
    act: null,
    actT: 0,
    dv: 0,
  };
}
function killBot(e, by) {
  if (e.dead) return;
  e.dead = true;
  ghost(sprDef(e).k, sprDef(e).ko, e.x + e.w / 2, e.y + e.h, sprDef(e).th, (by.vx || 0) * 0.6, 1);
  burst(e.x + 12, e.y + 14, 44);
  const o = by.owner;
  by.chain++;
  if (by.chain >= 2) multi(by.chain);
  const pts = Math.min(1600, 100 * 2 ** (by.chain - 1)) * (by.calore === 2 ? 2 : 1);
  if (o) o.score += pts;
  if (o && !LV[lvl].bonus) serieOscura(o, e);
  text(e.x, e.y, '+' + pts, '#ffd23a');
  pop(e.x + 12, e.y + 13, '#ff6a3a');
  dropItem(e.x + 12, e.y + 13);
  if (by.st === 'roll') dropFood(e.x + e.w / 2, e.y + e.h / 2, by.chain);
  beep(220, 0.2, 'square', 0.05);
}
// Uccisioni multiple con un colpo solo (sfera lanciata o bomba): scritta grande e voce.
// ogni modalita' ha le sue: Arcade a tema robot, 20 Coin a tema monete, Time a tema velocita'
const MULTI = {
  arcade: [
    ['DOPPIO CRASH!', '#5fe0ff'],
    ['TRIPLO BUG!', '#7dff8a'],
    ['BLACKOUT!', '#ffb02a'],
    ['ERRORE 404!', '#ff4a6a'],
  ],
  coin: [
    ['DOPPIO INCASSO!', '#cfe8ff'],
    ["TRIS D'ORO!", '#ffd23a'],
    ['JACKPOT!', '#ffb02a'],
    ['BANCO SBANCATO!', '#ff4a6a'],
  ],
  time: [
    ['DOPPIO SPRINT!', '#8dffcf'],
    ['TRIPLO TURBO!', '#5fe0ff'],
    ['SUPERSONICO!', '#c58bff'],
    ['OLTRE IL TEMPO!', '#ff6ad5'],
  ],
};
const multiDi = (n) => (MULTI[modo] || MULTI.arcade)[Math.min(n, 5) - 2];
function multi(n) {
  fx = fx.filter((f) => f.k !== 'multi');
  fx.push({ k: 'multi', n, life: 1.8, still: true });
  beep(300 + 120 * Math.min(n, 8), 0.2, 'sawtooth', 0.05);
}
// la voce parte quando la serie si e' fermata, cosi' dice solo l'ultimo nome
// parole inglesi scritte come le deve leggere una voce italiana
const PRONUNCIA = { 404: 'quattro zero quattro', jackpot: 'gèc pot', blackout: 'blec àut', crash: 'cresh' };
const daLeggere = (testo) => testo.toLowerCase().replace(/404|jackpot|blackout|crash/g, (p) => PRONUNCIA[p]);
function annunciaVoce(testo) {
  if (muted || typeof speechSynthesis === 'undefined') return;
  const u = new SpeechSynthesisUtterance(daLeggere(testo));
  u.lang = 'it-IT';
  u.pitch = 1.25;
  u.rate = 1.18;
  u.volume = 1;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
// Corazzati: la corazza assorbe tre colpi di raggio, oppure una bomba o una passata di disco. Poi e' un nemico normale.
// Anche la sfera lanciata si infrange sulla corazza: la rompe, ma il nemico resta in piedi.
const CORAZZA = 3;
// Chi ha il disegno con l'armatura: il foglio e' 4x3 (intatta, crepata, pezzi). Gli altri non vengono corazzati.
// 'passi' e' quanti fotogrammi ha la camminata; i soldati hanno poi la mira e lo sparo.
const ARMATURE = {
  w: { k: 'walkerc', passi: 4 },
  u: { k: 'soldc', passi: 2, mira: 2, spara: 3 },
  b: { k: 'bazc', passi: 1, mira: 2, spara: 3 },
  a: { k: 'scudoc', passi: 1, spara: 1 },
}; // il robot con lo scudo: rotto quello, resta indifeso
function scorazza(e) {
  const a = !LV[lvl].zombie && ARMATURE[e.t];
  if (a) fx.push({ k: 'pezzi', key: a.k, x: e.x + e.w / 2, y: e.y + e.h + 1, th: sprDef(e).th, vx: 0, vy: 0, life: 0.6, l0: 0.6, still: true });
  e.corazza = 0;
  if (e.t === 'a' && !LV[lvl].zombie) e.senza = true;
  e.flash = 0.2;
  burst(e.x + e.w / 2, e.y + e.h / 2, 46);
  pop(e.x + e.w / 2, e.y + e.h / 2, '#ffd23a');
  beep(220, 0.2, 'square', 0.06);
}
// uno per quadro dal terzo in poi, due dal terzo mondo
function corazzati(n) {
  if (!LV[n].zombie)
    enemies.forEach((e) => {
      if (e.t === 'a') e.corazza = CORAZZA;
    }); // ogni scudo si puo' rompere
  enemies.forEach((e) => {
    if (NUOVI[e.t] && NUOVI[e.t].speciale && !NUOVI[e.t].piccolo) e.corazza = CORAZZA;
  }); // i classici sono tutti corazzati
  if (n < 2 || LV[n].boss || LV[n].mini || LV[n].bonus || LV[n].segreto || LV[n].zombie) return;
  const adatti = enemies.filter((e) => ARMATURE[e.t] && !e.corazza);
  for (let i = 0; i < (zoneOf(n) >= 2 ? 2 : 1) && adatti.length; i++) adatti.splice((n * 7 + i) % adatti.length, 1)[0].corazza = CORAZZA;
}
function shotHit(e, s) {
  if (e.vicino) {
    colpisciVicino(e, s.big ? 2 : 1, s.o);
    return;
  }
  if (e.corazza > 0 && !s.lance && e.st === 'walk') {
    e.corazza -= s.big ? 2 : 1;
    e.flash = 0.12;
    beep(1500, 0.05, 'square', 0.03);
    if (e.corazza <= 0) scorazza(e);
    return;
  }
  if (s.lance) {
    if (e.st !== 'held') killBot(e, { owner: s.o, chain: 0, vx: s.vx });
    return;
  } // la lancia di Humanity: un colpo solo
  if (e.t === 'boss') {
    e.hp--;
    e.flash = 0.1;
    if (e.hp <= 0) bossDown(e, s.o);
    return;
  }
  if (e.t === 'c') {
    e.hp -= s.big ? 2 : 1;
    e.flash = 0.1;
    if (e.hp <= 0) capoDown(e, s.o);
    return;
  }
  if (e.t === 'a' && !e.senza && e.st === 'walk' && s.vx * e.dir < 0) {
    pop(s.x, s.y, '#9cf');
    beep(900, 0.05, 'square', 0.03);
    return;
  }
  if (e.st !== 'walk') return;
  e.chi = s.o;
  e.ch++;
  e.chT = 3;
  e.flash = 0.12;
  beep(500 + e.ch * 120, 0.08, 'triangle', 0.05);
  if (s.o.oneT > 0 || s.dark || e.ch >= (e.t === 't' ? 4 : 3) - (s.o.sbT > 0 ? 1 : 0)) {
    e.st = 'ball';
    e.ballT = 7;
    e.vx = 0;
    e.owner = s.o;
    e.oscura = !!s.dark;
    if (s.dark) fx.push({ k: 'boom', key: 'mano', base: 4, x: e.x + e.w / 2, y: e.y + e.h / 2, vy: 0, th: 62, life: 0.35, l0: 0.35 }); // la mano si chiude
  }
}
// La sfera lanciata si scalda con la strada che fa e con i nemici che travolge: 600 pixel valgono quanto un nemico.
// Calda (2 punti) corre di piu'; infuocata (4) sfonda le corazze, picchia doppio sui boss e vale doppio, ma dura poco.
const VEL_SFERA = 360,
  STRADA = 600,
  SOGLIE = [2, 4],
  SPRINT = [1, 1.3, 1.6],
  DURATA_FUOCO = 3;
function scalda(e, dt) {
  e.percorso = (e.percorso || 0) + Math.abs(e.vx) * dt;
  const punti = e.percorso / STRADA + e.chain,
    grado = punti >= SOGLIE[1] ? 2 : punti >= SOGLIE[0] ? 1 : 0;
  if (grado > (e.calore || 0)) {
    e.calore = grado;
    burst(e.x + e.w / 2, e.y + e.h / 2, 30 + grado * 18);
    beep(260 + grado * 240, 0.25, 'sawtooth', 0.06);
    if (grado === 2) {
      e.fuoco = DURATA_FUOCO;
      shake = 0.3;
      text(e.x - 20, e.y - 12, 'A FUOCO!', '#ff7a1a');
      annunciaVoce('a fuoco!');
    }
  }
  e.vx = Math.sign(e.vx) * VEL_SFERA * SPRINT[e.calore || 0];
  if (e.calore === 2) {
    e.fuoco -= dt;
    if (e.fuoco <= 0) e.spenta = true;
  } // si consuma in una fiammata
}
const MK = ['capo', 'm2', 'm3', 'm4', 'm5', 'papero'];
function capoDown(e, o) {
  e.dead = true;
  enemies.forEach((x) => {
    if (x !== e && !x.dead) {
      x.dead = true;
      burst(x.x + 12, x.y + 14, 30);
    }
  });
  fx.push({
    k: 'spr',
    key: MK[zoneOf(lvl)],
    f: zoneOf(lvl) === 5 ? 11 : 7,
    x: e.x + e.w / 2,
    y: e.y + e.h,
    th: 112,
    vx: 0,
    vy: 0,
    rot: 0,
    vr: 0,
    face: false,
    life: 2.5,
    still: true,
  });
  o.score += 2000;
  burst(e.x + 20, e.y + 30, 90);
  for (let i = 0; i < 5; i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ffd23a');
  items.push({ t: 'life', x: e.x + 12, y: e.y + 20, w: 18, h: 18, vx: 0, vy: -250, life: 12 });
  beep(100, 0.6, 'sawtooth', 0.07);
}
function bossDown(e, o) {
  e.dead = true;
  const a = bossArt();
  fx.push({
    k: 'spr',
    key: bossSheet(e, a.dead[0]),
    f: a.dead[1],
    x: e.x + e.w / 2,
    y: e.y + e.h,
    th: a.th,
    vx: 0,
    vy: 0,
    rot: 0,
    vr: 0,
    face: e.dir < 0,
    life: 99,
    still: true,
  });
  o.score += 5000;
  for (let i = 0; i < 6; i++) pop(e.x + rnd(0, e.w), e.y + rnd(0, e.h), '#ff9a3a');
  beep(80, 0.8, 'sawtooth', 0.08);
  enemies.forEach((x) => {
    if (x !== e) x.dead = true;
  });
  state = 'frag';
  timer = 4.5;
}
// I boss lanciano i sottoposti: un attimo di preavviso (fermi e lampeggianti), poi i robot volano ad arco.
// mini-boss: 1 alla volta, al massimo 2 in campo; boss: 2 alla volta, al massimo 4. Ritorna true mentre il boss si prepara.
function lanciaStep(e, dt) {
  if (e.t === 'c' && zoneOf(lvl) === 5) return false; // il papero spara i suoi pulcini
  const mini = e.t === 'c',
    max = mini ? 2 : 4,
    sm = enemies.filter((o) => o !== e && !o.dead && o.t !== 'c' && o.t !== 'boss' && !o.vicino);
  if (e.lancio > 0) {
    if (e.act) {
      e.lancio = 0;
      return false;
    } // stordito: niente lancio
    e.lancio -= dt;
    e.vx = 0;
    e.flash = Math.floor(e.lancio * 12) % 2 ? 0.05 : 0;
    if (e.ground) moveBody(e, dt);
    else e.vy = 0;
    if (e.lancio <= 0) {
      const W0 = ZT[zoneOf(lvl)].W,
        quanti = Math.min(mini ? 1 : 2, max - sm.length);
      for (let i = 0; i < quanti; i++) {
        const m = mkEnemy(W0[mini || i === 0 ? 0 : W0.length - 1], 1, 1),
          d = i ? -e.dir : e.dir;
        m.x = Math.max(T, Math.min(W - T - m.w, e.x + e.w / 2 - m.w / 2));
        m.y = Math.max(T, e.y - 12);
        m.dir = d;
        m.vx = d * rnd(110, 230);
        m.vy = -rnd(260, 420);
        m.volo = true;
        enemies.push(m);
        burst(m.x + m.w / 2, m.y + m.h / 2, 40);
      }
      e.cd = Math.max(e.cd, 0.8);
      beep(380, 0.25, 'square', 0.06);
    }
    return true;
  }
  e.lanT = (e.lanT == null ? 3 : e.lanT) - dt;
  if (e.lanT <= 0 && !e.act && sm.length < max) {
    e.lanT = mini ? 6 : 7;
    e.lancio = 0.6;
    beep(150, 0.4, 'sawtooth', 0.05);
  }
  return false;
}
// Il nemico tenuto sta sopra la testa: se lasciandolo finirebbe nel soffitto o in un muro, torna all'altezza del principe.
function liberaDa(e, o) {
  const murato = [e.x, e.x + e.w - 0.01].some((x) => [e.y, e.y + e.h - 0.01].some((y) => tile(Math.floor(x / T), Math.floor(y / T)) === '#'));
  if (e.y < T || murato) e.y = Math.max(T, o.y + o.h - e.h);
}
function wake(e) {
  e.st = 'walk';
  e.ch = 0;
  e.bx = 0;
  e.dv = 0;
  e.ret = false;
  if (e.t === 'p') e.hang = false;
}
// Drone: percorso a quote diverse, cosi' passa sempre a un'altezza raggiungibile. A e' il punto di partenza, B quello opposto;
// il secondo numero e' la quota in righe (positiva = piu' in alto). Spara un colpo alla fine di ogni tratta orizzontale.
const DRONE_PATH = [
  ['A', 0],
  ['B', 0],
  ['B', 2],
  ['A', 2],
  ['A', 1],
  ['B', 1],
  ['A', 0],
  ['A', -2],
  ['B', -2],
  ['B', 0],
];
function updDrone(e, dt, near) {
  e.vy = 0;
  if (!e.route) {
    const d = e.x + e.w / 2 < W / 2 ? 1 : -1;
    e.route = { A: e.x, B: Math.max(T, Math.min(W - T - e.w, e.x + d * 260)), y: e.y };
    e.wp = 1;
    e.wait = 0;
  }
  if (e.wait > 0) {
    e.wait -= dt;
    if (near) e.dir = near.x > e.x ? 1 : -1;
    if (!e.shot && e.wait <= 0.4 && near) {
      e.shot = true;
      const dx = near.x - e.x,
        dy = near.y - e.y,
        d = Math.hypot(dx, dy) || 1;
      e.sf = 0.4;
      bolts.push({ x: e.x + 15, y: e.y + 14, vx: (dx / d) * 250, vy: (dy / d) * 250, life: 3, k: 'drone' });
      beep(350, 0.12, 'sawtooth', 0.03);
    }
    return;
  }
  const [side, up] = DRONE_PATH[e.wp],
    tx = e.route[side],
    ty = Math.max(T, Math.min((nr - 1) * T - e.h, e.route.y - up * T));
  const dx = tx - e.x,
    dy = ty - e.y,
    dist = Math.hypot(dx, dy),
    step = Math.min(110 * dt, dist),
    nx = e.x + (dist ? (dx / dist) * step : 0),
    ny = e.y + (dist ? (dy / dist) * step : 0);
  if (Math.abs(dx) > 1) e.dir = dx > 0 ? 1 : -1;
  // un blocco pieno interrompe la tratta: si passa alla successiva
  const wall = tile(Math.floor((nx + e.w / 2 + (Math.sign(dx) * e.w) / 2) / T), Math.floor((ny + e.h / 2 + (Math.sign(dy) * e.h) / 2) / T)) === '#';
  if (!wall) {
    e.x = nx;
    e.y = ny;
  }
  if (wall || dist <= step) {
    const flat = DRONE_PATH[(e.wp + DRONE_PATH.length - 1) % DRONE_PATH.length][0] !== side;
    e.wp = (e.wp + 1) % DRONE_PATH.length;
    e.wait = flat ? 0.9 : 0;
    e.shot = false;
  }
}
function updHang(e, dt, near) {
  e.vy = 0;
  e.vx = e.dir * 70;
  e.x += e.vx * dt;
  const hx = Math.floor((e.x + (e.dir > 0 ? e.w : 0)) / T),
    hy = Math.floor((e.y + e.h / 2) / T),
    above = tile(Math.floor((e.x + e.w / 2 + e.dir * 10) / T), Math.floor((e.y - 3) / T));
  if (e.x < T / 2 || e.x + e.w > W - T / 2 || tile(hx, hy) === '#' || (above !== '=' && above !== '#')) {
    e.x -= e.vx * dt;
    e.dir = -e.dir;
  }
  if (near && e.cd <= 0 && near.y > e.y && Math.abs(near.x + 10 - (e.x + e.w / 2)) < 40) {
    e.hang = false;
    e.sf = 0.5;
    e.vy = 120;
    e.cd = 2;
  }
}
// Chi spara a tempo avvisa mezzo secondo prima: i volanti a fine tratta, gli altri mentre si fermano.
function inMira(e) {
  if (e.st !== 'walk' || e.ch > 0 || e.stordito > 0 || e.volo) return false;
  const k = KERN[e.t] || e.t;
  if (k === 'd') return e.wait > 0 && !e.shot;
  return k === 's' && e.cd > 0 && e.cd < 0.5;
}
// Onde d'urto rasoterra nelle due direzioni.
function waves(e, sp) {
  shake = 0.3;
  beep(70, 0.3, 'sawtooth', 0.08);
  for (const d of [-1, 1]) bolts.push({ x: e.x + e.w / 2 + d * 20, y: e.y + e.h - 8, vx: d * sp, vy: 0, life: 2.4, k: 'wave' });
}
const toward = (e, near) => {
  if (near) e.dir = near.x + 10 > e.x + e.w / 2 ? 1 : -1;
};
function walk(e, dt, near, sp) {
  toward(e, near);
  e.vx = e.dir * sp;
  moveBody(e, dt);
}
// Chi si rifugia in alto viene raggiunto: dopo un secondo abbondante il boss salta proprio sul suo piano.
function inAlto(e, near, dt) {
  e.alto = near && near.y + near.h < e.y + e.h - 60 ? (e.alto || 0) + dt : 0;
  return e.alto > 1.2;
}
function balzo(e, near) {
  const su = Math.max(0, e.y + e.h - near.y - near.h) + 60,
    t = Math.sqrt((2 * su) / G) + Math.sqrt((2 * 60) / G);
  e.vy = -Math.sqrt(2 * G * su);
  e.vx = Math.max(-380, Math.min(380, (near.x + near.w / 2 - e.x - e.w / 2) / t));
  e.ground = false;
  e.alto = 0;
  beep(200, 0.25, 'square', 0.06);
}
const MINI_AI = [
  // 1 Capo Bot: avanza e batte il pavimento.
  (e, dt, near) => {
    if (e.act === 'slam') {
      e.actT -= dt;
      e.vx = 0;
      moveBody(e, dt);
      if (e.actT < 0.3 && !e.did) {
        e.did = true;
        waves(e, 230);
      }
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(1.8, 2.8);
      }
      return;
    }
    if (e.act === 'jump') {
      moveBody(e, dt);
      if (e.ground) {
        e.act = null;
        e.cd = 1.2;
        waves(e, 230);
      }
      return;
    }
    if (inAlto(e, near, dt) && e.ground) {
      e.act = 'jump';
      balzo(e, near);
      return;
    }
    walk(e, dt, near, 62);
    if (e.cd <= 0) {
      e.act = 'slam';
      e.actT = 0.7;
      e.did = false;
    }
  },
  // 2 Caposquadra: prende la mira, carica e sbattendo al muro resta stordito.
  (e, dt, near) => {
    if (e.act === 'wind') {
      e.actT -= dt;
      e.vx = 0;
      moveBody(e, dt);
      e.flash = Math.floor(e.actT * 12) % 2 ? 0.05 : 0;
      if (e.actT <= 0) e.act = 'charge';
      return;
    }
    if (e.act === 'charge') {
      e.vx = e.dir * 330;
      moveBody(e, dt);
      if (e.hitX) {
        e.act = 'stun';
        e.actT = 1.6;
        shake = 0.4;
        beep(60, 0.4, 'sawtooth', 0.08);
        e.dir = -e.dir;
      }
      return;
    }
    if (e.act === 'ingranaggi') {
      e.actT -= dt;
      e.vx = 0;
      moveBody(e, dt);
      if (e.actT < 0.4 && !e.did && near) {
        e.did = true;
        const g = 900,
          x = e.x + e.w / 2,
          y = e.y + 20;
        for (const k of [-1, 0, 1])
          bolts.push({ x, y, vx: (near.x + near.w / 2 - x) / 0.9 + k * 70, vy: (near.y + near.h / 2 - y - g * 0.405) / 0.9, g, life: 3, k: 'gear' });
        beep(240, 0.2, 'square', 0.05);
      }
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(1.6, 2.4);
      }
      return;
    }
    walk(e, dt, near, 30);
    if (e.cd <= 0) {
      const su = near && near.y + near.h < e.y + e.h - 60;
      if (su) toward(e, near);
      e.act = su ? 'ingranaggi' : 'wind';
      e.actT = 0.8;
      e.did = false;
    }
  },
  // 3 Vigile Capo: fermo, si teletrasporta e spara un colpo dritto.
  (e, dt, near) => {
    e.vx = 0;
    moveBody(e, dt);
    if (e.act === 'semafori') {
      e.actT -= dt;
      toward(e, near);
      if (e.actT < 0.5 && !e.did && near) {
        e.did = true;
        for (const k of [0, -1, 1])
          bolts.push({
            x: Math.max(T + 12, Math.min(W - T - 12, near.x + near.w / 2 + k * 110)),
            y: 44 - Math.abs(k) * 30,
            vx: 0,
            vy: 60,
            g: 380,
            life: 4,
            k: 'semaforo',
          });
        beep(700, 0.4, 'square', 0.05);
      }
      if (e.actT <= 0) {
        e.act = null;
        e.cd = 1.4;
      }
      return;
    }
    if (e.act === 'laser') {
      e.actT -= dt;
      if (e.actT < 0.45 && !e.did) {
        e.did = true;
        bolts.push({ x: e.x + e.w / 2 + e.dir * 38, y: e.y + e.h - 24, vx: e.dir * 420, vy: 0, life: 2.5, k: 'laser' });
        beep(500, 0.2, 'sawtooth', 0.05);
      }
      if (e.actT <= 0) {
        e.act = null;
        e.cd = 1.4;
      }
      return;
    }
    toward(e, near);
    if (e.cd <= 0 && (e.giro = (e.giro || 0) + 1) % 2 === 0) {
      e.act = 'semafori';
      e.actT = 1.1;
      e.did = false;
      return;
    }
    if (e.cd <= 0) {
      const spots = [
          [17, 3],
          [17, 20],
          [14, 12],
          [11, 6],
          [11, 17],
        ].filter(([r, c]) => !near || Math.abs(c * T - near.x) > 140 || Math.abs(r * T - near.y) > 100),
        [r, c] = spots[Math.floor(Math.random() * spots.length)];
      burst(e.x + 20, e.y + 30, 40);
      e.x = c * T - e.w / 2;
      e.y = (r + 1) * T - e.h;
      e.vy = 0;
      burst(e.x + 20, e.y + 30, 40);
      toward(e, near);
      e.act = 'laser';
      e.actT = 1.1;
      e.did = false;
    }
  },
  // 4 Comandante: grandi balzi verso di te, con onda d'urto all'atterraggio.
  (e, dt, near) => {
    if (e.act === 'jump') {
      moveBody(e, dt);
      if (!e.did && e.vy > -120 && near) {
        e.did = true;
        for (const k of [0.6, 1.2]) bolts.push({ x: e.x + e.w / 2, y: e.y + 30, vx: (near.x - e.x) * k, vy: -160, g: 650, life: 3.5, k: 'bomb' });
        beep(240, 0.15, 'triangle', 0.05);
      }
      if (e.ground) {
        e.act = null;
        e.cd = rnd(1.2, 1.8);
        waves(e, 200);
      }
      return;
    }
    e.vx = 0;
    moveBody(e, dt);
    toward(e, near);
    if (e.ground && near && inAlto(e, near, dt)) {
      e.act = 'jump';
      e.did = false;
      balzo(e, near);
      return;
    }
    if (e.cd <= 0 && e.ground && near) {
      e.act = 'jump';
      e.did = false;
      e.vy = -760;
      e.vx = Math.max(-260, Math.min(260, (near.x - e.x) * 1.1));
      e.ground = false;
      beep(200, 0.2, 'square', 0.05);
    }
  },
  // 5 Cavaliere Corrotto: si tiene a distanza e lancia tre bombe a parabola.
  (e, dt, near) => {
    if (e.act === 'laser') {
      e.actT -= dt;
      e.vx = 0;
      moveBody(e, dt);
      if (e.actT < 0.45 && !e.did) {
        e.did = true;
        for (const v of [0.7, 1, 1.35].map((k) => Math.max(80, Math.min(380, (near ? Math.abs(near.x - e.x) : 250) / 1.3)) * k))
          bolts.push({ x: e.x + e.w / 2, y: e.y + 20, vx: e.dir * v, vy: -420, g: 650, life: 3.5, k: 'bomb' });
        beep(160, 0.3, 'square', 0.05);
      }
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(2, 2.6);
      }
      return;
    }
    if (e.act === 'wind') {
      e.actT -= dt;
      e.vx = 0;
      moveBody(e, dt);
      e.flash = Math.floor(e.actT * 12) % 2 ? 0.05 : 0;
      if (e.actT <= 0) {
        e.act = 'charge';
        e.actT = 0.6;
        bolts.push({ x: e.x + e.w / 2 + e.dir * 40, y: e.y + e.h - 30, vx: e.dir * 320, vy: 0, life: 0.6, k: 'slash' });
        beep(320, 0.25, 'sawtooth', 0.06);
      }
      return;
    }
    if (e.act === 'charge') {
      e.actT -= dt;
      e.vx = e.dir * 300;
      moveBody(e, dt);
      if (e.actT <= 0 || e.hitX) {
        e.act = null;
        e.cd = 1.4;
      }
      return;
    }
    e.spada = (e.spada || 0) - dt;
    if (near && e.spada <= 0 && Math.abs(near.x - e.x) < 160 && Math.abs(near.y + near.h - e.y - e.h) < 40) {
      toward(e, near);
      e.act = 'wind';
      e.actT = 0.5;
      e.spada = 3.5;
      return;
    }
    toward(e, near);
    const d = near ? Math.abs(near.x - e.x) : 250;
    e.vx = d < 200 ? -e.dir * 75 : d > 320 ? e.dir * 75 : 0;
    moveBody(e, dt);
    if (e.cd <= 0) {
      e.act = 'laser';
      e.actT = 0.9;
      e.did = false;
    }
  },
  // 6 Bibliotecario Starnazzo: sta in biblioteca.js.
  (e, dt, near) => aiPapero(e, dt, near),
];
function updCapo(e, dt, near) {
  if (e.act === 'stun') {
    e.actT -= dt;
    e.vx = 0;
    moveBody(e, dt);
    if (e.actT <= 0) {
      e.act = null;
      e.cd = 1;
    }
    return;
  }
  if (lanciaStep(e, dt)) return;
  MINI_AI[zoneOf(lvl)](e, dt, near);
  const tetto = 32 + 120 - e.h;
  if (e.vy < 0 && e.y < tetto) {
    e.y = tetto;
    e.vy = 0;
  } // saltando resta sotto la barra (cadendo dal varco entra dall'alto)
}
// Soldati: si girano verso il principe, prendono la mira (si vede) e poi sparano. 'vista' = quanto in alto o in basso lo cercano.
const SOLDATI = {
  u: { v: 45, mira: 0.55, pausa: [2, 3], vista: 50 },
  i: { v: 38, mira: 0.45, pausa: [2.2, 3.2], vista: 45 },
  b: { v: 0, mira: 0.9, pausa: [3.5, 4.5], vista: 60 },
  l: { v: 0, mira: 1.2, pausa: [3, 4], vista: 36 },
};
function sparaSoldato(e) {
  const x = e.x + e.w / 2 + e.dir * 22,
    y = e.y + e.h - 24,
    colpo = (k, vx, vy, altro) => bolts.push(Object.assign({ x, y, vx: e.dir * vx, vy, life: 3, k }, altro));
  if (e.t === 'u') colpo('palla', 330, 0);
  else if (e.t === 'i') for (const k of [0, 1, 2]) colpo('palla', 300, 0, { x: x - e.dir * k * 34 });
  else if (e.t === 'b') colpo('rocket', 190, 0, { life: 5 });
  else colpo('palla', 640, 0);
  e.sf = 0.35;
  beep(e.t === 'b' ? 110 : 420, e.t === 'b' ? 0.3 : 0.08, 'square', 0.04);
}
function updSoldato(e, dt, near) {
  const S = SOLDATI[e.t];
  if (e.act === 'mira' || e.act === 'lancia') {
    e.vx = 0;
    e.actT -= dt;
    if (e.actT > 0) return;
    if (e.act === 'mira') sparaSoldato(e);
    else {
      bolts.push({ x: e.x + e.w / 2, y: e.y + 6, vx: e.dir * e.gittata, vy: -380, g: 650, life: 3.5, k: 'bomb' });
      beep(240, 0.15, 'triangle', 0.05);
    }
    e.act = null;
    e.cd = rnd(...S.pausa);
    return;
  }
  e.vx = e.sf > 0 ? 0 : e.dir * S.v;
  if (!near) return;
  const dx = near.x - e.x,
    dy = near.y - e.y;
  if (!S.v) e.dir = dx > 0 ? 1 : -1;
  if (e.cd > 0 || !e.ground) return;
  if (Math.abs(dy) < S.vista) {
    e.dir = dx > 0 ? 1 : -1;
    e.act = 'mira';
    e.actT = S.mira;
    e.vx = 0;
  } else if (e.t === 'u' && dy < -S.vista && Math.abs(dx) < 260) {
    e.dir = dx > 0 ? 1 : -1;
    e.gittata = Math.min(260, Math.abs(dx) * 0.9);
    e.act = 'lancia';
    e.actT = 0.6;
    e.vx = 0;
  } // principe in alto: granata
}
function updEnemy(e, dt) {
  e.flash = Math.max(0, e.flash - dt);
  e.sf -= dt;
  e.vy = Math.min(e.vy + G * dt, 720);
  if (e.stordito > 0 && e.st === 'walk') {
    // stordito: fermo e innocuo; droni e ragni appesi restano dove sono
    e.stordito -= dt;
    e.vx = 0;
    const k = KERN[e.t] || e.t;
    if (k === 'd' || k === 'cd' || (k === 'p' && e.hang)) e.vy = 0;
    else moveBody(e, dt);
    return;
  }
  if (e.ch > 0) {
    e.chT -= dt;
    if (e.chT <= 0) e.ch = 0;
  }
  if (e.st === 'held') {
    const o = e.owner;
    e.vx = e.vy = 0;
    e.x = o.x + o.w / 2 - e.w / 2;
    e.y = o.y - e.h - 4;
    e.ballT -= dt;
    if (e.ballT <= 0) {
      liberaDa(e, o);
      wake(e);
      o.hold = null;
      burst(e.x + 12, e.y + 14, 44);
    }
    return;
  }
  if (e.st === 'ball') {
    e.vx = 0;
    moveBody(e, dt);
    e.ballT -= dt;
    if (e.ballT <= 0) {
      wake(e);
      burst(e.x + 12, e.y + 14, 44);
    }
    return;
  }
  if (e.st === 'roll') {
    scalda(e, dt);
    const forza = e.calore === 2 ? 2 : 1;
    moveBody(e, dt);
    if (e.hitX) {
      e.vx = -e.vx;
      e.bounce++;
      beep(150, 0.08, 'square', 0.04);
    }
    enemies.forEach((o) => {
      if (o === e || o.dead || o.st === 'held' || !ov(e, o)) return;
      if (o.vicino) {
        e.bounce = 99;
        o.act = 'stun';
        o.actT = 1.6;
        colpisciVicino(o, COLPO, e.owner);
      } else if (o.t === 'boss') {
        o.hp -= COLPO * forza;
        o.flash = 0.3;
        if (o.act !== 'leap') {
          o.act = 'stun';
          o.actT = 1.8;
        }
        e.bounce = 99;
        if (o.hp <= 0) bossDown(o, e.owner);
      } else if (o.t === 'c') {
        o.hp -= COLPO * forza;
        o.flash = 0.3;
        o.act = 'stun';
        o.actT = 2;
        e.bounce = 99;
        if (o.hp <= 0) capoDown(o, e.owner);
      } else if (o.corazza > 0 && forza < 2) {
        scorazza(o);
        e.bounce = 99;
      } else {
        if (o.corazza > 0) scorazza(o);
        killBot(o, e);
      }
    });
    e.rollT -= dt;
    if (e.bounce >= 5 || e.spenta || (wraps() && e.rollT <= 0)) {
      e.dead = true;
      if (e.owner) {
        e.owner.score += 100 * 2 ** e.chain;
        text(e.x, e.y, '+' + 100 * 2 ** e.chain, '#ffd23a');
      }
      pop(e.x + 12, e.y + 13, '#7cf');
      burst(e.x + 12, e.y + 14, 50);
      dropItem(e.x + 12, e.y + 13);
    }
    return;
  }
  if (e.ch > 0 && e.t !== 'boss' && e.t !== 'c') {
    // colpito: resta bloccato finche' la carica non svanisce
    e.act = null;
    e.vx = 0;
    const kk = KERN[e.t] || e.t;
    if (kk === 'd' || kk === 'cd' || (kk === 'p' && e.hang)) {
      e.vy = 0;
      e.dv = 0;
    } else moveBody(e, dt);
    return;
  }
  if (e.volo) {
    moveBody(e, dt);
    if (e.hitX) e.vx = -e.vx;
    if (e.ground) e.volo = false;
    return;
  }
  const pl = players.filter((p) => !p.out),
    near = pl.sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0],
    kn = KERN[e.t] || e.t;
  e.cd -= dt;
  if (kn === 'd') {
    updDrone(e, dt, near);
    return;
  }
  if (kn === 'p' && e.hang) {
    updHang(e, dt, near);
    return;
  }
  if (kn === 'c') {
    updCapo(e, dt, near);
    return;
  }
  if (e.vicino) {
    updVicino(e, dt, near);
    return;
  }
  if (kn === 'cd') {
    updDisco(e, dt, near);
    return;
  }
  if (kn === 'boss') {
    if (!lanciaStep(e, dt)) {
      bMano = e;
      bossArt().ai(e, dt, near);
      bMano = null;
    }
    const tetto = 32 + bossArt().th - e.h;
    if (e.t === 'boss' && e.y < tetto) {
      e.y = tetto;
      if (e.vy < 0) e.vy = 0;
    } // anche saltando resta tutto sullo schermo
    if (e.form == null) e.form = 0;
    const fm = e.hp / e.maxHp > 0.66 ? 0 : e.hp / e.maxHp > 0.33 ? 1 : 2;
    if (zoneOf(lvl) >= 4 && fm > e.form) {
      e.form = fm;
      e.act = null;
      e.fl = 0;
      e.flash = 0.6;
      e.cd = 1.5;
      shake = 0.5;
      text(e.x - 10, e.y - 10, 'FORMA ' + (fm + 1), '#f6f');
      enemies.forEach((o) => {
        if (o !== e && !o.dead) {
          o.dead = true;
          burst(o.x + 12, o.y + 12, 30);
        }
      });
    }
    return;
  }
  const zb = !!LV[lvl].zombie;
  if (kn === 'w') {
    e.vx = e.dir * 62;
    if (e.ground && near && near.y + 28 < e.y - 10 && Math.abs(near.x - e.x) < 40 && Math.random() < 1 - Math.pow(0.98, dt * 60)) e.vy = -610;
  } else if (kn === 'j') {
    e.vx = e.ground ? 0 : e.dir * 95;
    if (e.ground && e.cd <= 0) {
      e.cd = rnd(0.8, 1.6);
      e.vy = -(near && near.y < e.y - 40 ? 610 : 420);
      if (near) e.dir = near.x > e.x ? 1 : -1;
    }
  } else if (kn === 's') {
    e.vx = e.cd < 0.5 ? 0 : e.dir * 42;
    if (e.cd <= 0 && near) {
      e.cd = rnd(2, 3);
      e.sf = 0.3;
      const d = near.x > e.x ? 1 : -1;
      e.dir = d;
      const mk = (vy) => bolts.push({ x: e.x + 12, y: e.y + 12, vx: d * 240, vy, life: 3, slime: zb });
      if (e.t === 'q') {
        mk(-45);
        mk(45);
      } else mk(0);
      beep(300, 0.1, 'sawtooth', 0.03);
    }
  } else if (kn === 'p') {
    e.vx = e.dir * 95;
  } else if (kn === 'a') {
    e.vx = e.dir * 45;
    e.turnT = (e.turnT || rnd(2, 4)) - dt;
    if (e.turnT <= 0) {
      e.dir = -e.dir;
      e.turnT = rnd(2.5, 4.5);
    }
  } else if (kn === 'f') {
    // saldatore: si ferma e sputa fiamme corte
    if (e.act === 'wind') {
      e.vx = 0;
      e.actT -= dt;
      if (e.actT <= 0) {
        e.act = 'flame';
        e.actT = 0.6;
        e.did = false;
      }
    } else if (e.act === 'flame') {
      e.vx = 0;
      e.actT -= dt;
      if (!e.did) {
        e.did = true;
        for (const k of [1, 2, 3])
          bolts.push({ x: e.x + e.w / 2 + e.dir * (14 + k * 20), y: e.y + e.h - 12, vx: e.dir * 20, vy: 0, life: 0.55, k: 'fire' });
        beep(180, 0.4, 'sawtooth', 0.05);
      }
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(2.5, 3.5);
      }
    } else {
      e.vx = e.dir * 55;
      if (e.cd <= 0 && near && Math.abs(near.y - e.y) < 50 && Math.abs(near.x - e.x) < 170) {
        e.act = 'wind';
        e.actT = 0.45;
        e.dir = near.x > e.x ? 1 : -1;
      }
    }
  } else if (kn === 'm') {
    // pressa: salta e all'atterraggio crea onde d'urto
    if (e.ground && e.air) {
      e.air = false;
      e.sf = 0.4;
      shake = 0.2;
      beep(80, 0.3, 'sawtooth', 0.07);
      for (const d of [-1, 1]) bolts.push({ x: e.x + e.w / 2 + d * 18, y: e.y + e.h - 8, vx: d * 220, vy: 0, life: 2, k: 'wave' });
    }
    e.vx = e.ground ? 0 : e.dir * 80;
    if (e.ground && e.cd <= 0) {
      e.cd = rnd(1.8, 2.8);
      e.vy = -(near && near.y < e.y - 40 ? 610 : 480);
      e.air = true;
      if (near) e.dir = near.x > e.x ? 1 : -1;
    }
  } else if (kn === 'n') {
    // carro-nastro: lancia ingranaggi ad arco
    e.vx = e.cd < 0.6 ? 0 : e.dir * 35;
    if (e.cd <= 0 && near) {
      e.cd = rnd(2.8, 3.8);
      e.sf = 0.35;
      const d = near.x > e.x ? 1 : -1;
      e.dir = d;
      bolts.push({
        x: e.x + e.w / 2 + d * 14,
        y: e.y + 4,
        vx: d * Math.min(250, Math.abs(near.x - e.x) * 1.2 + 60),
        vy: -300,
        g: 900,
        life: 3,
        k: 'gear',
      });
      beep(240, 0.12, 'square', 0.04);
    }
  } else if (kn === 'k') {
    // telecamera: se ti vede chiama un rinforzo
    e.vx = e.act === 'alarm' ? 0 : e.dir * 40;
    if (e.act === 'alarm') {
      e.actT -= dt;
      if (e.actT <= 0) {
        e.act = null;
        e.cd = 4;
      }
    } else if (
      near &&
      e.cd <= 0 &&
      (e.nSp || 0) < 2 &&
      Math.abs(near.y - e.y) < 60 &&
      Math.abs(near.x - e.x) < 230 &&
      (near.x > e.x ? 1 : -1) === e.dir
    ) {
      e.act = 'alarm';
      e.actT = 0.9;
      e.nSp = (e.nSp || 0) + 1;
      const b = mkEnemy('w', 1, 1);
      b.x = e.x;
      b.y = e.y + e.h - b.h;
      enemies.push(b);
      text(e.x - 10, e.y - 8, 'ALLARME!', '#f66');
      beep(700, 0.3, 'square', 0.05);
    }
  } else if (kn === 'r') {
    // auto-bot: scatta quando ti vede
    if (e.act === 'dash') {
      e.actT -= dt;
      e.vx = e.dir * 235;
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(2, 3);
      }
    } else {
      e.vx = e.dir * 85;
      if (e.cd <= 0 && near && Math.abs(near.y - e.y) < 50 && Math.abs(near.x - e.x) < 260) {
        e.act = 'dash';
        e.actT = 0.9;
        e.dir = near.x > e.x ? 1 : -1;
        beep(150, 0.4, 'sawtooth', 0.05);
      }
    }
  } else if (kn === 'g') {
    // magnete: ti attira
    e.vx = e.dir * 35;
    e.pull = false;
    players.forEach((q) => {
      if (q.out || Math.abs(q.y - e.y) > 70 || Math.abs(q.x - e.x) > 190) return;
      e.pull = true;
      e.sf = 0.1;
      const dx = (e.x > q.x ? 1 : -1) * 55 * dt;
      if (tile(Math.floor((q.x + dx + (dx > 0 ? q.w : 0)) / T), Math.floor((q.y + q.h / 2) / T)) !== '#') q.x += dx;
    });
  } else if (kn === 'x') {
    // glitch: si teletrasporta
    if (e.act === 'blink') {
      e.actT -= dt;
      e.vx = 0;
      if (e.actT <= 0) {
        const nx = e.x + (near ? Math.sign(near.x - e.x) : 1) * rnd(80, 140);
        if (
          tile(Math.floor((nx + e.w / 2) / T), Math.floor((e.y + e.h + 4) / T)) !== '.' &&
          tile(Math.floor((nx + e.w / 2) / T), Math.floor((e.y + e.h / 2) / T)) !== '#'
        ) {
          e.x = nx;
          burst(e.x + 12, e.y + 16, 40);
        }
        e.act = null;
        e.sf = 0.3;
        e.cd = rnd(2.5, 3.5);
      }
    } else {
      e.vx = e.dir * 60;
      if (e.cd <= 0) {
        e.act = 'blink';
        e.actT = 0.5;
      }
    }
  }
  if (NUOVI[e.t]) updNuovo(e, dt, near);
  if (SOLDATI[e.t]) updSoldato(e, dt, near);
  const wasG = e.ground;
  moveBody(e, dt);
  if (e.hitX) e.dir = -e.dir;
  if (e.ground && wasG && !e.rampa && kn !== 'j' && kn !== 'm') {
    const ahead = tile(Math.floor((e.x + e.w / 2 + e.dir * 18) / T), Math.floor((e.y + e.h + 4) / T));
    if (ahead === '.' && Math.random() < 1 - Math.pow(0.5, dt * 60)) e.dir = -e.dir;
  }
}
const ET = {
  ...NUOVI,
  ...Object.fromEntries(
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [
      'g' + i,
      { k: i < 5 ? 'gad1' : 'gad2', th: i < 5 ? 40 : 34, walk: [i % 5], idle: i % 5, atk: null, hit: i % 5, ko: i % 5 },
    ]),
  ),
  // soldati: fuciliere (cammina, spara, granate), assaltatore (raffica), bazooka (razzo lento), cecchino (mira col laser)
  u: { k: 'sold', th: 46, idle: 0, walk: [0, 1, 0, 4], wind: 2, atk: 3, lancia: 6, hit: 8, ko: 10 },
  i: { k: 'assalto', th: 46, idle: 0, wind: 1, atk: 2, hit: 3, ko: 3 },
  b: { k: 'bazooka', th: 48, idle: 0, wind: 1, atk: 2, hit: 3, ko: 3 },
  l: { k: 'cecchino', th: 46, idle: 0, wind: 1, atk: 2, hit: 3, ko: 3 },
  w: { k: 'walker', th: 34, walk: [0, 1, 2, 3], hit: 6, ko: 7 },
  j: { k: 'js', th: 26, idle: 0, air: 1, hit: 3, ko: 3 },
  s: { k: 'js', th: 26, idle: 4, atk: 5, hit: 7, ko: 7 },
  p: { k: 'spider', th: 29, idle: 0, atk: 1, hit: 2, ko: 3 },
  a: { k: 'shield', th: 38, idle: 0, atk: 1, hit: 2, ko: 3 },
  d: { k: 'drone', th: 34, idle: 0, atk: 1, hit: 2, ko: 3 },
  f: { k: 'weld', th: 38, walk: [0, 1, 2], wind: 3, atk: 4, hit: 5, ko: 6 },
  m: { k: 'press', th: 40, walk: [0, 1, 2], air: 3, atk: 4, hit: 5, ko: 6 },
  n: { k: 'belt', th: 29, walk: [0, 1, 2], wind: 3, atk: 4, hit: 5, ko: 6 },
  k: { k: 'cam', th: 36, walk: [0], wind: 4, atk: 5, hit: 6, ko: 7 },
  r: { k: 'car', th: 27, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  t: { k: 'sem', th: 44, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  y: { k: 'sat', th: 28, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  g: { k: 'mag', th: 34, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  h: { k: 'astro', th: 38, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  v: { k: 'ghost', th: 32, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  x: { k: 'glitch', th: 38, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  q: { k: 'repl', th: 30, walk: [0, 1, 2, 3], wind: 4, atk: 5, hit: 6, ko: 7 },
  c: { k: 'capo', th: 72 },
};
const ZD = {
  w: { k: 'zwalk', th: 44, walk: [0, 1, 2, 3, 4], hit: 5, ko: 6 },
  j: { k: 'zjump', th: 37, idle: 0, air: 1, hit: 3, ko: 4 },
  s: { k: 'zspit', th: 46, idle: 0, atk: 1, hit: 3, ko: 4 },
};
const KERN = { g0: 'w', g1: 'j', g2: 'w', g3: 'w', g4: 'j', g5: 'j', g6: 'w', g7: 'w', g8: 'j', g9: 'w', t: 's', h: 's', q: 's', y: 'd', v: 'd' };
function sprDef(e) {
  if (e.senza) return { k: 'scudono', th: 38, idle: 0, atk: 1, hit: 2, ko: 3 };
  if (LV[lvl].zombie && ZD[e.t]) {
    const d = Object.assign({}, ZD[e.t]),
      z = zoneOf(lvl);
    if (e.t === 'w') {
      if (z === 2) d.k = e.t0 > 4.5 ? 'zvig' : 'zimp';
      if (z === 3) d.k = 'zast';
    }
    return d;
  }
  return ET[e.t];
}
