// Legge da index.html l'elenco degli script, eseguendo il suo caricatore con una pagina finta.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
module.exports = function pagina(root) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), caricati = [];
  const caricatore = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const finta = { document: { createElement: () => ({}), body: { appendChild: (s) => caricati.push(s) } } };
  vm.createContext(finta);
  const versione = vm.runInContext(caricatore + ';VERSIONE', finta);
  assert(caricati.length > 10 && caricati.every((s) => s.async === false), 'gli script devono restare in ordine');
  return { versione, files: caricati.map((s) => s.src.split('?')[0]) };
};
