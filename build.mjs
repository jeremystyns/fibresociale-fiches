// Assemble runtime/bundle.js (gabarit + CSS + JS + exemple) pour que l'éditeur fonctionne sans serveur (même en double-cliquant sur index.html).
// Les polices Poppins (runtime/fonts/*.woff2) sont intégrées au CSS en base64 : la fiche exportée reste un fichier unique, sans appel à Google Fonts (RGPD).
// Usage : node build.mjs   (à relancer après toute modification de runtime/* ou examples/fiche-eje.json)
import fs from 'fs';
const r = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const weights = [400, 700, 900];   // 600 n'est pas intégrée : le navigateur retombe sur 700 (économie de poids)
const faces = weights.map((w) => {
  const b64 = fs.readFileSync(new URL(`runtime/fonts/poppins-latin-${w}-normal.woff2`, import.meta.url)).toString('base64');
  return `@font-face{font-family:"Poppins";font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
}).join('\n');
const css = r('runtime/runtime.css').replace('/*FONTS*/', () => faces);
// Logos (fiche à télécharger en PDF) : WebP optimisés, intégrés en base64 ; mêmes ordre et noms que le bandeau FSE+ du design system
const mime = { webp: 'image/webp', svg: 'image/svg+xml' };
// Logos du site fibresociale.fr (pied de page + logo Fibre Sociale), recadrés et réduits à la taille d'impression
const logoFiles = { fs: 'fibre-sociale.webp', ue: 'ue.webp', region: 'region.webp', apradis: 'apradis.webp', crfpe: 'crfpe.webp', irts: 'irts.webp', ofre: 'ofre.webp' };
const logos = {};
for (const [k, f] of Object.entries(logoFiles)) logos[k] = `data:${mime[f.split('.').pop()]};base64,` + fs.readFileSync(new URL('runtime/logos/' + f, import.meta.url)).toString('base64');
let js = r('runtime/runtime.js');
if (!js.includes('/*LOGOS*/{}') || !js.includes("/*PRINTCSS*/''")) throw new Error('marqueurs LOGOS / PRINTCSS introuvables dans runtime.js');
js = js.replace('/*LOGOS*/{}', () => JSON.stringify(logos)).replace("/*PRINTCSS*/''", () => JSON.stringify(r('runtime/print.css')));
const bundle = { tpl: r('runtime/template.html'), css, js, example: JSON.parse(r('examples/fiche-eje.json')) };
fs.writeFileSync(new URL('runtime/bundle.js', import.meta.url), '/* Généré par build.mjs – ne pas modifier à la main */\nwindow.FS_BUNDLE=' + JSON.stringify(bundle) + ';\n');
console.log('runtime/bundle.js généré (' + Math.round(fs.statSync(new URL('runtime/bundle.js', import.meta.url)).size / 1024) + ' Ko)');
