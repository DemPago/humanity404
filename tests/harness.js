// Carica il gioco senza browser: gli script nell'ordine di index.html, canvas e audio finti, numeri casuali fissi.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..');

module.exports = function load(search = '') {
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, { get: () => () => gradient, set: () => true });
  class Img { constructor() { this.complete = true; this.naturalWidth = 1280; this.naturalHeight = 720; } }
  const num = (...v) => v.forEach((x) => assert(Number.isFinite(x), 'valore audio non valido ' + x));
  const param = () => ({ set value(v) { num(v); }, setValueAtTime: num, linearRampToValueAtTime: num, exponentialRampToValueAtTime: num });
  const clock = { currentTime: 0 }, audio = { notes: 0 }, listeners = {};
  const node = () => ({ frequency: param(), gain: param(), connect() {}, start(t) { audio.notes++; if (t !== undefined) num(t); }, stop() {}, getChannelData: () => new Float32Array(10) });
  class Audio {
    constructor() { this.state = 'running'; this.sampleRate = 100; this.destination = {}; }
    get currentTime() { return clock.currentTime; }
    resume() {}
  }
  for (const k of ['Oscillator', 'Gain', 'BiquadFilter', 'WaveShaper', 'Buffer', 'BufferSource']) Audio.prototype['create' + k] = node;
  const game = {
    location: { search }, URLSearchParams, requestAnimationFrame() {}, setInterval() {},
    addEventListener(n, f) { (listeners[n] = listeners[n] || []).push(f); },
    performance: { now: () => 0 }, localStorage: { getItem: () => null, setItem() {} },
    document: { getElementById: () => ({ getContext: () => ctx }) }, Image: Img, AudioContext: Audio, console, assert, clock, audio,
  };
  game.window = game;
  vm.createContext(game);
  vm.runInContext('let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;', game);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const [, f] of html.matchAll(/<script src="([^"?]+)/g)) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), game, { filename: f });
  game.fire = (type, event = {}) => (listeners[type] || []).forEach((f) => f({ preventDefault() {}, ...event }));
  return { game, run: (code) => vm.runInContext(code, game) };
};
