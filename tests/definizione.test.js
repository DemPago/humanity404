// Su uno schermo denso il canvas ha piu' punti, ma il gioco continua a ragionare in 800x608.
'use strict';
const load = require('./harness');

load().run(`assert.equal(cv.width, W);
window.devicePixelRatio = 2; cv.clientWidth = 1200; definisci(); assert.equal(cv.width, 1200); assert.equal(cv.height, 912, 'al massimo una volta e mezza');
for (let i = 0; i < 90; i++) regola(16); assert.equal(cv.width, 1200, 'se va liscio resta');
for (let i = 0; i < 90; i++) regola(33); assert.equal(cv.width, 1000, 'se scatta si abbassa');
for (let i = 0; i < 900; i++) regola(33); assert.equal(cv.width, W); nitidezza = 1.5;
cv.clientWidth = 200; definisci(); assert.equal(cv.width, W, 'mai sotto 800');
newGame(2, 0); for (let f = 0; f < 60; f++) { update(1 / 60); draw(f / 60); }`);
console.log('test definizione ok');
