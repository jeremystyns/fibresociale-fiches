#!/usr/bin/env node
// Outil de la skill « fiche-metier » : complète et vérifie un fichier projet de l'éditeur Fibre Sociale (format version 3).
//   node fiche.mjs completer brouillon.json [fiche.json] [--forcer] [--conseils]   ajoute identifiants et valeurs par défaut, corrige le texte, vérifie, écrit
//   node fiche.mjs verifier  fiche.json [--conseils]                              vérifie seulement
//   node fiche.mjs resume    fiche.json                                           plan de la fiche (chapitres, écrans, mots)
import fs from 'fs';
import { SCREENS, COVER, INTRO, CHAPTER } from './schema.mjs';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), pos = args.filter((a) => !a.startsWith('--'));
const [cmd, fileIn, fileOut] = pos, CONSEILS = flags.includes('--conseils'), FORCER = flags.includes('--forcer');
if (!['completer', 'verifier', 'resume'].includes(cmd) || !fileIn) { console.error('Usage : fiche.mjs completer|verifier|resume <fichier.json> [sortie.json] [--conseils] [--forcer]'); process.exit(2); }

let data;
try { data = JSON.parse(fs.readFileSync(fileIn, 'utf8')); } catch (e) { console.error('JSON illisible : ' + e.message); process.exit(1); }

const uid = () => Math.random().toString(36).slice(2, 9);
const decode = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const plain = (s) => decode(String(s == null ? '' : s).replace(/<[^>]*>/g, ''));
const words = (s) => plain(s).trim().split(/\s+/).filter(Boolean).length;
const isStr = (v) => typeof v === 'string';
const issues = [], fixes = [];
const E = (where, msg) => issues.push({ lvl: 'error', where, msg });
const W = (where, msg) => issues.push({ lvl: 'warn', where, msg });
const C = (where, msg) => issues.push({ lvl: 'conseil', where, msg });

/* ---------- texte enrichi : corrige les caractères & et < isolés, signale les balises non permises ---------- */
const TAG = /<\/?(b|i|s|mark|a|span)(\s[^>]*)?>/gi;
function fixRich(s, where) {
  s = String(s);
  // tout « < » qui ne démarre pas une balise autorisée devient du texte ; « & » isolé aussi
  let out = '', last = 0, m;
  const segs = [];
  while ((m = TAG.exec(s))) { segs.push([s.slice(last, m.index), false]); segs.push([m[0], true]); last = m.index + m[0].length; }
  segs.push([s.slice(last), false]);
  out = segs.map(([t, isTag]) => (isTag ? t : t.replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z]+);)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'))).join('');
  if (out !== s) fixes.push(where + ' : caractères « & », « < » ou « > » protégés dans le texte');
  // attributs : seuls <a href=https|mailto|tel> et <span style="color:#rrggbb"> sont acceptés
  out.replace(/<a\s+([^>]*)>/gi, (t, a) => { const h = /href\s*=\s*"([^"]*)"/i.exec(a); if (!h || !/^(https:\/\/|mailto:|tel:)/i.test(h[1])) W(where, 'lien sans adresse https:// / mailto: / tel: : il sera ignoré'); return t; });
  out.replace(/<span\s+([^>]*)>/gi, (t, a) => { if (!/style\s*=\s*"\s*color\s*:\s*#[0-9a-f]{6}\s*;?\s*"/i.test(a)) W(where, '<span> sans style="color:#rrggbb" : il sera ignoré'); return t; });
  const opens = (out.match(/<(b|i|s|mark|a|span)[\s>]/gi) || []).length, closes = (out.match(/<\/(b|i|s|mark|a|span)>/gi) || []).length;
  if (opens !== closes) W(where, 'balises ouvrantes et fermantes en nombre différent');
  if (/\n/.test(out) && /<(b|i|s|mark|a|span)[^>]*>[^<]*\n[^<]*<\//i.test(out)) W(where, 'une mise en forme enjambe un saut de ligne : à fermer et rouvrir sur chaque ligne');
  return out;
}
const rawStar = (v, where) => { if (/(^|[^*])\*[^*\s][^*]*\*/.test(v) || /\*\*[^*]+\*\*/.test(v)) W(where, 'astérisques * : ce n’est plus la mise en forme ; utiliser <mark>…</mark> (surlignage) ou <b>…</b> (gras)'); };

/* ---------- code d'intégration vidéo ---------- */
function embedOk(raw) {
  raw = String(raw || '').trim(); if (!raw) return null;
  let src = '';
  if (/<iframe/i.test(raw)) { const m = /<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i.exec(raw); src = m ? m[1] : ''; if (src.startsWith('//')) src = 'https:' + src; }
  else if (/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)\//i.test(raw) || /^https:\/\/[^/\s]+\/(w|videos\/watch|videos\/embed)\/[\w-]+/i.test(raw)) src = raw;
  else return null;
  return /^https:\/\/[^/\s]+/i.test(src) ? src : null;
}

/* ---------- complétion + contrôle d'un jeu de champs ---------- */
function applyFields(fields, obj, where) {
  for (const fd of fields) {
    if (fd.img) {
      if (obj.image == null) obj.image = ''; if (obj.alt == null) obj.alt = ''; if (obj.decorative == null) obj.decorative = false;
      if (isStr(obj.image) && obj.image.trim() && !/^(https:\/\/|data:image\/)/i.test(obj.image.trim())) E(where, 'image : adresse https:// attendue (média déjà téléversé dans Wix)');
      if (obj.image && !obj.decorative && !String(obj.alt).trim()) E(where, 'image sans texte alternatif (« alt ») : le décrire, ou mettre "decorative": true');
      continue;
    }
    if (fd.list) {
      if (!Array.isArray(obj[fd.k])) obj[fd.k] = [];
      const n = obj[fd.k].length;
      if (n < fd.min) E(where, `« ${fd.k} » : ${fd.min} élément(s) au minimum (il y en a ${n})`);
      if (n > fd.max) E(where, `« ${fd.k} » : ${fd.max} éléments au maximum (il y en a ${n})`);
      obj[fd.k].forEach((it, i) => applyFields(fd.fields, it, `${where} › ${fd.k} ${i + 1}`));
      continue;
    }
    if (fd.points) {
      if (!Array.isArray(obj.points)) obj.points = [];
      if (obj.points.length < fd.min || obj.points.length > fd.max) E(where, `« points » : ${fd.min} à ${fd.max} points (il y en a ${obj.points.length})`);
      obj.points.forEach((p, i) => {
        if (typeof p.x !== 'number' || typeof p.y !== 'number' || p.x < 0 || p.x > 100 || p.y < 0 || p.y > 100) E(where, `point ${i + 1} : x et y sont des pourcentages (0 à 100) de l’image`);
        if (!isStr(p.text) || !p.text.trim()) E(where, `point ${i + 1} : texte vide`); else { p.text = fixRich(p.text, `${where} › point ${i + 1}`); if (words(p.text) > 30) C(where, `point ${i + 1} : ${words(p.text)} mots (30 conseillés)`); }
      });
      continue;
    }
    if (fd.answers) {
      if (!Array.isArray(obj.answers)) obj.answers = [];
      if (obj.answers.length < fd.min || obj.answers.length > fd.max) E(where, `« answers » : ${fd.min} à ${fd.max} réponses (il y en a ${obj.answers.length})`);
      obj.answers.forEach((a, i) => { if (!isStr(a) || !a.trim()) E(where, `réponse ${i + 1} vide`); });
      continue;
    }
    let v = obj[fd.k];
    if (fd.t === 'int') { if (v == null) v = obj[fd.k] = fd.def ?? 0; if (!Number.isInteger(v)) E(where, `« ${fd.k} » : entier attendu`); continue; }
    if (fd.t === 'enum') { if (v == null || v === '') v = obj[fd.k] = fd.def; if (!fd.values.includes(v)) E(where, `« ${fd.k} » : valeur ${JSON.stringify(v)} non permise (${fd.values.join(' ou ')})`); continue; }
    if (v == null) v = obj[fd.k] = fd.def != null ? fd.def : '';
    if (!isStr(v)) { E(where, `« ${fd.k} » : texte attendu`); continue; }
    if (fd.t === 'rich') { v = obj[fd.k] = fixRich(v, `${where} › ${fd.k}`); rawStar(v, `${where} › ${fd.k}`); }
    else if (/<\/?(b|i|s|mark|a|span)[\s>]/i.test(v)) W(`${where} › ${fd.k}`, 'champ en texte brut : les balises s’afficheraient telles quelles (pas de mise en forme ici)');
    if (fd.req && !plain(v).trim() && fd.t !== 'embed') E(where, `« ${fd.k} » est vide`);
    if (fd.t === 'embed') {
      if (v.trim() && !embedOk(v)) E(where, 'code d’intégration vidéo non reconnu (code <iframe src="https://…"> complet, ou lien YouTube / Vimeo / PeerTube)');
      if (!v.trim()) W(where, 'pas de vidéo : l’emplacement « Vidéo à venir » sera affiché');
    }
    if (fd.t === 'link' && v.trim() && !/^(https:\/\/|mailto:|tel:)/i.test(v.trim())) E(where, `adresse « ${v} » : https://, mailto: ou tel: attendu`);
    if (CONSEILS && fd.max && words(v) > fd.max) C(where, `« ${fd.k} » : ${words(v)} mots (${fd.max} conseillés)`);
  }
}

const SKIP = /^(id|type|image|alt|url|x|y|correct|decorative|who|style)$/;
function countWords(o) { let n = 0; (function walk(x) { if (typeof x === 'string') n += words(x); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const k of Object.keys(x)) if (!SKIP.test(k)) walk(x[k]); })(o); return n; }

/* ---------- complétion de l'ensemble ---------- */
function complete(d) {
  d.format = 'fibresociale-fiche'; d.version = 3;
  d.meta = Object.assign({ name: '', iframeTitle: '', heightDesktop: 640, heightMobile: 640 }, d.meta || {}); d.meta.rich = true;
  d.cover = Object.assign({ id: uid() }, d.cover || {}); d.cover.type = 'cover';
  applyFields(COVER, d.cover, 'Couverture');
  if (!d.meta.name) d.meta.name = plain(d.cover.title);
  d.intro = Object.assign({ id: uid() }, d.intro || {}); d.intro.type = 'intro';
  applyFields(INTRO, d.intro, 'Écran des chapitres');
  if (!Array.isArray(d.chapters) || !d.chapters.length) { E('Fiche', 'au moins un chapitre est nécessaire ("chapters")'); d.chapters = []; }
  d.chapters.forEach((c, ci) => {
    const cw = `Chapitre ${ci + 1}`;
    Object.assign(c, Object.assign({ id: uid(), image: '', alt: '', decorative: true }, c)); c.decorative = true;
    applyFields(CHAPTER, c, cw);
    if (!Array.isArray(c.screens) || !c.screens.length) { W(cw, 'chapitre sans écran : il n’apparaîtra pas dans le menu de la fiche'); c.screens = []; }
    c.screens.forEach((s, si) => {
      const def = SCREENS[s.type], sw = `${cw} · écran ${si + 1}` + (def ? ` (${def.label})` : '');
      if (!def) { E(sw, `type d’écran inconnu : ${JSON.stringify(s.type)} (types : ${Object.keys(SCREENS).join(', ')})`); return; }
      s.id = s.id || uid();
      if (s.type === 'quiz' && !Array.isArray(s.questions) && (s.question != null || s.answers)) {   // ancienne forme : une seule question dans l'écran
        s.questions = [{ question: s.question, answers: s.answers, correct: s.correct, explanation: s.explanation }];
        delete s.question; delete s.answers; delete s.correct; delete s.explanation; fixes.push(sw + ' : question unique convertie en série (« questions »)');
      }
      applyFields(def.fields, s, sw);
      if (s.type === 'quiz') (s.questions || []).forEach((q, i) => { if (Array.isArray(q.answers) && (q.correct < 0 || q.correct >= q.answers.length)) E(sw, `question ${i + 1} · « correct » : index de la bonne réponse entre 0 et ${q.answers.length - 1}`); });
      if (s.type === 'qcm') {
        const np = (s.profiles || []).length, K = ['a', 'b', 'c', 'd'];
        (s.questions || []).forEach((q, i) => { for (let j = 0; j < np; j++) if (!String(q[K[j]] || '').trim()) E(sw, `question ${i + 1} : la réponse « ${K[j]} » (profil ${String.fromCharCode(65 + j)}) est vide — il faut autant de réponses que de profils (${np})`); });
        (s.profiles || []).forEach((p, i) => { if (!String(p.name || '').trim()) W(sw, `profil ${String.fromCharCode(65 + i)} sans nom`); });
      }
      if (s.type === 'points' && !s.image) E(sw, 'une image à points a besoin d’une image (adresse https://) : sinon utiliser un autre type d’écran');
      if (s.type === 'carrousel') (s.items || []).forEach((x, i) => { if (!String(x.image || '').trim()) E(sw, `image ${i + 1} manquante`); });
      if (s.type !== 'citation' && !plain(s.title).trim()) { /* déjà signalé par req */ }
    });
    if (c.readingTime == null) c.readingTime = Math.max(1, Math.round(countWords(c.screens) / 120 + c.screens.length * 0.3));
  });
  return d;
}

function resume(d) {
  const out = [`Fiche : ${plain(d.meta && d.meta.name || d.cover && d.cover.title)}`, `  Couverture : ${plain(d.cover && d.cover.title)}`];
  (d.chapters || []).forEach((c, i) => {
    out.push(`  Chapitre ${i + 1} : ${plain(c.title)}${c.readingTime ? ` (${c.readingTime} min)` : ''}`);
    (c.screens || []).forEach((s, j) => out.push(`    ${j + 1}. [${SCREENS[s.type] ? SCREENS[s.type].label : s.type}] ${plain(s.title) || '—'}  · ${countWords(s)} mots`));
  });
  const n = (d.chapters || []).reduce((a, c) => a + (c.screens || []).length, 0);
  out.push(`  Total : ${d.chapters.length} chapitre(s), ${n} écran(s)`);
  return out.join('\n');
}

if (cmd === 'resume') { console.log(resume(data)); process.exit(0); }

const before = JSON.stringify(data);
const result = complete(data);
const errs = issues.filter((x) => x.lvl === 'error'), warns = issues.filter((x) => x.lvl === 'warn'), cons = issues.filter((x) => x.lvl === 'conseil');
const show = (arr, tag) => arr.forEach((x) => console.log(`  ${tag} ${x.where} : ${x.msg}`));
console.log(resume(result));
if (fixes.length) { console.log('\nCorrections automatiques :'); [...new Set(fixes)].forEach((x) => console.log('  ~ ' + x)); }
if (errs.length) { console.log(`\n${errs.length} erreur(s) à corriger :`); show(errs, '✗'); }
if (warns.length) { console.log(`\n${warns.length} point(s) à vérifier :`); show(warns, '!'); }
if (CONSEILS && cons.length) { console.log('\nConseils de longueur (indicatifs) :'); show(cons, '·'); }
if (!errs.length && !warns.length) console.log('\nAucune erreur : la fiche est prête à être ouverte dans l’éditeur (« Ouvrir… »).');
else if (!errs.length) console.log('\nAucune erreur bloquante.');

if (cmd === 'completer') {
  const dest = fileOut || fileIn;
  if (errs.length && !FORCER) { console.log(`\nFichier NON écrit (erreurs). Corrige le brouillon, ou utilise --forcer pour écrire quand même.`); process.exit(1); }
  fs.writeFileSync(dest, JSON.stringify(result, null, 2) + '\n');
  console.log(`\nÉcrit : ${dest}`);
}
process.exit(errs.length ? 1 : 0);
