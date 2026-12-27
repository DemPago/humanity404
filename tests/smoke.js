// Prova senza browser: carica gli script nell'ordine di index.html, gioca tutti i quadri con i bot
// (numeri casuali fissi) e stampa un'impronta di stato e disegno.
// Uso: node tests/smoke.js [cartella del gioco]. Stessa impronta = stesso comportamento.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), assert = require('assert');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const hash = crypto.createHash('sha256'), stato = crypto.createHash('sha256');
const log = (...a) => hash.update(a.map((v) => (typeof v === 'number' ? v.toFixed(3) : typeof v === 'string' ? v : '*')).join(',') + ';');

// Finto canvas: ogni chiamata e proprieta' impostata finisce nell'impronta.
const gradient = { addColorStop: (...a) => log('stop', ...a) };
const ctx = new Proxy({}, { get: (_, k) => (...a) => { log(k, ...a); return gradient; }, set: (_, k, v) => { log('set', k, v); return true; } });
class Img { constructor() { this.complete = true; this.naturalWidth = 1280; this.naturalHeight = 720; } }
class Audio { constructor() { this.currentTime = 0; this.destination = null; }
  createOscillator() { return { frequency: {}, connect() {}, start() {}, stop() {} }; }
  createGain() { return { gain: { exponentialRampToValueAtTime() {} }, connect() {} }; } }
const sandbox = {
  location: { search: '?auto=1' }, URLSearchParams, addEventListener() {}, requestAnimationFrame() {}, setInterval() {},
  performance: { now: () => 0 }, localStorage: { getItem: () => null, setItem() {} },
  document: { getElementById: () => ({ getContext: () => ctx }) }, Image: Img, AudioContext: Audio, console,
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext('let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;', sandbox);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });

const report = vm.runInContext(`(() => {
  const out = { levels: LV.length, bonus: 0, clear: 0 };
  const snap = () => [state, lvl, players.map((p) => [p.x, p.y, p.lives, p.score, p.out]), enemies.map((e) => [e.t, e.x, e.y, e.hp, e.st]), bolts.length, items.length];
  for (let n = 0; n < LV.length; n++) {
    newGame(n % 2 ? 2 : 1, n);
    for (let f = 0; f < 1500; f++) {
      if (f % 400 === 100) players.forEach((p) => { p.imT = 30; p.bombs = 2; });
      if (f === 200 && n % 5 === 0 && state === 'play' && !players[0].out) items.push({ t: 'pg', x: players[0].x, y: players[0].y, w: 18, h: 18, vx: 0, vy: 0, life: 9 });
      if (f === 700 && n % 3 === 0) enemies.length = 0;
      if (f % 300 === 250) { hit.Digit1 = true; hit.Digit2 = true; }
      update(1 / 60); draw(f / 60);
      for (const k in hit) delete hit[k];
      if (bonus && bonus.intro <= 0 && bonus.t > 29.98) out.bonus++;
      if (state === 'clear') out.clear++;
      if (f % 50 === 0) logState(JSON.stringify(snap()));
      for (const p of players) if (!Number.isFinite(p.x + p.y)) throw new Error('posizione non valida, quadro ' + n);
      if (state === 'over' || state === 'win') break;
    }
  }
  state = 'title'; draw(1);
  return out;
})()`, Object.assign(sandbox, { logState: (s) => stato.update(s) }));
assert.strictEqual(report.levels, 50);
assert(report.bonus > 0 && report.clear > 0, 'bonus stage o fine quadro mai raggiunti');
console.log('OK', files.join(' '), JSON.stringify(report), '\nstato', stato.digest('hex').slice(0, 16), '· disegno', hash.digest('hex').slice(0, 16));
