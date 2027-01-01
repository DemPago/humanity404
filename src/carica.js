'use strict';
// HUMANITY 404 — prima di cominciare si caricano e si preparano tutti i disegni, con la barra:
// cosi' in partita niente singhiozzi quando un nemico o un'arma compare per la prima volta.
const carico = { fatti: 0, totale: 0, pronto: false };
function precarica() {
  const tutte = [...Object.values(IMG), ...BG, BONUS_BG, GIARDINO_BG];
  carico.totale = tutte.length;
  carico.fatti = 0;
  carico.pronto = false;
  const avanti = () => {
    if (++carico.fatti >= carico.totale) finito();
  };
  tutte.forEach((im) => {
    if (im.decode) im.decode().then(avanti, avanti);
    else avanti();
  }); // se uno manca si va avanti lo stesso
  if (!carico.pronto && typeof setTimeout === 'function') setTimeout(finito, 20000); // con una rete lentissima si parte comunque
}
function finito() {
  if (carico.pronto) return;
  carico.pronto = true;
  if (document.createElement)
    BG.forEach((im, z) => {
      if (im.complete && im.naturalWidth) fondale(z, im);
    });
}
function drawCarico() {
  const k = carico.totale ? carico.fatti / carico.totale : 0;
  ctx.fillStyle = '#060b1c';
  ctx.fillRect(0, 0, W, H);
  center('HUMANITY 404', 230, 56, '#5fe0ff');
  center('Caricamento in corso…', 300, 18, '#cde');
  ctx.strokeStyle = '#2a4a7a';
  ctx.lineWidth = 3;
  ctx.strokeRect(200, 330, 400, 26);
  ctx.fillStyle = '#5fe0ff';
  ctx.fillRect(204, 334, 392 * k, 18);
  center(Math.round(k * 100) + '%', 392, 20, '#ffd23a');
}
precarica();
