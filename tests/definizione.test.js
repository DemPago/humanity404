// Su uno schermo denso il canvas ha piu' punti, ma il gioco continua a ragionare in 800x608.
'use strict';
const load = require('./harness');

load().run(`assert.equal(cv.width, W);
window.devicePixelRatio = 2; cv.clientWidth = 1200; definisci(); assert.equal(cv.width, 2400); assert.equal(cv.height, 1824);
cv.clientWidth = 5000; definisci(); assert.equal(cv.width, 2400, 'al massimo il triplo');
cv.clientWidth = 200; definisci(); assert.equal(cv.width, W, 'mai sotto 800');
newGame(2, 0); for (let f = 0; f < 60; f++) { update(1 / 60); draw(f / 60); }`);
console.log('test definizione ok');
