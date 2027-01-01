'use strict';
// HUMANITY 404 — sei nemici nuovi, sparsi a caso nei quadri: ogni partita e' diversa.
// pz pinza · mt martellatore · rb bomba robot · fp floppy · cd disco volante · usb chiavetta
// Fogli 4x3: fotogrammi 0-3 camminata, 4-7 attacco, 8-11 colpito e distrutto (per la bomba: l'esplosione).
const NUOVI = {
  pz: { k: 'pinza', th: 40, w: 24, h: 34, idle: 0, hit: 9, ko: 11 },
  mt: { k: 'martello', th: 50, w: 34, h: 42, idle: 0, hit: 9, ko: 11 },
  rb: { k: 'robomba', th: 36, w: 28, h: 30, idle: 0, hit: 4, ko: 11 },
  fp: { k: 'floppy', th: 40, w: 28, h: 34, idle: 0, hit: 8, ko: 11 },
  cd: { k: 'cidi', th: 26, w: 32, h: 22, idle: 0, hit: 8, ko: 11, vola: true },
  usb: { k: 'chiavetta', th: 42, w: 24, h: 36, idle: 0, hit: 8, ko: 11 },
};
const BOTTO = 70; // raggio dell'esplosione della bomba robot

// A inizio quadro qualche nemico di terra lascia il posto a uno nuovo, scelto a caso.
function mescola(n) {
  const v = LV[n];
  if (n < 1 || v.boss || v.mini || v.bonus || v.segreto || v.zombie || v.soldati || zoneOf(n) > 4) return;
  const posti = enemies.map((e, i) => i).filter((i) => !['d', 'y', 'v', 'p'].includes(enemies[i].t));
  const quanti = 1 + Math.floor(Math.random() * (zoneOf(n) ? 3 : 2)),
    tipi = Object.keys(NUOVI).filter((t) => !NUOVI[t].speciale),
    usati = {};
  for (let k = 0; k < quanti && posti.length; k++) {
    const i = posti.splice(Math.floor(Math.random() * posti.length), 1)[0],
      e = enemies[i];
    const liberi = tipi.filter((t) => (usati[t] || 0) < (t === 'mt' || t === 'cd' ? 1 : 2)),
      t = liberi[Math.floor(Math.random() * liberi.length)];
    usati[t] = (usati[t] || 0) + 1;
    const m = mkEnemy(t, Math.round((e.y + e.h) / T) - 1, Math.round((e.x + e.w / 2) / T - 0.5));
    if (t === 'mt') m.corazza = CORAZZA; // il martellatore e' corazzato
    enemies[i] = m;
  }
}

const allaPari = (e, q, d) => q && Math.abs(q.y + q.h - e.y - e.h) < 30 && Math.abs(q.x - e.x) < d;
const verso = (e, q) => {
  e.dir = q.x > e.x ? 1 : -1;
};
// Disco volante: gira in aria sopra il giocatore, poi parte di taglio come una sega.
function updDisco(e, dt, near) {
  e.vx = 0;
  e.vy = 0;
  if (!near) return;
  if (e.act === 'wind') {
    e.actT -= dt;
    if (e.actT <= 0) {
      e.act = 'colpo';
      e.actT = 0.9;
    }
    return;
  }
  if (e.act === 'colpo') {
    e.actT -= dt;
    e.x += e.dir * 300 * dt;
    if (e.actT <= 0 || e.x < T || e.x > W - T - e.w) {
      e.act = null;
      e.cd = rnd(2, 3.2);
    }
    e.x = Math.max(T, Math.min(W - T - e.w, e.x));
    return;
  }
  const ty = Math.max(32 + T, near.y - (e.cd > 0.8 ? 70 : 2)),
    dy = ty - e.y;
  e.y += Math.sign(dy) * Math.min(Math.abs(dy), 90 * dt);
  if (Math.abs(near.x - e.x) > 8) verso(e, near);
  e.x = Math.max(T, Math.min(W - T - e.w, e.x + e.dir * 55 * dt));
  if (e.cd <= 0 && Math.abs(near.y - e.y) < 30) {
    e.act = 'wind';
    e.actT = 0.5;
    verso(e, near);
    beep(520, 0.3, 'sawtooth', 0.04);
  }
}
// Cervello dei nemici di terra nuovi: decide velocita' e attacco, il movimento lo fa updEnemy.
function updNuovo(e, dt, near) {
  if (e.act) e.actT -= dt;
  if (e.t === 'pc') {
    updPulcino(e, dt, near);
    return;
  }
  if (NUOVI[e.t].speciale) {
    updClassico(e, dt, near);
    return;
  }
  const pronto = !e.act && e.cd <= 0;
  if (e.t === 'pz') {
    // pinza: allunga le chele
    if (e.act === 'wind') {
      e.vx = 0;
      if (e.actT <= 0) {
        e.act = 'colpo';
        e.actT = 0.35;
        beep(320, 0.1, 'square', 0.04);
      }
    } else if (e.act === 'colpo') {
      e.vx = 0;
      const x = e.dir > 0 ? e.x + e.w : e.x - 40;
      players.forEach((q) => {
        if (!q.out && ov({ x, y: e.y + 6, w: 40, h: 18 }, q)) hurt(q, 1);
      });
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(1.6, 2.4);
      }
    } else {
      e.vx = e.dir * 60;
      if (pronto && allaPari(e, near, 80)) {
        verso(e, near);
        e.act = 'wind';
        e.actT = 0.45;
      }
    }
  } else if (e.t === 'mt') {
    // martellatore: colpo a terra con onde d'urto ai due lati
    if (e.act === 'wind') {
      e.vx = 0;
      if (e.actT <= 0) {
        e.act = 'colpo';
        e.actT = 0.45;
        waves(e, 230);
      }
    } else if (e.act === 'colpo') {
      e.vx = 0;
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(2.6, 3.6);
      }
    } else {
      e.vx = e.dir * 32;
      if (pronto && allaPari(e, near, 260)) {
        verso(e, near);
        e.act = 'wind';
        e.actT = 0.8;
      }
    }
  } else if (e.t === 'rb') {
    // bomba robot: ti rincorre, si gonfia ed esplode
    if (e.act === 'wind') {
      e.vx = 0;
      if (e.actT <= 0) esplodi(e);
    } else {
      if (near && Math.abs(near.y - e.y) < 60) verso(e, near);
      e.vx = e.dir * 85;
      if (allaPari(e, near, 55)) {
        e.act = 'wind';
        e.actT = 1;
        beep(880, 0.6, 'square', 0.04);
      }
    }
  } else if (e.t === 'fp') {
    // floppy: apre lo sportello e spara tre blocchi di dati
    if (e.act === 'wind') {
      e.vx = 0;
      if (e.actT <= 0) {
        e.act = 'colpo';
        e.actT = 0.4;
        for (const k of [0, 1, 2])
          bolts.push({ x: e.x + e.w / 2 + e.dir * (20 - k * 26), y: e.y + 12, vx: e.dir * 260, vy: 0, life: 2.6, k: 'dati' });
        beep(1200, 0.15, 'square', 0.03);
      }
    } else if (e.act === 'colpo') {
      e.vx = 0;
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(2.4, 3.4);
      }
    } else {
      e.vx = e.dir * 45;
      if (pronto && allaPari(e, near, 300)) {
        verso(e, near);
        e.act = 'wind';
        e.actT = 0.55;
      }
    }
  } else if (e.t === 'usb') {
    // chiavetta: si abbassa e carica con il connettore
    if (e.act === 'wind') {
      e.vx = 0;
      if (e.actT <= 0) {
        e.act = 'colpo';
        e.actT = 0.8;
        beep(160, 0.4, 'sawtooth', 0.05);
      }
    } else if (e.act === 'colpo') {
      e.vx = e.dir * 270;
      if (e.actT <= 0) {
        e.act = null;
        e.cd = rnd(2, 3);
      }
    } else {
      e.vx = e.dir * 70;
      if (pronto && allaPari(e, near, 230)) {
        verso(e, near);
        e.act = 'wind';
        e.actT = 0.5;
      }
    }
  }
}
// La bomba robot salta in aria da sola: fa male a chi e' vicino e non da' punti.
function esplodi(e) {
  const cx = e.x + e.w / 2,
    cy = e.y + e.h / 2;
  e.dead = true;
  shake = 0.3;
  beep(70, 0.4, 'sawtooth', 0.09);
  fx.push({ k: 'boom', key: 'robomba', x: cx, y: cy, vy: 0, th: BOTTO * 2, life: 0.5, l0: 0.5 });
  players.forEach((q) => {
    if (!q.out && Math.hypot(q.x + q.w / 2 - cx, q.y + q.h / 2 - cy) < BOTTO) hurt(q, 2);
  });
}
// fotogramma da disegnare
function quadroNuovo(e, tm) {
  const D = NUOVI[e.t],
    giro = Math.floor(tm * 8 + e.t0) % 4;
  if (e.flash > 0 || e.stordito > 0) return D.hit;
  if (e.t === 'pc') return e.volo ? 4 + giro : giro;
  if (e.act === 'wind') return e.t === 'rb' ? 4 + Math.min(3, Math.floor((1 - e.actT) * 4)) : 4 + (e.actT < 0.25 ? 1 : 0);
  if (e.act === 'colpo') return 6 + (e.t === 'mt' ? (e.actT < 0.3 ? 1 : 0) : Math.floor(tm * 12) % 2);
  return e.vx || D.vola ? giro : D.idle;
}
