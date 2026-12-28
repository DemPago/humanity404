// Ogni voce degli sprite deve puntare a un file che esiste, altrimenti nel gioco resta invisibile.
'use strict';
const fs = require('fs'), path = require('path'), load = require('./harness');
const SP = load().run('JSON.stringify(SP)');
for (const [k, s] of Object.entries(JSON.parse(SP))) if (!s.f || !fs.existsSync(path.join(__dirname, '..', 'assets', s.f))) throw new Error('sprite senza file: ' + k);
console.log('test sprite ok');
