// Assemble runtime/bundle.js (gabarit + CSS + JS + exemple) pour que l'éditeur fonctionne sans serveur (même en double-cliquant sur index.html).
// Usage : node build.mjs   (à relancer après toute modification de runtime/* ou examples/fiche-eje.json)
import fs from 'fs';
const r = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const bundle = { tpl: r('runtime/template.html'), css: r('runtime/runtime.css'), js: r('runtime/runtime.js'), example: JSON.parse(r('examples/fiche-eje.json')) };
fs.writeFileSync(new URL('runtime/bundle.js', import.meta.url), '/* Généré par build.mjs – ne pas modifier à la main */\nwindow.FS_BUNDLE=' + JSON.stringify(bundle) + ';\n');
console.log('runtime/bundle.js généré');
