'use strict';
// HUMANITY 404 — stato della partita e ciclo principale.
let grid = [],
  players = [],
  enemies = [],
  shots = [],
  bolts = [],
  items = [],
  fx = [],
  state = 'title',
  lvl = 0,
  timer = 0,
  introT = 0,
  nPl = 1,
  shake = 0,
  nr = ROWS,
  camY = 0,
  door = null,
  rainN = 0,
  rainT = 0;
function startLevel(n) {
  if (bonus && LV[lvl].bonus) LV[lvl] = bonus.snap.L;
  bonus = wantBonus = null;
  players.forEach((q) => {
    q.hum = false;
  });
  lvl = n;
  const L = LV[n];
  build(L);
  if (originale) originale.entrato = originale.attesa = undefined;
  enemies = L.boss ? [mkEnemy('boss', nr - 2, 12)] : L.en.map(([t, r, c]) => (L.segreto ? mkVicino(t, r, c) : mkEnemy(t, r, c)));
  shots = [];
  bolts = [];
  items = [];
  fx = [];
  bombsL = [];
  players.forEach((q) => {
    q.bomb = null;
    q.hold = null;
  });
  cp = 0;
  tp = null;
  mescola(n);
  corazzati(n);
  players.forEach((p) => {
    if (!p.out) spawn(p);
  });
  if (Q.get('tp') && L.door)
    players.forEach((p) => {
      p.x = L.door[1] * T + 6;
      p.y = L.door[0] * T - p.h - 2;
    });
  enemies.forEach((e) => {
    if (e.t === 'boss') {
      const a = BOSSES[zoneOf(n)];
      e.w = a.w;
      e.h = a.h;
      e.h0 = a.h0;
      e.y = (nr - 1) * T - e.h;
      e.x = (W - e.w) / 2;
    }
    if (e.t === 'boss') e.hp = e.maxHp = COLPI.boss * COLPO;
    if (e.t === 'c') e.hp = e.maxHp = COLPI.c * COLPO;
  });
  if (!truccato())
    try {
      const b = Math.max(n, Number(JSON.parse(localStorage.getItem('h404') || '{}').best) || 0);
      localStorage.setItem('h404', JSON.stringify({ best: b }));
    } catch (e) {}
  door = L.door ? { x: L.door[1] * T, y: L.door[0] * T - 44, w: 32, h: 44 } : null;
  rainN = 0;
  rainT = 2.5;
  camY = Math.max(0, nr * T - H);
  state = 'play';
  introT = 2.2;
}
function savedBest() {
  try {
    return Number(JSON.parse(localStorage.getItem('h404') || '{}').best) || 0;
  } catch (e) {
    return 0;
  }
}
// solo = quale principe usare da soli (0 Adam, 1 Salomon)
function newGame(n, from, solo) {
  azzeraSegreto();
  nPl = n;
  tpUsi = 0;
  paused = false;
  azzeraModi();
  chi = n > 1 ? 'due' : solo ? 'salomon' : 'adam';
  sorteggiaBonus();
  players = [];
  for (let i = 0; i < n; i++) players.push(mkPlayer(n > 1 ? i : solo || 0));
  if (Q.get('oscuro'))
    players.forEach((q) => {
      q.dark = true;
    });
  if (Q.get('pu'))
    players.forEach((q) => {
      q.armaT = q.sjT = q.sbT = q.imT = 60;
    });
  const m = (Q.get('lvl') || '').match(/^(\d+)-(\d+)$/);
  startLevel(from != null ? from : m ? (m[1] - 1) * 10 + (m[2] - 1) : Number(Q.get('lvl')) || 0);
  if (Q.get('boss')) entraGiardino(8); // prova: direttamente nel giardino
  if (Q.get('bonus')) items.push({ t: 'pg', x: 2 * T + 5, y: players[0].y, w: 18, h: 18, vx: 0, vy: 0, life: 9 });
}
function update(dt) {
  if (hit.KeyM) muted = !muted;
  if (hit.KeyN) musicOn = !musicOn;
  if (hit.KeyP && (state === 'play' || state === 'clear')) paused = !paused;
  if (paused) {
    if (hit.Escape) {
      paused = false;
      state = 'title';
      menu.passo = 0;
    }
    return;
  }
  if (state === 'title') {
    menuStep();
    return;
  }
  if (state === 'storia') {
    storiaStep(dt);
    return;
  }
  if (state === 'frag' || state === 'win') chiudiMondo();
  if (state === 'over' || state === 'win') salvaPunti();
  if (state === 'over' || state === 'win') {
    timer += dt;
    if (timer > 1 && hit.Enter) {
      state = 'title';
      menu.passo = 0;
    }
    return;
  }
  if (state === 'clear' || state === 'frag') {
    timer -= dt;
    if (timer <= 0) avanza();
    fxStep(dt);
    updCam(dt);
    return;
  }
  if (state === 'play') tempoMondo += dt;
  if (bonus && bonus.intro > 0) {
    bonus.intro -= dt;
    if (bonus.intro <= 0) openRoom();
    return;
  }
  if (bonus && bonus.fine > 0) {
    bonus.fine -= dt;
    fxStep(dt);
    if (bonus.fine <= 0) exitBonus();
    return;
  }
  if (bonus) {
    bonus.t -= dt;
    if (bonus.end || bonus.t <= 0 || !enemies.length) {
      fineBonus();
      return;
    }
  } else contStep(dt);
  // Tutti a terra: il gioco si ferma finché qualcuno continua o il conto arriva a zero.
  if (players.every((p) => p.out)) {
    if (!players.some((p) => p.cont > 0)) {
      state = 'over';
      timer = 0;
    }
    return;
  }
  introT -= dt;
  shake = Math.max(0, shake - dt);
  players.forEach((p) => updPlayer(p, dt));
  enemies.forEach((e) => {
    if (!e.dead) updEnemy(e, dt);
  });
  if (LV[lvl].rain) rainStep(dt);
  tpStep(dt);
  updCam(dt);
  bombsL.forEach((b) => bombaStep(b, dt));
  bombsL = bombsL.filter((b) => !b.dead);
  shots.forEach((s) => {
    if (s.disco) {
      discoStep(s, dt);
      return;
    }
    s.x += s.vx * dt;
    s.life -= dt;
    if (wraps()) wrapPos(s);
    if (tile(Math.floor(s.x / T), Math.floor(s.y / T)) === '#') s.life = 0;
    enemies.forEach((e) => {
      if (
        !e.dead &&
        s.life > 0 &&
        ov(
          s.lance
            ? { x: s.x - 24, y: s.y - 14, w: 48, h: 28 }
            : { x: s.x - (s.big ? 11 : 6), y: s.y - (s.big ? 11 : 6), w: s.big ? 22 : 12, h: s.big ? 22 : 12 },
          e,
        )
      ) {
        shotHit(e, s);
        if (!s.lance) s.life = 0;
      }
    });
  });
  bolts.forEach((b) => {
    if (b.g) b.vy += b.g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (wraps()) wrapPos(b);
    if (tile(Math.floor(b.x / T), Math.floor(b.y / T)) === '#') b.life = 0;
    shots.forEach((s) => {
      const r = s.big ? 23 : 18;
      if (b.life > 0 && s.life > 0 && Math.abs(s.x - b.x) < r && Math.abs(s.y - b.y) < r) {
        b.life = 0;
        if (!s.disco) s.life = 0;
        pop(b.x, b.y, '#9cf');
        beep(900, 0.05, 'square', 0.03);
      }
    });
    players.forEach((p) => {
      if (!p.out && b.life > 0 && ov({ x: b.x - 5, y: b.y - 5, w: 10, h: 10 }, p)) {
        b.life = 0;
        hurt(p, 1);
      }
    });
  });
  items.forEach((it) => {
    it.life -= dt;
    it.vy = Math.min(it.vy + G * dt, 500);
    it.vx = 0;
    moveBody(it, dt);
    if (it.life <= 0) it.dead = true;
  });
  shots = shots.filter((s) => s.life > 0);
  bolts = bolts.filter((b) => b.life > 0);
  items = items.filter((i) => !i.dead);
  enemies = enemies.filter((e) => !e.dead);
  fxStep(dt);
  if (players.every((p) => p.out)) return;
  if (bonus) return;
  segretoStep();
  pedaneStep(dt);
  if (wantBonus) {
    enterBonus();
    return;
  }
  if (state === 'play' && !LV[lvl].boss && !LV[lvl].door && enemies.length === 0 && items.length === 0) {
    state = 'clear';
    timer = 2.2;
    players.forEach((p) => {
      p.score += 500;
    });
    beep(660, 0.4, 'triangle', 0.06);
  }
}
function rainStep(dt) {
  const R = LV[lvl].rain;
  if (cp < CPS.length && players.some((p) => !p.out && p.ground && p.y + p.h <= CPS[cp] * T + 1)) {
    cp++;
    rainT = 1;
    text(W / 2 - 60, camY + 100, 'CHECKPOINT!', '#7cf');
    beep(880, 0.25, 'triangle', 0.06);
  }
  rainT -= dt;
  if (rainT > 0 || rainN >= Math.min(R.total, (cp + 1) * R.wave)) return;
  for (let i = 0; i < R.wave; i++) {
    const pool = Object.values(ZT[zoneOf(lvl)])
        .flat()
        .concat(zoneOf(lvl) === 5 ? Object.keys(CLASSICI) : []),
      t = pool[Math.floor(Math.random() * pool.length)],
      row = Math.max(1, Math.floor(camY / T)),
      e = mkEnemy(t, row, 2 + Math.floor(Math.random() * 21));
    enemies.push(e);
    rainN++;
  }
  text(W / 2 - 60, camY + 70, 'ONDATA ' + rainN / R.wave + '/' + R.total / R.wave + '!', '#ff8a5a');
  beep(200, 0.3, 'sawtooth', 0.05);
}
function updCam(dt) {
  const al = players.filter((p) => !p.out);
  if (!al.length) return;
  const my = al.reduce((a, p) => a + p.y, 0) / al.length,
    tgt = Math.max(0, Math.min(nr * T - H, my - H * 0.55));
  camY += (tgt - camY) * Math.min(1, dt * 5);
}
function fxStep(dt) {
  fx.forEach((f) => {
    f.life -= dt;
    if (f.k === 'multi' && !f.detto && f.life < 1.45) {
      f.detto = true;
      annunciaVoce(multiDi(f.n)[0]);
    }
    if (f.still) return;
    f.x += (f.vx || 0) * dt;
    f.y += f.vy * dt;
    if (f.k === 'p' || f.k === 'spr') f.vy += (f.k === 'p' ? 700 : 900) * dt;
    if (f.k === 'spr') f.rot += f.vr * dt;
  });
  fx = fx.filter((f) => f.life > 0);
}
// Se si cambia finestra i tasti si considerano rilasciati e la partita va in pausa.
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  if (state === 'play' || state === 'clear') paused = true;
});
let last = performance.now();
function frame(t) {
  const ms = t - last,
    dt = Math.min(0.033, ms / 1000);
  last = t;
  if (!carico.pronto) {
    drawCarico();
    for (const k in hit) delete hit[k];
    requestAnimationFrame(frame);
    return;
  }
  if (state === 'play' && !paused) regola(ms);
  update(dt);
  musicTick();
  draw(t / 1000);
  for (const k in hit) delete hit[k];
  requestAnimationFrame(frame);
}
if (Q.get('hd')) {
  nitidezza = Number(Q.get('hd'));
  definisci();
} // ?hd=1 disegna come prima
if (Q.get('p') || Q.get('auto')) newGame(Number(Q.get('p')) || 1);
if (Q.get('sim')) for (let i = 0; i < Number(Q.get('sim')) * 60; i++) update(1 / 60);
if (Q.get('dbg'))
  setInterval(
    () =>
      console.log(
        'DBG ' +
          JSON.stringify({
            st: state,
            introT: +introT.toFixed(2),
            tm: Math.round(performance.now()),
            pl: players.map((p) => [Math.round(p.x), Math.round(p.y), p.inv.toFixed(1), p.out, p.lives]),
            en: enemies.length,
          }),
      ),
    1000,
  );
requestAnimationFrame(frame);
