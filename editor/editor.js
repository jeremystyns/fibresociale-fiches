/* Fibre Sociale – éditeur de fiches métiers. Application autonome : aucune dépendance, aucun serveur, aucun compte. */
(function () {
  'use strict';
  var B = window.FS_BUNDLE, RT = window.FSRuntime;
  var KEY = 'fs-fiche-editeur-v1';
  var fid = 0;

  /* ---------- Petits utilitaires ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag), k, v, i, c;
    for (k in (attrs || {})) {
      v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) e.append(x); }); else e.append(c);
    }
    return e;
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function words(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  function plain(s) { return String(s || '').replace(/\*+/g, ''); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function slug(s) {
    return String(s || 'fiche').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'fiche';
  }
  function kb(n) { return Math.round(n / 1024) + ' Ko'; }
  function round1(n) { return Math.max(0, Math.min(100, Math.round(n * 10) / 10)); }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

  /* ---------- Description des écrans (schéma des formulaires) ---------- */
  var TITLE_HELP = 'Astuce : entoure un mot avec des étoiles, par exemple « Le métier *en bref* », pour le souligner en jaune.';
  var imageField = { type: 'image', label: 'Image' };
  var T = {
    cover: {
      label: 'Couverture', desc: 'Le premier écran : le nom du métier, une accroche et trois étiquettes.',
      blank: function () { return { kicker: 'Fiche métier', title: '', tagline: '', tag1: '', tag2: '', tag3: '', image: '', alt: '', decorative: false }; },
      fields: [
        { k: 'kicker', label: 'Rubrique (petit texte au-dessus du titre)', type: 'text', help: 'Exemple : Fiche métier · Petite enfance' },
        { k: 'title', label: 'Intitulé du métier', type: 'text', help: TITLE_HELP },
        { k: 'tagline', label: 'Accroche', type: 'textarea', rows: 3, max: 25, help: 'Une ou deux phrases qui donnent envie de continuer.' },
        { k: 'tag1', label: 'Étiquette 1 – niveau', type: 'text', help: 'Exemple : Bac + 3' },
        { k: 'tag2', label: 'Étiquette 2 – durée ou diplôme', type: 'text', help: 'Exemple : Diplôme d’État' },
        { k: 'tag3', label: 'Étiquette 3 – public accompagné', type: 'text', help: 'Exemple : Enfants de 0 à 7 ans' },
        imageField]
    },
    textimage: {
      label: 'Texte + image', desc: 'Un titre, un court texte, une image et, si tu veux, un encadré « À retenir ».',
      blank: function () { return { title: '', text: '', retenir: '', image: '', alt: '', decorative: false }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'text', label: 'Texte', type: 'textarea', rows: 6, max: 60, help: 'Phrases courtes, mots simples. Une ligne qui commence par « - » devient une puce ; **mot** met en gras.' },
        { k: 'retenir', label: 'Encadré « À retenir » (facultatif)', type: 'textarea', rows: 3 },
        imageField]
    },
    video: {
      label: 'Vidéo', desc: 'Un témoignage ou une interview, avec obligatoirement une transcription ou un résumé.',
      blank: function () { return { title: '', url: '', transcript: '' }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'url', label: 'Lien de la vidéo', type: 'text', kind: 'video', help: 'Lien YouTube, Vimeo ou PeerTube (https://…). Laisse vide si la vidéo n’est pas encore prête : un emplacement « Vidéo à venir » s’affichera.' },
        { k: 'transcript', label: 'Transcription ou résumé (obligatoire)', type: 'textarea', rows: 6, help: 'Indispensable pour les personnes sourdes ou malentendantes. Rappel : chaque témoignage filmé nécessite une autorisation signée de droit à l’image et à la voix (elle n’est pas stockée ici).' }]
    },
    cartes: {
      label: 'Cartes mémo', desc: '2 à 4 cartes à retourner : une idée au recto, l’explication au verso.',
      blank: function () { return { title: '', items: [{ front: '', back: '' }, { front: '', back: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        {
          k: 'items', type: 'list', label: 'Cartes', itemName: 'Carte', min: 2, max: 4, add: 'Ajouter une carte', blank: function () { return { front: '', back: '' }; },
          fields: [{ k: 'front', label: 'Recto (court)', type: 'text' }, { k: 'back', label: 'Verso', type: 'textarea', rows: 3, max: 30 }]
        }]
    },
    onglets: {
      label: 'Onglets / lieux', desc: '2 à 4 onglets, par exemple les lieux où l’on exerce le métier.',
      blank: function () { return { title: '', items: [{ name: '', text: '' }, { name: '', text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        {
          k: 'items', type: 'list', label: 'Onglets', itemName: 'Onglet', min: 2, max: 4, add: 'Ajouter un onglet', blank: function () { return { name: '', text: '' }; },
          fields: [{ k: 'name', label: 'Nom de l’onglet (court)', type: 'text' }, { k: 'text', label: 'Texte', type: 'textarea', rows: 4, max: 40 }]
        }]
    },
    journee: {
      label: 'Journée type', desc: '3 à 6 moments de la journée, avec l’heure.',
      blank: function () { return { title: '', items: [{ time: '', text: '' }, { time: '', text: '' }, { time: '', text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        {
          k: 'items', type: 'list', label: 'Étapes', itemName: 'Étape', min: 3, max: 6, add: 'Ajouter une étape', blank: function () { return { time: '', text: '' }; },
          fields: [{ k: 'time', label: 'Heure', type: 'text', help: 'Exemple : 7 h 30' }, { k: 'text', label: 'Ce qui se passe', type: 'text', max: 15 }]
        }]
    },
    points: {
      label: 'Image à points', desc: 'Une image avec 2 à 5 points numérotés sur lesquels on touche pour lire une explication.',
      blank: function () { return { title: '', intro: '', image: '', alt: '', decorative: false, points: [{ x: 30, y: 35, text: '' }, { x: 70, y: 65, text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'text' },
        imageField,
        { k: 'points', type: 'points', label: 'Points', min: 2, max: 5 }]
    },
    quiz: {
      label: 'Vrai ou faux / quiz', desc: 'Une affirmation ou une question, 2 à 4 réponses, la bonne réponse et une explication.',
      blank: function () { return { title: 'Vrai ou *faux* ?', question: '', answers: ['Vrai', 'Faux'], correct: 1, explanation: '' }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'question', label: 'Affirmation ou question', type: 'text' },
        { k: 'answers', type: 'answers', label: 'Réponses possibles', min: 2, max: 4 },
        { k: 'explanation', label: 'Explication affichée après la réponse', type: 'textarea', rows: 3, max: 40 }]
    },
    moins: {
      label: 'Ce qu’on dit moins', desc: 'Les réalités difficiles du métier. Cet écran est obligatoire dans chaque fiche : il évite d’idéaliser le métier.',
      blank: function () { return { title: 'Ce qu’on *dit moins*', intro: '', items: [{ title: '', text: '' }, { title: '', text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'textarea', rows: 2 },
        {
          k: 'items', type: 'list', label: 'Réalités du métier', itemName: 'Réalité', min: 2, max: 6, add: 'Ajouter une réalité', blank: function () { return { title: '', text: '' }; },
          fields: [{ k: 'title', label: 'Intitulé (court)', type: 'text' }, { k: 'text', label: 'Explication', type: 'textarea', rows: 3, max: 40 }]
        }]
    },
    etoi: {
      label: 'Et toi ?', desc: 'Une question pour faire réfléchir, sans réponse attendue.',
      blank: function () { return { title: 'Et *toi* ?', question: '', pistes: '' }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'question', label: 'Question de réflexion', type: 'text' },
        { k: 'pistes', label: 'Pistes de réflexion (facultatif)', type: 'textarea', rows: 4, help: 'Une piste par ligne.' }]
    },
    plus: {
      label: 'Pour aller plus loin', desc: 'Formation, Parcoursup, contacts, ateliers et immersions Fibre Sociale.',
      blank: function () {
        return {
          title: 'Pour aller *plus loin*', intro: '', items: [
            { title: 'La formation', text: '', label: '', url: '' }, { title: 'Rencontrer des pros', text: '', label: '', url: '' }]
        };
      },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'text' },
        {
          k: 'items', type: 'list', label: 'Blocs', itemName: 'Bloc', min: 1, max: 6, add: 'Ajouter un bloc', blank: function () { return { title: '', text: '', label: '', url: '' }; },
          fields: [
            { k: 'title', label: 'Titre du bloc', type: 'text', help: 'Exemples : La formation, Parcoursup, Contacts, Ateliers et immersions' },
            { k: 'text', label: 'Texte', type: 'textarea', rows: 3 },
            { k: 'label', label: 'Texte du bouton (facultatif)', type: 'text' },
            { k: 'url', label: 'Adresse du bouton (https://…, mailto: ou tel:)', type: 'text' }]
        }]
    }
  };
  var ORDER = ['cover', 'textimage', 'video', 'cartes', 'onglets', 'journee', 'points', 'quiz', 'moins', 'etoi', 'plus'];

  /* ---------- État ---------- */
  var state, sel = 0, mode = 'mobile', placingStatus = '';
  function newState() {
    return {
      format: 'fibresociale-fiche', version: 1,
      meta: { name: '', iframeTitle: '', heightDesktop: 640, heightMobile: 640 },
      screens: [mk('cover'), mk('textimage'), mk('moins')]
    };
  }
  function mk(type) { return Object.assign({ id: uid(), type: type }, T[type].blank()); }
  function normalize(s) {
    var n = newState(), skipped = 0;
    n.meta = Object.assign(n.meta, s && s.meta || {});
    n.meta.heightDesktop = +n.meta.heightDesktop || 640;
    n.meta.heightMobile = +n.meta.heightMobile || 640;
    n.screens = [];
    ((s && s.screens) || []).forEach(function (x) {
      if (!x || !T[x.type]) { skipped++; return; }
      var o = Object.assign({ id: uid() }, T[x.type].blank(), x);
      n.screens.push(o);
    });
    n.skipped = skipped;
    return n;
  }

  /* ---------- Éléments de la page ---------- */
  var elList = $('#screens'), elForm = $('#form'), elFrame = $('#frame'), elFit = $('#frame-fit'), elPane = $('#preview-pane');
  var elStatus = $('#status'), elName = $('#meta-name');

  /* ---------- Sauvegarde automatique ---------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      elStatus.textContent = 'Brouillon enregistré dans ce navigateur à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '.';
    } catch (e) {
      elStatus.textContent = 'Sauvegarde automatique impossible (images trop lourdes ?). Pense à utiliser « Enregistrer » pour garder ton travail.';
    }
  }
  var changed = debounce(function () { refreshList(); refreshPreview(); save(); }, 300);

  /* ---------- Champs de formulaire ---------- */
  function fText(f, obj) {
    var id = 'f' + (++fid), wrap = h('div', { class: 'fld' });
    var inp = h(f.type === 'textarea' ? 'textarea' : 'input', { id: id, rows: f.type === 'textarea' ? (f.rows || 3) : null, type: f.type === 'textarea' ? null : 'text' });
    inp.value = obj[f.k] || '';
    var desc = [], help = f.help ? h('p', { class: 'help', id: id + 'h', text: f.help }) : null, cnt = null, vmsg = null;
    if (help) desc.push(id + 'h');
    wrap.append(h('label', { for: id, text: f.label }), help || '');
    wrap.append(inp);
    if (f.max) {
      cnt = h('p', { class: 'cnt', id: id + 'c' }); wrap.append(cnt); desc.push(id + 'c');
    }
    if (f.kind === 'video') { vmsg = h('p', { class: 'cnt', id: id + 'v', 'aria-live': 'polite' }); wrap.append(vmsg); desc.push(id + 'v'); }
    if (desc.length) inp.setAttribute('aria-describedby', desc.join(' '));
    function upd() {
      if (cnt) {
        var n = words(inp.value), over = n > f.max;
        cnt.textContent = n + ' / ' + f.max + ' mots' + (over ? ' – un peu long, pense à raccourcir' : '');
        cnt.classList.toggle('over', over);
      }
      if (vmsg) {
        var v = inp.value.trim(), e = v && RT.embedUrl(v);
        vmsg.textContent = !v ? '' : e ? 'Lien reconnu : ' + e.kind + '.' : 'Lien non reconnu. Colle l’adresse complète (https://…) d’une vidéo YouTube, Vimeo ou PeerTube.';
        vmsg.classList.toggle('over', !!v && !e);
      }
    }
    inp.addEventListener('input', function () { obj[f.k] = inp.value; upd(); changed(); });
    upd();
    return wrap;
  }

  function fImage(f, obj) {
    var id = 'f' + (++fid), wrap = h('fieldset', { class: 'fld img' });
    wrap.append(h('legend', { text: f.label }));
    var thumb = h('div', { class: 'thumb' });
    function drawThumb() {
      thumb.innerHTML = '';
      if (obj.image) thumb.append(h('img', { src: obj.image, alt: '' }));
      else thumb.append(h('span', { text: 'Aucune image' }));
    }
    drawThumb();
    var isData = /^data:/.test(obj.image || '');
    var url = h('input', { id: id, type: 'text', placeholder: 'https://…' });
    url.value = isData ? '' : (obj.image || '');
    var note = h('p', { class: 'help', 'aria-live': 'polite', text: isData ? 'Image intégrée dans la fiche (' + kb(obj.image.length * 0.75) + ').' : '' });
    var file = h('input', { type: 'file', accept: 'image/*', id: id + 'f', class: 'sr-only' });
    var altId = id + 'a', alt = h('input', { id: altId, type: 'text' }), dec = h('input', { type: 'checkbox', id: id + 'd' });
    alt.value = obj.alt || ''; dec.checked = !!obj.decorative; alt.disabled = dec.checked;
    url.addEventListener('change', function () { obj.image = url.value.trim(); changed(); redrawFormKeepFocus(); });
    file.addEventListener('change', function () {
      var fl = file.files[0]; if (!fl) return;
      readImage(fl, function (res, err) {
        if (err) { note.textContent = err; return; }
        obj.image = res; url.value = ''; note.textContent = 'Image intégrée dans la fiche (' + kb(res.length * 0.75) + ').';
        changed(); drawThumb(); redrawFormKeepFocus();
      });
    });
    alt.addEventListener('input', function () { obj.alt = alt.value; changed(); });
    dec.addEventListener('change', function () { obj.decorative = dec.checked; alt.disabled = dec.checked; changed(); });
    wrap.append(
      thumb,
      h('div', { class: 'fld' }, h('label', { for: id, text: 'Adresse de l’image (recommandé)' }),
        h('p', { class: 'help', text: 'Téléverse l’image dans les médias du site Wix, puis colle ici son adresse. Ton administrateur du site peut le faire pour toi.' }), url),
      h('div', { class: 'row' },
        h('label', { class: 'btn sec small', for: id + 'f', tabindex: 0, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } } }, 'Ou intégrer une petite image'), file,
        obj.image ? h('button', { type: 'button', class: 'btn sec small', onclick: function () { obj.image = ''; url.value = ''; changed(); redrawFormKeepFocus(); } }, 'Retirer l’image') : ''),
      note,
      h('div', { class: 'fld' }, h('label', { for: altId, text: 'Texte alternatif (décris l’image pour les personnes qui ne la voient pas)' }), alt),
      h('div', { class: 'chk' }, dec, h('label', { for: id + 'd', text: 'Image purement décorative (pas de texte alternatif nécessaire)' })));
    return wrap;
  }
  // Réduit les photos intégrées pour garder un fichier léger
  function readImage(file, cb) {
    var rd = new FileReader();
    rd.onerror = function () { cb(null, 'Lecture impossible.'); };
    rd.onload = function () {
      if (/svg|gif/.test(file.type)) {
        if (file.size > 150 * 1024) return cb(null, 'Cette image est trop lourde pour être intégrée (max 150 Ko). Utilise plutôt une adresse web.');
        return cb(rd.result);
      }
      var im = new Image();
      im.onerror = function () { cb(null, 'Ce fichier n’est pas une image lisible.'); };
      im.onload = function () {
        var w = Math.min(800, im.width), r = w / im.width, c = document.createElement('canvas');
        c.width = w; c.height = Math.round(im.height * r);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.78));
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }

  function fList(f, obj) {
    var arr = obj[f.k] = obj[f.k] || [], box = h('div', { class: 'list' }), wrap = h('fieldset', { class: 'fld lst' }, h('legend', { text: f.label + ' (' + f.min + ' à ' + f.max + ')' }), box);
    function draw(focusIdx) {
      box.innerHTML = '';
      arr.forEach(function (it, i) {
        var card = h('fieldset', { class: 'item' }, h('legend', { text: f.itemName + ' ' + (i + 1) }));
        f.fields.forEach(function (sf) { card.append(fText(sf, it)); });
        card.append(h('div', { class: 'row tools' },
          h('button', { type: 'button', class: 'btn sec small', disabled: i === 0, 'aria-label': 'Monter : ' + f.itemName + ' ' + (i + 1), onclick: function () { move(i, -1); } }, '↑ Monter'),
          h('button', { type: 'button', class: 'btn sec small', disabled: i === arr.length - 1, 'aria-label': 'Descendre : ' + f.itemName + ' ' + (i + 1), onclick: function () { move(i, 1); } }, '↓ Descendre'),
          h('button', { type: 'button', class: 'btn sec small danger', disabled: arr.length <= f.min, onclick: function () { arr.splice(i, 1); draw(); changed(); } }, 'Supprimer')));
        box.append(card);
      });
      box.append(h('button', { type: 'button', class: 'btn sec', disabled: arr.length >= f.max, onclick: function () { arr.push(f.blank()); draw(arr.length - 1); changed(); } }, '+ ' + f.add));
      if (focusIdx != null) { var c = box.querySelectorAll('.item')[focusIdx]; if (c) c.querySelector('input,textarea').focus(); }
    }
    function move(i, d) { var t = arr[i]; arr[i] = arr[i + d]; arr[i + d] = t; draw(); changed(); }
    draw();
    return wrap;
  }

  function fAnswers(f, obj) {
    var arr = obj.answers = obj.answers || [], box = h('div', { class: 'list' }), gname = 'ans' + (++fid);
    var wrap = h('fieldset', { class: 'fld lst' }, h('legend', { text: f.label + ' (' + f.min + ' à ' + f.max + ') – coche la bonne réponse' }), box);
    function draw(focusIdx) {
      box.innerHTML = '';
      arr.forEach(function (a, i) {
        var rid = 'f' + (++fid), r = h('input', { type: 'radio', name: gname, id: rid + 'r', 'aria-label': 'Bonne réponse : réponse ' + (i + 1) }), t = h('input', { type: 'text', id: rid, 'aria-label': 'Réponse ' + (i + 1) });
        r.checked = (+obj.correct || 0) === i; t.value = a;
        r.addEventListener('change', function () { obj.correct = i; changed(); });
        t.addEventListener('input', function () { arr[i] = t.value; changed(); });
        box.append(h('div', { class: 'ansrow' }, r, t, h('button', { type: 'button', class: 'btn sec small danger', disabled: arr.length <= f.min, 'aria-label': 'Supprimer la réponse ' + (i + 1), onclick: function () { arr.splice(i, 1); if (obj.correct >= arr.length) obj.correct = 0; draw(); changed(); } }, '×')));
      });
      box.append(h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn sec', disabled: arr.length >= f.max, onclick: function () { arr.push(''); draw(arr.length - 1); changed(); } }, '+ Ajouter une réponse'),
        h('button', { type: 'button', class: 'btn sec', onclick: function () { obj.answers = arr = ['Vrai', 'Faux']; obj.correct = 1; draw(); changed(); } }, 'Utiliser « Vrai / Faux »')));
      if (focusIdx != null) { var c = box.querySelectorAll('input[type=text]')[focusIdx]; if (c) c.focus(); }
    }
    draw();
    return wrap;
  }

  function fPoints(f, obj) {
    var arr = obj.points = obj.points || [], placing = -1;
    var stage = h('div', { class: 'pts-stage' }), box = h('div', { class: 'list' }), hint = h('p', { class: 'help', 'aria-live': 'polite' });
    var wrap = h('fieldset', { class: 'fld lst' }, h('legend', { text: f.label + ' (' + f.min + ' à ' + f.max + ')' }), stage, hint, box);
    function drawStage() {
      stage.innerHTML = '';
      if (!obj.image) { stage.append(h('p', { class: 'help', text: 'Ajoute d’abord une image ci-dessus pour placer les points.' })); return; }
      var wrapEl = h('div', { class: 'hs-edit' }), im = h('img', { src: obj.image, alt: '' });
      wrapEl.append(im);
      arr.forEach(function (p, i) { wrapEl.append(h('span', { class: 'mk' + (i === placing ? ' on' : ''), style: 'left:' + p.x + '%;top:' + p.y + '%', text: String(i + 1) })); });
      im.addEventListener('click', function (e) {
        if (placing < 0) return;
        var r = im.getBoundingClientRect(), p = arr[placing];
        p.x = round1((e.clientX - r.left) / r.width * 100); p.y = round1((e.clientY - r.top) / r.height * 100);
        placing = -1; draw(); changed();
      });
      stage.append(wrapEl);
      hint.textContent = placing >= 0 ? 'Clique sur l’image pour placer le point ' + (placing + 1) + '.' : '';
    }
    function draw(focusIdx) {
      drawStage(); box.innerHTML = '';
      hint.textContent = placing >= 0 ? 'Clique sur l’image pour placer le point ' + (placing + 1) + '.' : 'Pour placer un point : bouton « Placer sur l’image », puis clic sur l’image.';
      arr.forEach(function (p, i) {
        var card = h('fieldset', { class: 'item' }, h('legend', { text: 'Point ' + (i + 1) }));
        card.append(fText({ k: 'text', label: 'Texte du point', type: 'textarea', rows: 3, max: 30 }, p));
        var xi = h('input', { type: 'number', min: 0, max: 100, step: 0.1, id: 'f' + (++fid) + 'x' }), yi = h('input', { type: 'number', min: 0, max: 100, step: 0.1, id: 'f' + (++fid) + 'y' });
        xi.value = p.x; yi.value = p.y;
        xi.addEventListener('input', function () { p.x = round1(+xi.value); drawStage(); changed(); });
        yi.addEventListener('input', function () { p.y = round1(+yi.value); drawStage(); changed(); });
        card.append(h('div', { class: 'row' },
          h('div', { class: 'fld mini' }, h('label', { for: xi.id, text: 'Position horizontale (%)' }), xi),
          h('div', { class: 'fld mini' }, h('label', { for: yi.id, text: 'Position verticale (%)' }), yi)),
          h('div', { class: 'row tools' },
            h('button', { type: 'button', class: 'btn sec small', disabled: !obj.image, onclick: function () { placing = i; draw(); } }, 'Placer sur l’image'),
            h('button', { type: 'button', class: 'btn sec small danger', disabled: arr.length <= f.min, onclick: function () { arr.splice(i, 1); placing = -1; draw(); changed(); } }, 'Supprimer')));
        box.append(card);
      });
      box.append(h('button', { type: 'button', class: 'btn sec', disabled: arr.length >= f.max, onclick: function () { arr.push({ x: 50, y: 50, text: '' }); draw(arr.length - 1); changed(); } }, '+ Ajouter un point'));
      if (focusIdx != null) { var c = box.querySelectorAll('.item')[focusIdx]; if (c) c.querySelector('textarea').focus(); }
    }
    draw();
    return wrap;
  }

  function buildFields(fields, obj, parent) {
    fields.forEach(function (f) {
      var el;
      if (f.type === 'text' || f.type === 'textarea') el = fText(f, obj);
      else if (f.type === 'image') el = fImage(f, obj);
      else if (f.type === 'list') el = fList(f, obj);
      else if (f.type === 'answers') el = fAnswers(f, obj);
      else if (f.type === 'points') el = fPoints(f, obj);
      if (el) parent.append(el);
    });
  }

  /* ---------- Formulaire de l'écran sélectionné ---------- */
  function renderForm() {
    elForm.innerHTML = '';
    var s = state.screens[sel];
    if (!s) { elForm.append(h('p', { class: 'empty', text: 'Aucun écran. Utilise « Ajouter un écran » pour commencer.' })); return; }
    var d = T[s.type];
    elForm.append(h('h2', { id: 'form-h', tabindex: -1, text: 'Écran ' + (sel + 1) + ' · ' + d.label }), h('p', { class: 'help', text: d.desc }));
    buildFields(d.fields, s, elForm);
  }
  function redrawFormKeepFocus() {
    var y = elForm.scrollTop, id = document.activeElement && document.activeElement.id;
    renderForm(); elForm.scrollTop = y;
    if (id) { var e = document.getElementById(id); if (e) e.focus(); }
  }

  /* ---------- Liste des écrans ---------- */
  var dragFrom = -1;
  function screenLabel(s) { return plain(s.title) || (s.type === 'cover' ? '' : '') || T[s.type].label; }
  function refreshList() {
    var issues = check(), bad = {};
    issues.forEach(function (x) { if (x.i != null && x.lvl !== 'info') bad[x.i] = Math.max(bad[x.i] || 0, x.lvl === 'error' ? 2 : 1); });
    elList.innerHTML = '';
    state.screens.forEach(function (s, i) {
      var li = h('li', { class: i === sel ? 'cur' : '', draggable: 'true' });
      var main = h('button', { type: 'button', class: 'pick', 'aria-current': i === sel ? 'true' : null, onclick: function () { select(i); } },
        h('span', { class: 'num', text: String(i + 1) }),
        h('span', { class: 'lbl' }, h('strong', { text: screenLabel(s) }), h('small', { text: T[s.type].label })),
        bad[i] ? h('span', { class: 'flag ' + (bad[i] === 2 ? 'err' : 'warn'), title: bad[i] === 2 ? 'À corriger' : 'À vérifier', 'aria-label': bad[i] === 2 ? 'à corriger' : 'à vérifier', text: '!' }) : '');
      var tools = h('span', { class: 'tools' },
        h('button', { type: 'button', 'aria-label': 'Monter l’écran ' + (i + 1), disabled: i === 0, onclick: function () { moveScreen(i, i - 1); } }, '↑'),
        h('button', { type: 'button', 'aria-label': 'Descendre l’écran ' + (i + 1), disabled: i === state.screens.length - 1, onclick: function () { moveScreen(i, i + 1); } }, '↓'),
        h('button', { type: 'button', 'aria-label': 'Dupliquer l’écran ' + (i + 1), onclick: function () { dup(i); } }, '⧉'),
        h('button', { type: 'button', 'aria-label': 'Supprimer l’écran ' + (i + 1), class: 'danger', onclick: function () { del(i); } }, '🗑'));
      li.addEventListener('dragstart', function (e) { dragFrom = i; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(i)); } catch (x) { } });
      li.addEventListener('dragover', function (e) { e.preventDefault(); li.classList.add('over'); });
      li.addEventListener('dragleave', function () { li.classList.remove('over'); });
      li.addEventListener('drop', function (e) { e.preventDefault(); li.classList.remove('over'); if (dragFrom >= 0 && dragFrom !== i) moveScreen(dragFrom, i); dragFrom = -1; });
      li.append(main, tools); elList.append(li);
    });
    $('#count').textContent = state.screens.length + (state.screens.length > 1 ? ' écrans' : ' écran');
  }
  function select(i) { sel = Math.max(0, Math.min(i, state.screens.length - 1)); renderForm(); refreshList(); refreshPreview(true); }
  function moveScreen(from, to) {
    var s = state.screens.splice(from, 1)[0]; state.screens.splice(to, 0, s);
    sel = to; renderForm(); refreshList(); refreshPreview(true); save();
    var b = elList.querySelectorAll('li')[to]; if (b) { var t = b.querySelector('.tools button:not([disabled])'); }
  }
  function dup(i) {
    var c = clone(state.screens[i]); c.id = uid(); state.screens.splice(i + 1, 0, c); select(i + 1); save();
  }
  function del(i) {
    if (!confirm('Supprimer l’écran ' + (i + 1) + ' (« ' + screenLabel(state.screens[i]) + ' ») ?')) return;
    state.screens.splice(i, 1); select(Math.min(i, state.screens.length - 1)); save();
  }

  /* ---------- Ajout d'un écran ---------- */
  var dlgAdd = $('#dlg-add');
  (function () {
    var box = $('#add-types');
    ORDER.forEach(function (t) {
      box.append(h('button', { type: 'button', class: 'type', onclick: function () {
        var s = mk(t); state.screens.splice(sel + 1, 0, s); dlgAdd.close(); select(sel + 1); save();
        var f = $('#form input,#form textarea'); if (f) f.focus();
      } }, h('strong', { text: T[t].label }), h('span', { text: T[t].desc })));
    });
  })();
  $('#btn-add').addEventListener('click', function () { dlgAdd.showModal(); });

  /* ---------- Construction du HTML de la fiche (aperçu et export) ---------- */
  function displayName() {
    if (state.meta.name) return state.meta.name;
    var c = state.screens.filter(function (s) { return s.type === 'cover' && s.title; })[0];
    return c ? plain(c.title) : 'Fiche métier';
  }
  function iframeTitle() { return state.meta.iframeTitle || ('Fiche métier : ' + displayName()); }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function buildHtml(start) {
    var data = { format: 'fibresociale-fiche', version: 1, meta: { name: displayName() }, screens: state.screens };
    var json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    var map = { TITLE: escHtml('Fiche métier – ' + displayName()), CSS: B.css, DATA: json, JS: (start != null ? 'window.FS_START=' + (start | 0) + ';\n' : '') + B.js };
    return B.tpl.replace(/\{\{(TITLE|CSS|DATA|JS)\}\}/g, function (m, k) { return map[k]; });
  }

  /* ---------- Aperçu ---------- */
  var DESK_W = 1280, MOB_W = 375;
  function fit() {
    var w = mode === 'mobile' ? MOB_W : DESK_W, hh = mode === 'mobile' ? state.meta.heightMobile : state.meta.heightDesktop;
    var avail = Math.max(240, elPane.clientWidth - 24), sc = Math.min(1, avail / w);
    elFrame.style.width = w + 'px'; elFrame.style.height = hh + 'px';
    elFrame.style.transform = 'scale(' + sc + ')';
    elFit.style.width = Math.round(w * sc) + 'px'; elFit.style.height = Math.round(hh * sc) + 'px';
    $('#frame-info').textContent = (mode === 'mobile' ? 'Mobile' : 'Ordinateur') + ' : ' + w + ' × ' + hh + ' px' + (sc < 1 ? ' (réduit à ' + Math.round(sc * 100) + ' % pour tenir dans la fenêtre)' : '');
  }
  function refreshPreview(now) {
    fit();
    elFrame.setAttribute('title', 'Aperçu de la fiche');
    elFrame.srcdoc = buildHtml(sel);
  }
  document.querySelectorAll('[name=mode]').forEach(function (r) {
    r.addEventListener('change', function () { mode = r.value; fit(); });
  });
  if (window.ResizeObserver) new ResizeObserver(function () { if (state) fit(); }).observe(elPane);

  /* ---------- Contrôles avant export ---------- */
  function overs(fields, obj, ctx, out) {
    fields.forEach(function (f) {
      if ((f.type === 'text' || f.type === 'textarea') && f.max && words(obj[f.k]) > f.max) out.push(ctx + ' : « ' + f.label.replace(/ \(.*/, '') + ' » dépasse ' + f.max + ' mots (' + words(obj[f.k]) + ').');
      if (f.type === 'list') (obj[f.k] || []).forEach(function (it, i) { overs(f.fields, it, ctx + ' (' + f.itemName.toLowerCase() + ' ' + (i + 1) + ')', out); });
      if (f.type === 'points') (obj.points || []).forEach(function (it, i) { if (words(it.text) > 30) out.push(ctx + ' (point ' + (i + 1) + ') : dépasse 30 mots (' + words(it.text) + ').'); });
    });
  }
  function screenWords(s) {
    var n = 0;
    (function walk(o) {
      if (typeof o === 'string') { n += words(o); return; }
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (!/^(id|type|image|alt|url|x|y|correct|decorative)$/.test(k)) walk(o[k]); });
    })(s);
    return n;
  }
  function check() {
    var out = [];
    function P(lvl, i, m) { out.push({ lvl: lvl, i: i, m: m }); }
    var scr = state.screens;
    if (!scr.length) { P('error', null, 'La fiche est vide.'); return out; }
    if (scr[0].type !== 'cover') P('warn', 0, 'Le premier écran n’est pas une couverture.');
    if (!scr.some(function (s) { return s.type === 'moins'; })) P('error', null, 'Il manque l’écran « Ce qu’on dit moins » (obligatoire dans chaque fiche).');
    scr.forEach(function (s, i) {
      var n = 'Écran ' + (i + 1) + ' (' + T[s.type].label + ')';
      if (!plain(s.title) && s.type !== 'cover') P('warn', i, n + ' : le titre est vide.');
      if (s.type === 'cover' && !plain(s.title)) P('error', i, n + ' : l’intitulé du métier est vide.');
      if ((s.type === 'cover' || s.type === 'textimage' || s.type === 'points') && s.image && !s.decorative && !String(s.alt || '').trim()) P('error', i, n + ' : il manque le texte alternatif de l’image.');
      if (s.type === 'points' && !s.image) P('error', i, n + ' : il manque l’image sur laquelle placer les points.');
      if (s.type === 'points') (s.points || []).forEach(function (p, k) { if (!String(p.text).trim()) P('error', i, n + ' : le texte du point ' + (k + 1) + ' est vide.'); });
      if (s.type === 'video') {
        if (!String(s.transcript || '').trim()) P('error', i, n + ' : il manque la transcription ou le résumé de la vidéo.');
        if (!String(s.url || '').trim()) P('warn', i, n + ' : aucun lien vidéo, l’emplacement « Vidéo à venir » sera affiché.');
        else if (!RT.embedUrl(s.url)) P('error', i, n + ' : le lien vidéo n’est pas reconnu (YouTube, Vimeo ou PeerTube).');
        else P('info', i, n + ' : vérifie que l’autorisation de droit à l’image et à la voix est signée.');
      }
      if (s.type === 'quiz') {
        if (!String(s.question || '').trim()) P('error', i, n + ' : la question est vide.');
        if ((s.answers || []).some(function (a) { return !String(a).trim(); })) P('error', i, n + ' : une réponse est vide.');
      }
      if (s.type === 'etoi' && !String(s.question || '').trim()) P('error', i, n + ' : la question est vide.');
      var o = []; overs(T[s.type].fields, s, n, o);
      o.forEach(function (m) { P('warn', i, m); });
      var w = screenWords(s);
      if (w > 120) P('warn', i, n + ' : écran très chargé (' + w + ' mots). Pense à le couper en deux écrans.');
    });
    var size = buildHtml().length;
    if (size > 300 * 1024) P('warn', null, 'Le fichier fait ' + kb(size) + ' : la taille maximale acceptée par Wix n’est pas connue. Remplace les images intégrées par des adresses web.');
    return out;
  }

  /* ---------- Fenêtre « Contrôles et export » ---------- */
  var dlgExp = $('#dlg-export');
  function openExport() {
    var issues = check(), html = buildHtml(), name = 'fiche-' + slug(displayName()) + '.html';
    var errs = issues.filter(function (x) { return x.lvl === 'error'; }).length, warns = issues.filter(function (x) { return x.lvl === 'warn'; }).length;
    var box = $('#exp-checks'); box.innerHTML = '';
    $('#exp-summary').textContent = errs ? errs + ' point(s) à corriger avant de publier' + (warns ? ', ' + warns + ' à vérifier.' : '.') : warns ? 'Aucune erreur. ' + warns + ' point(s) à vérifier.' : 'Tous les contrôles sont passés.';
    $('#exp-summary').className = errs ? 'sum err' : warns ? 'sum warn' : 'sum ok';
    var ul = h('ul', { class: 'issues' });
    ['error', 'warn', 'info'].forEach(function (lvl) {
      issues.filter(function (x) { return x.lvl === lvl; }).forEach(function (x) {
        var tag = lvl === 'error' ? 'À corriger' : lvl === 'warn' ? 'À vérifier' : 'Rappel';
        var li = h('li', { class: lvl }, h('span', { class: 'tag', text: tag }), ' ',
          x.i != null ? h('button', { type: 'button', class: 'link', onclick: function () { dlgExp.close(); select(x.i); } }, x.m) : document.createTextNode(x.m));
        ul.append(li);
      });
    });
    if (!ul.children.length) ul.append(h('li', { class: 'ok' }, 'Rien à signaler.'));
    box.append(ul);
    $('#exp-title').value = iframeTitle();
    $('#exp-size').textContent = kb(html.length);
    $('#exp-hd').textContent = state.meta.heightDesktop; $('#exp-hm').textContent = state.meta.heightMobile;
    $('#exp-file').textContent = name;
    dlgExp.dataset.name = name; dlgExp._html = html;
    dlgExp.showModal();
  }
  $('#btn-export').addEventListener('click', openExport);
  $('#exp-download').addEventListener('click', function () { download(dlgExp.dataset.name, dlgExp._html, 'text/html'); });
  $('#exp-copy').addEventListener('click', function () {
    copyText(dlgExp._html, function (ok) { $('#exp-copy-msg').textContent = ok ? 'Code copié : tu peux le coller dans Wix.' : 'Copie impossible : utilise « Télécharger le fichier ».'; });
  });
  $('#exp-copy-title').addEventListener('click', function () {
    copyText($('#exp-title').value, function (ok) { $('#exp-copy-msg').textContent = ok ? 'Titre copié.' : 'Copie impossible : sélectionne le texte à la main.'; });
  });
  document.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });

  function copyText(t, cb) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { cb(true); }, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = h('textarea', { 'aria-hidden': 'true', style: 'position:fixed;left:-9999px' }); ta.value = t; document.body.append(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } ta.remove(); cb(ok);
    }
  }
  function download(name, text, type) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  /* ---------- Réglages ---------- */
  var dlgSet = $('#dlg-settings');
  $('#btn-settings').addEventListener('click', function () {
    $('#set-title').value = state.meta.iframeTitle; $('#set-title').placeholder = iframeTitle();
    $('#set-hd').value = state.meta.heightDesktop; $('#set-hm').value = state.meta.heightMobile;
    dlgSet.showModal();
  });
  $('#set-ok').addEventListener('click', function () {
    state.meta.iframeTitle = $('#set-title').value.trim();
    state.meta.heightDesktop = Math.max(300, Math.min(2000, +$('#set-hd').value || 640));
    state.meta.heightMobile = Math.max(300, Math.min(2000, +$('#set-hm').value || 640));
    dlgSet.close(); fit(); save();
  });

  /* ---------- Fichier projet : nouveau, ouvrir, enregistrer, exemple ---------- */
  function load(s, msg) {
    state = normalize(s); sel = 0; elName.value = state.meta.name;
    renderForm(); refreshList(); refreshPreview(); save();
    if (msg) elStatus.textContent = msg + (state.skipped ? ' (' + state.skipped + ' écran(s) inconnu(s) ignoré(s).)' : '');
  }
  $('#btn-new').addEventListener('click', function () {
    if (confirm('Commencer une nouvelle fiche ? Le brouillon actuel sera effacé de ce navigateur. Pense à l’enregistrer avant si besoin.')) load(newState(), 'Nouvelle fiche créée.');
  });
  $('#btn-example').addEventListener('click', function () {
    if (confirm('Charger la fiche exemple « Éducateur·rice de jeunes enfants » ? Le brouillon actuel sera remplacé.')) load(clone(B.example), 'Fiche exemple chargée.');
  });
  $('#btn-open').addEventListener('click', function () { $('#file-open').click(); });
  $('#file-open').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var d = JSON.parse(rd.result);
        if (!d || !Array.isArray(d.screens)) throw new Error('format');
        load(d, 'Fichier « ' + f.name + ' » ouvert.');
      } catch (x) { alert('Ce fichier n’est pas un projet de fiche valide.'); }
    };
    rd.readAsText(f); e.target.value = '';
  });
  $('#btn-save').addEventListener('click', function () {
    download('fiche-' + slug(displayName()) + '.json', JSON.stringify(state, null, 2), 'application/json');
    elStatus.textContent = 'Projet enregistré dans ton dossier de téléchargements.';
  });
  elName.addEventListener('input', function () { state.meta.name = elName.value; changed(); });

  /* ---------- Démarrage ---------- */
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (saved && Array.isArray(saved.screens) && saved.screens.length) {
    load(saved, 'Ton brouillon a été retrouvé dans ce navigateur.');
  } else {
    load(newState(), 'Nouvelle fiche. Tu peux aussi charger la fiche exemple.');
  }
  window.__fs = { get state() { return state; }, check: check, buildHtml: buildHtml };
})();
