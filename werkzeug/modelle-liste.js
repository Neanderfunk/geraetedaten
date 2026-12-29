#!/usr/bin/env node
/* Schreibt quellen/selector-modelle-<datum>.json aus ffnef/devices.js von
   Neanderfunk/firmware-selector-config: Image-Name -> Hersteller, Modell,
   Version, Kategorie. Mit "--ignore--" verborgene Images fehlen absichtlich.

       werkzeug/modelle-liste.js <klon firmware-selector-config>
*/
const fs = require('fs'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const klon = process.argv[2];
if (!klon) { console.error('Aufruf: modelle-liste.js <klon firmware-selector-config>'); process.exit(1); }
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(klon, 'ffnef', 'devices.js'), 'utf8'), ctx);
const aus = {};
for (const [kategorie, hersteller] of Object.entries(ctx.vendormodels))
  for (const [h, modelle] of Object.entries(hersteller))
    for (const [modell, w] of Object.entries(modelle)) {
      const setzen = (image, e) => { if (!(image in aus)) aus[image] = e; };
      if (typeof w === 'string') setzen(w, { hersteller: h, modell, kategorie, art: 'basis' });
      else for (const [image, version] of Object.entries(w)) {
        if (version === '--ignore--') continue;
        const e = { hersteller: h, modell };
        if (version) e.version = version;
        setzen(image, Object.assign(e, { kategorie, art: 'voll' }));
      }
    }
const stand = execFileSync('git', ['-C', klon, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const datum = new Date().toLocaleDateString('sv');
const ziel = path.join(__dirname, '..', 'quellen', `selector-modelle-${datum}.json`);
fs.writeFileSync(ziel, JSON.stringify({ quelle: `Neanderfunk/firmware-selector-config ffnef/devices.js ${stand}`, modelle: aus }, null, 1) + '\n');
console.log(`${Object.keys(aus).length} Images -> ${ziel}`);
