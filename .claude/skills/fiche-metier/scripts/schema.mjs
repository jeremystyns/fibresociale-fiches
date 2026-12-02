// Schéma des fiches métiers (format projet version 3) – miroir de la description des écrans de l'éditeur (editor/editor.js).
// R = texte enrichi (HTML limité), P = texte brut. max = nombre de mots recommandé (simple conseil, jamais bloquant).
const R = 'rich', P = 'plain';
const f = (k, t, o = {}) => ({ k, t, ...o });
const IMG = { img: true };                       // image + alt + decorative
const L = (k, min, max, fields, o = {}) => ({ k, list: true, min, max, fields, ...o });

export const SCREENS = {
  textimage: { label: 'Texte + image', fields: [f('title', R, { req: 1 }), f('text', R, { req: 1, max: 60 }), f('retenir', R), IMG] },
  puces: { label: 'Liste à puces', fields: [f('title', R, { req: 1 }), f('intro', R), f('style', 'enum', { values: ['ul', 'ol'], def: 'ul' }), L('items', 1, 10, [f('text', R, { req: 1, max: 25 })]), IMG] },
  citation: { label: 'Citation', fields: [f('title', R), f('quote', R, { req: 1, max: 60 }), f('author', P), f('role', P), IMG] },
  video: { label: 'Vidéo', fields: [f('title', R, { req: 1 }), f('url', 'embed'), f('transcript', R, { req: 1 })] },
  carrousel: { label: 'Carrousel d’images', fields: [f('title', R, { req: 1 }), f('intro', R), L('items', 2, 10, [IMG, f('caption', R, { max: 30 })])] },
  cartes: { label: 'Cartes mémo', fields: [f('title', R, { req: 1 }), L('items', 2, 4, [f('front', P, { req: 1 }), f('back', R, { req: 1, max: 30 })])] },
  onglets: { label: 'Onglets', fields: [f('title', R, { req: 1 }), L('items', 2, 4, [f('name', P, { req: 1 }), f('text', R, { req: 1, max: 40 })])] },
  journee: { label: 'Frise chronologique', fields: [f('title', R, { req: 1 }), L('items', 2, 8, [f('time', P, { req: 1 }), f('text', R, { req: 1, max: 15 })])] },
  points: { label: 'Image à points', fields: [f('title', R, { req: 1 }), f('intro', R), IMG, { k: 'points', points: true, min: 2, max: 5 }] },
  dialogue: { label: 'Dialogue', fields: [f('title', R, { req: 1 }), f('intro', R), f('nameA', P, { def: 'Professionnel·le' }), f('nameB', P, { def: 'Jeune' }), L('items', 2, 14, [f('who', 'enum', { values: ['A', 'B'], def: 'A' }), f('text', R, { req: 1, max: 30 })])] },
  moins: { label: 'Accordéon', fields: [f('title', R, { req: 1 }), f('intro', R), L('items', 1, 8, [f('title', P, { req: 1 }), f('text', R, { req: 1, max: 40 })])] },
  quiz: { label: 'Vrai ou faux / quiz', fields: [f('title', R, { req: 1 }), L('questions', 1, 10, [f('question', R, { req: 1 }), { k: 'answers', answers: true, min: 2, max: 4 }, f('correct', 'int', { def: 0 }), f('explanation', R, { max: 40 })])] },
  qcm: { label: 'Questionnaire (profils)', fields: [f('title', R, { req: 1 }), f('intro', R), L('profiles', 2, 4, [f('name', P), f('feedback', R, { req: 1, max: 60 })]), L('questions', 2, 12, [f('question', R, { req: 1 }), f('a', P, { max: 20 }), f('b', P, { max: 20 }), f('c', P, { max: 20 }), f('d', P, { max: 20 })])] },
  coche: { label: 'Liste à cocher', fields: [f('title', R, { req: 1 }), f('intro', R), L('items', 2, 12, [f('text', P, { req: 1, max: 15 })])] },
  swipe: { label: 'Cartes à trier (swipe)', fields: [f('title', R, { req: 1 }), f('intro', R), f('yes', P, { def: 'Ça me parle' }), f('no', P, { def: 'Ça ne me parle pas' }), L('items', 3, 12, [f('text', P, { req: 1, max: 20 })]), f('resultYes', R, { req: 1, max: 60 }), f('resultNo', R, { req: 1, max: 60 })] },
  etoi: { label: 'Pistes de réflexion', fields: [f('title', R, { req: 1 }), f('question', R, { req: 1 }), f('pistes', R)] },
  plus: { label: 'Pour aller plus loin', fields: [f('title', R, { req: 1 }), f('intro', R), L('items', 1, 6, [f('title', P, { req: 1 }), f('text', R), f('label', P), f('url', 'link')])] },
};

export const COVER = [f('kicker', P, { def: 'Fiche métier' }), f('title', R, { req: 1 }), f('tagline', R, { max: 25 }), f('tag1', P), f('tag2', P), f('tag3', P), IMG];
export const INTRO = [f('title', R, { def: 'Chapitres de la <mark>fiche métier</mark>' }), f('intro', R)];
export const CHAPTER = [f('title', R, { req: 1 }), f('subtitle', P)];
export const IMAGE_TYPES = ['cover', 'textimage', 'puces', 'citation', 'points'];
