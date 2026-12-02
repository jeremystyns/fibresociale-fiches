// Assemble runtime/bundle.js (gabarit + CSS + JS + exemple) pour que l'éditeur fonctionne sans serveur (même en double-cliquant sur index.html).
// Les polices Poppins (runtime/fonts/*.woff2) sont intégrées au CSS en base64 : la fiche exportée reste un fichier unique, sans appel à Google Fonts (RGPD).
// Usage : node build.mjs   (à relancer après toute modification de runtime/* ou examples/fiche-eje.json)
import fs from 'fs';
const r = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const weights = [400, 600, 700, 900];
const faces = weights.map((w) => {
  const b64 = fs.readFileSync(new URL(`runtime/fonts/poppins-latin-${w}-normal.woff2`, import.meta.url)).toString('base64');
  return `@font-face{font-family:"Poppins";font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
}).join('\n');
const css = r('runtime/runtime.css').replace('/*FONTS*/', () => faces);
const bundle = { tpl: r('runtime/template.html'), css, js: r('runtime/runtime.js'), example: JSON.parse(r('examples/fiche-eje.json')) };
fs.writeFileSync(new URL('runtime/bundle.js', import.meta.url), '/* Généré par build.mjs – ne pas modifier à la main */\nwindow.FS_BUNDLE=' + JSON.stringify(bundle) + ';\n');
console.log('runtime/bundle.js généré (' + Math.round(fs.statSync(new URL('runtime/bundle.js', import.meta.url)).size / 1024) + ' Ko)');
