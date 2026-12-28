// Lancia tutte le prove: node tests/run.js
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const files = ['smoke.js', ...fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.js')).sort()];
let rotti = 0;
for (const f of files) {
  console.log('\n— ' + f);
  if (spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' }).status !== 0) rotti++;
}
console.log(rotti ? '\n' + rotti + ' prove fallite' : '\ntutte le prove superate (' + files.length + ')');
process.exit(rotti ? 1 : 0);
