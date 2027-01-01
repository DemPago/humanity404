'use strict';
// HUMANITY 404 — musica generata dal codice (nessun file audio), un genere per zona. Melodie originali.
// 1 elettronica minimal · 2 jazz · 3 rock · 4 pop · 5 classica. N = musica accesa/spenta, M = tutto l'audio.
let musicOn = true;
const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => (Number(n.slice(-1)) + 1) * 12 + NOTE[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0);
// una battuta di melodia: note separate da spazi, '.' = pausa, '-' = la nota precedente continua
function parse(bar) {
  const out = [];
  bar.split(' ').forEach((n, i) => {
    if (n === '-') {
      if (out.length) out[out.length - 1].len++;
    } else if (n !== '.') out.push({ i, m: midi(n), len: 1 });
  });
  return out;
}

const MU = { bus: null, dirt: null, noise: null, song: -1, step: 0, at: 0 };
function mixer() {
  MU.bus = ac.createGain();
  MU.bus.gain.value = 0.55;
  MU.bus.connect(ac.destination);
  // distorsione per le chitarre
  const sh = ac.createWaveShaper(),
    curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = i / 128 - 1;
    curve[i] = Math.tanh(x * 6);
  }
  sh.curve = curve;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2600;
  const g = ac.createGain();
  g.gain.value = 0.45;
  sh.connect(lp);
  lp.connect(g);
  g.connect(MU.bus);
  MU.dirt = sh;
  MU.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = MU.noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function env(t, dur, vol, att, to) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(to || MU.bus);
  return g;
}
// voce: nota midi, inizio, durata, forma d'onda, volume, attacco, filtro passa-basso, uscita
function voice(m, t, dur, type, vol, att, cut, to) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.value = freq(m);
  let dest = env(t, dur, vol, att || 0.008, to);
  if (cut) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cut;
    f.connect(dest);
    dest = f;
  }
  o.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(t, dur, vol, type, f) {
  const s = ac.createBufferSource();
  s.buffer = MU.noise;
  const flt = ac.createBiquadFilter();
  flt.type = type;
  flt.frequency.value = f;
  s.connect(flt);
  flt.connect(env(t, dur, vol, 0.002));
  s.start(t);
  s.stop(t + dur + 0.02);
}
function kick(t, vol) {
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  o.connect(env(t, 0.2, vol, 0.003));
  o.start(t);
  o.stop(t + 0.22);
}
const snare = (t, vol) => {
  noise(t, 0.16, vol, 'bandpass', 1900);
  voice(55, t, 0.08, 'triangle', vol * 0.6);
};
const hat = (t, vol, dur) => noise(t, dur || 0.04, vol, 'highpass', 7500);

const bars = (list) => list.map(parse);
const play = (mel, bar, i, f) =>
  mel[bar % mel.length].forEach((n) => {
    if (n.i === i) f(n.m, n.len);
  });

// bpm = battiti al minuto; div = passi per battito; len = passi per battuta
const H_ROOT = [50, 50, 55, 50, 50, 55, 57, 50];
const H_MEL = bars([
  'D5 . D5 D5 . F#5',
  'A5 - - F#5 . D5',
  'B4 . D5 G5 . B5',
  'A5 - - - - .',
  'D5 . F#5 A5 . D6',
  'B5 . G5 D6 - B5',
  'C#6 . A5 E5 . A5',
  'D6 - - D5 . .',
]);
const E_BASS = bars(['A1 . . A2 . . A1 . . . G1 . A1 . . .', 'A1 . . A2 . . A1 . . . C2 . D2 . E2 .']);
const E_SEQ = bars([
  'A4 . . . E5 . . . . . D5 . . . . .',
  '. . . . . . C5 . . . . . B4 . . .',
  'A4 . . . E5 . . . . . G5 . . . . .',
  '. . D5 . . . . . . . . . . . . .',
]);
const J_CH = [
  [50, 53, 57, 60],
  [55, 59, 62, 65],
  [48, 52, 55, 59],
  [45, 49, 52, 55],
]; // Dm7 G7 Cmaj7 A7
const J_WALK = [
  [38, 41, 45, 44],
  [43, 47, 50, 49],
  [48, 52, 55, 46],
  [45, 49, 52, 39],
];
const J_MEL = bars([
  '. . . F5 . E5 D5 . . A4 . .',
  'B4 . . D5 . . F5 . E5 - . .',
  '. . . E5 . G5 B5 . . A5 - .',
  'G5 . E5 C#5 . . A4 - . . . .',
  'A4 . D5 F5 . A5 - . . . . .',
  '. . . G5 . F5 E5 . D5 B4 . .',
  'C5 - - . . E5 G5 . . . . .',
  '. . . . . . C#5 . E5 G5 . .',
]);
const R_ROOT = [40, 40, 43, 45, 40, 40, 48, 47]; // Mi Mi Sol La · Mi Mi Do Si
const R_MEL = bars([
  'E5 . . . . . G5 . A5 - . . B5 - . .',
  'D6 . B5 . A5 . G5 . E5 - - - . . . .',
  'G5 . . . B5 . . . D6 - . . B5 . . .',
  'A5 . G5 . A5 . B5 - - - . . . . . .',
]);
const P_CH = [
  [60, 64, 67],
  [55, 59, 62],
  [57, 60, 64],
  [53, 57, 60],
]; // Do Sol Lam Fa
const P_MEL = bars([
  'E5 . E5 G5 . E5 . D5',
  'D5 . D5 G5 . D5 . B4',
  'C5 . C5 E5 . A5 . G5',
  'F5 . E5 . D5 . C5 .',
  'G5 - E5 . C5 . D5 E5',
  'D5 - B4 . G4 . B4 D5',
  'E5 . A5 . G5 . E5 C5',
  'A4 . C5 . F5 E5 D5 .',
]);
const C_CH = [
  [57, 60, 64],
  [50, 53, 57],
  [55, 59, 62],
  [48, 52, 55],
  [53, 57, 60],
  [50, 53, 57],
  [52, 56, 59],
  [57, 60, 64],
]; // Lam Rem Sol Do Fa Rem Mi Lam
const C_MEL = bars([
  'E5 - - . C5 - A4 -',
  'F5 - - . D5 - A4 -',
  'D5 - G5 - F5 E5 D5 -',
  'E5 - - - C5 - G4 -',
  'A4 B4 C5 D5 F5 - A5 -',
  'F5 - E5 D5 A5 - F5 -',
  'E5 - G#5 - B5 - D6 -',
  'C6 B5 A5 - - - . .',
]);

const B_CH = [
  [48, 52, 55, 59],
  [45, 49, 52, 55],
  [50, 53, 57, 60],
  [43, 47, 50, 53],
]; // Domaj7 La7 Rem7 Sol7
const B_MEL = bars([
  'E5 - - G5 . B5 - A5',
  '. . G5 - E5 - C#5 .',
  'F5 - - A5 . C6 - B5',
  '. A5 G5 - F5 - D5 .',
  'G5 - E5 . B4 - D5 E5',
  '- - . . A4 C#5 E5 G5',
  'F5 . E5 D5 - A4 - .',
  'B4 - D5 F5 E5 - - .',
]);
// boss: ostinato di basso in mi frigio, ottoni e un tema che incalza (melodia originale)
const X_ROOT = [40, 40, 41, 40, 40, 43, 41, 39];
const X_MEL = bars([
  'E5 . . . E5 . F5 . E5 - - - . . B4 .',
  'G5 . F5 . E5 . F5 . D#5 - - - - - . .',
  'E5 . . . G5 . B5 . C6 - B5 - G5 - E5 -',
  'F5 - - . E5 . D#5 . E5 - - - - - - .',
]);
// mondo 6: tema di A.I.D.A. in re minore (melodia originale)
const K_ROOT = [50, 50, 46, 48, 50, 53, 46, 45];
const K_MEL = bars([
  'D5 . . F5 . . A5 . . . G#5 . A5 - - .',
  'F5 . . E5 . . D5 . - - . . . . . .',
  'A#4 . . D5 . . F5 . . . E5 . F5 - - .',
  'E5 . . C5 . . G4 . C5 - . . . . . .',
]);
const SONGS = [
  {
    nome: 'elettronica minimal',
    bpm: 118,
    div: 4,
    len: 16,
    play: (i, b, t) => {
      if (i % 4 === 0) kick(t, 0.22);
      if (i % 4 === 2) hat(t, 0.045);
      if (i === 4 || i === 12) noise(t, 0.05, 0.035, 'bandpass', 1200);
      if (b % 4 === 3 && i === 15) hat(t, 0.05, 0.2);
      play(E_BASS, b, i, (m) => voice(m, t, 0.22, 'sawtooth', 0.09, 0.005, 420));
      if (b % 8 >= 2)
        play(E_SEQ, b, i, (m) => {
          voice(m, t, 0.3, 'square', 0.025, 0.005, 1800);
          voice(m, t + 0.38, 0.25, 'square', 0.009, 0.005, 1200);
        });
    },
  },
  {
    nome: 'jazz',
    bpm: 132,
    div: 3,
    len: 12,
    play: (i, b, t, s) => {
      const q = Math.floor(i / 3),
        c = J_CH[b % 4];
      if (i % 3 === 0) voice(J_WALK[b % 4][q], t, s * 2.8, 'triangle', 0.13, 0.01, 700);
      if (i % 3 === 0 || i === 5 || i === 11) noise(t, i % 3 === 0 ? 0.22 : 0.12, 0.022, 'highpass', 5500); // ride swing
      if (i === 3 || i === 9) hat(t, 0.035);
      if (i === 0 || i === 8) c.forEach((m) => voice(m + 12, t, i ? s * 2 : s * 5, 'sine', 0.035, 0.02));
      play(J_MEL, b, i, (m, len) => {
        voice(m, t, s * len + 0.12, 'triangle', 0.07, 0.02);
        voice(m + 12, t, 0.1, 'sine', 0.015);
      });
    },
  },
  {
    nome: 'rock',
    bpm: 142,
    div: 4,
    len: 16,
    play: (i, b, t, s) => {
      const r = R_ROOT[b % 8];
      if (i === 0 || i === 6 || i === 8) kick(t, 0.26);
      if (i === 4 || i === 12) snare(t, 0.13);
      if (i % 2 === 0) hat(t, i % 4 ? 0.025 : 0.04);
      if (i === 0 && b % 4 === 0) noise(t, 0.7, 0.05, 'highpass', 4000);
      if (i % 2 === 0) {
        const lungo = i === 0 || i === 6;
        [r, r + 7, r + 12].forEach((m) => voice(m, t, lungo ? s * 2.4 : s * 1.3, 'sawtooth', 0.11, 0.004, 0, MU.dirt));
        voice(r - 12, t, s * 1.8, 'square', 0.07, 0.004, 500);
      }
      if (b % 8 >= 4) play(R_MEL, b, i, (m, len) => voice(m, t, s * len + 0.08, 'sawtooth', 0.09, 0.01, 0, MU.dirt));
    },
  },
  {
    nome: 'pop',
    bpm: 112,
    div: 2,
    len: 8,
    play: (i, b, t, s) => {
      const c = P_CH[b % 4];
      if (i % 2 === 0) kick(t, 0.22);
      if (i === 2 || i === 6) {
        snare(t, 0.08);
        noise(t + 0.012, 0.09, 0.05, 'bandpass', 1500);
      }
      hat(t, 0.025);
      hat(t + s / 2, 0.012);
      voice(c[0] - 24 + (i % 2 ? 12 : 0), t, s * 0.85, 'square', 0.07, 0.005, 600);
      if (i % 2) c.forEach((m) => voice(m, t, s * 0.8, 'sawtooth', 0.022, 0.01, 2200));
      play(P_MEL, b, i, (m, len) => {
        voice(m, t, s * len + 0.05, 'square', 0.04, 0.01, 3200);
        voice(m - 12, t, s * len, 'triangle', 0.03);
      });
    },
  },
  {
    nome: 'classica',
    bpm: 96,
    div: 2,
    len: 8,
    play: (i, b, t, s) => {
      const c = C_CH[b % 8],
        alberti = [c[0], c[2], c[1], c[2]];
      voice(alberti[i % 4], t, s * 1.1, 'triangle', 0.055, 0.006); // basso albertino
      if (i === 0) {
        voice(c[0] - 12, t, s * 8, 'sine', 0.1, 0.05);
        c.forEach((m) => {
          voice(m + 12, t, s * 8, 'sawtooth', 0.012, 0.25, 1500);
        });
      } // archi
      play(C_MEL, b, i, (m, len) => {
        voice(m, t, s * len + 0.18, 'triangle', 0.085, 0.015);
        voice(m + 12, t, s * len * 0.6, 'sine', 0.018, 0.015);
      });
    },
  },
  {
    nome: 'bossanova',
    bpm: 126,
    div: 2,
    len: 8,
    play: (i, b, t, s) => {
      const c = B_CH[b % 4];
      hat(t, i % 2 ? 0.03 : 0.016, 0.06); // shaker
      if ((b % 2 ? [2, 5] : [0, 3, 6]).includes(i)) noise(t, 0.035, 0.07, 'bandpass', 2400); // bordo del rullante, clave
      if (i === 0 || i === 4) {
        voice(c[0] - 12 + (i ? 7 : 0), t, s * 2.8, 'triangle', 0.14, 0.01, 500);
        kick(t, 0.1);
      }
      if (i === 3 || i === 7) voice(c[0] - 12 + (i === 3 ? 7 : 0), t, s * 0.9, 'triangle', 0.09, 0.01, 500);
      if ([0, 1, 3, 5, 6].includes(i)) c.forEach((m, k) => voice(m + 12, t + k * 0.012, s * 1.1, 'triangle', 0.028, 0.006, 2400)); // chitarra
      play(B_MEL, b, i, (m, len) => voice(m, t, s * len + 0.1, 'sine', 0.085, 0.04)); // flauto
    },
  },
  {
    nome: 'boss',
    bpm: 152,
    div: 4,
    len: 16,
    play: (i, b, t, s) => {
      const r = X_ROOT[b % 8];
      if (i % 4 === 0 || i === 14) kick(t, 0.28);
      if (i === 4 || i === 12) snare(t, 0.14);
      hat(t, i % 4 === 2 ? 0.04 : 0.018);
      if (i === 0 && b % 4 === 0) noise(t, 0.9, 0.06, 'highpass', 3500);
      if (b % 4 === 3 && i > 11) snare(t, 0.07 + (i - 11) * 0.02); // rullata
      voice(r + ([2, 6, 10].includes(i) ? 12 : 0), t, s * 0.9, 'sawtooth', 0.12, 0.004, 650); // basso che martella
      if (i === 0 || i === 6 || i === 10)
        [r + 12, r + 19, r + 24].forEach((m) => voice(m, t, s * (i ? 1.8 : 3.5), 'sawtooth', 0.08, 0.02, 0, MU.dirt)); // ottoni
      if (b % 8 >= 2)
        play(X_MEL, b, i, (m, len) => {
          voice(m, t, s * len + 0.08, 'square', 0.055, 0.008, 2600);
          voice(m - 12, t, s * len, 'sawtooth', 0.04, 0.01, 1200);
        });
    },
  },
  // mondo 6, l'inseguimento: un carillon un po' stonato (A.I.D.A.) sopra un basso che corre
  {
    nome: 'biblioteca',
    bpm: 144,
    div: 4,
    len: 16,
    play: (i, b, t, s) => {
      const r = K_ROOT[b % 8];
      if (i % 4 === 0) kick(t, 0.2);
      if (i === 4 || i === 12) snare(t, 0.08);
      if (i % 2) hat(t, 0.022);
      if (i % 2 === 0) voice(r - 12 + (i % 8 === 6 ? 7 : 0), t, s * 1.7, 'sawtooth', 0.1, 0.004, 560);
      if (i === 0) [r + 12, r + 15, r + 19].forEach((m) => voice(m, t, s * 15, 'sawtooth', 0.016, 0.2, 1500)); // archi
      play(K_MEL, b, i, (m, len) => {
        voice(m + 12, t, s * len + 0.35, 'sine', 0.07, 0.004);
        voice(m + 24.12, t, 0.25, 'triangle', 0.018, 0.004);
      });
    },
  },
  // A.I.D.A. senza maschera: lo stesso carillon, distorto e piu' veloce
  {
    nome: 'aida',
    bpm: 166,
    div: 4,
    len: 16,
    play: (i, b, t, s) => {
      const r = K_ROOT[b % 8];
      if (i % 4 === 0 || i === 10) kick(t, 0.28);
      if (i === 4 || i === 12) snare(t, 0.15);
      hat(t, i % 4 === 2 ? 0.045 : 0.02);
      if (b % 4 === 3 && i > 11) snare(t, 0.08 + (i - 11) * 0.02);
      voice(r - 12 + ([3, 7, 11].includes(i) ? 12 : 0), t, s * 0.9, 'sawtooth', 0.13, 0.004, 700);
      if (i === 0 || i === 6) [r, r + 7, r + 12].forEach((m) => voice(m, t, s * 3, 'sawtooth', 0.09, 0.01, 0, MU.dirt));
      play(K_MEL, b, i, (m, len) => {
        voice(m + 12, t, s * len + 0.2, 'square', 0.035, 0.004, 3200);
        voice(m + 11.7, t, s * len, 'sawtooth', 0.04, 0.01, 0, MU.dirt);
      });
    },
  },
  // caccia alla volpe: galoppo in 6/8 e richiami di corni (melodia originale)
  {
    nome: 'caccia',
    bpm: 116,
    div: 3,
    len: 6,
    play: (i, b, t, s) => {
      const r = H_ROOT[b % 8];
      if (i === 0 || i === 3) {
        kick(t, 0.16);
        voice(r - 12 + (i ? 7 : 0), t, s * 1.6, 'triangle', 0.12, 0.006, 600);
      }
      if (i !== 1 && i !== 4) noise(t, 0.04, i % 3 ? 0.035 : 0.055, 'bandpass', i % 3 ? 900 : 1300); // zoccoli
      if (i === 2 || i === 5) [r + 12, r + 16, r + 19].forEach((n) => voice(n, t, s * 0.7, 'square', 0.014, 0.005, 1600));
      play(H_MEL, b, i, (n, len) => {
        voice(n, t, s * len + 0.06, 'sawtooth', 0.075, 0.025, 1500);
        voice(n - 5, t, s * len, 'sawtooth', 0.035, 0.03, 1100);
      }); // due corni
    },
  },
];

// Chiamata a ogni fotogramma: prenota le note dei prossimi 0,2 secondi. Con boss e mini-boss c'e' il loro tema.
function musicTick() {
  if (!ac || ac.state !== 'running') return;
  if (!MU.bus) mixer();
  const silent = muted || !musicOn || paused || state === 'over' || (state === 'play' && players.length && players.every((p) => p.out));
  MU.bus.gain.value = silent ? 0 : 0.55;
  if (silent) {
    MU.at = 0;
    return;
  }
  const capo = state !== 'title' && !bonus && (LV[lvl].boss || LV[lvl].mini);
  const z =
    state === 'title'
      ? 0
      : bonus
        ? 5
        : LV[lvl].segreto
          ? 6
          : zoneOf(lvl) === 5
            ? SONGS.findIndex((q) => q.nome === (LV[lvl].boss ? 'aida' : LV[lvl].mini ? 'boss' : 'biblioteca'))
            : capo
              ? SONGS.findIndex((q) => q.nome === 'boss')
              : zoneOf(lvl);
  const S = SONGS[z < 0 ? 0 : z];
  if (z !== MU.song) {
    MU.song = z;
    MU.step = 0;
    MU.at = 0;
  }
  if (MU.at < ac.currentTime) MU.at = ac.currentTime + 0.05;
  const fretta = state === 'play' && !bonus && LV[lvl].mini ? 0.92 : 1,
    s = 60 / (S.bpm * fretta) / S.div;
  while (MU.at < ac.currentTime + 0.2) {
    S.play(MU.step % S.len, Math.floor(MU.step / S.len), MU.at, s);
    MU.step++;
    MU.at += s;
  }
}
// il browser fa partire l'audio solo dopo un tasto o un clic; lo si riattiva da qualunque stato di blocco (anche 'interrupted' di Safari)
const audioOn = () => {
  try {
    ac = ac || new AudioContext();
    if (ac.state !== 'running') ac.resume();
  } catch (e) {}
};
addEventListener('keydown', audioOn);
addEventListener('pointerdown', audioOn);
