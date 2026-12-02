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
  var curScreen = null;
  function whenProf(i) { return function () { return !curScreen || (curScreen.profiles || []).length > i; }; }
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
      label: 'Vidéo', desc: 'Une vidéo de tout type (témoignage, reportage, animation, explication…), avec obligatoirement une transcription ou un résumé.',
      blank: function () { return { title: '', url: '', transcript: '' }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'url', label: 'Lien de la vidéo', type: 'text', kind: 'video', help: 'Lien YouTube, Vimeo ou PeerTube (https://…). Laisse vide si la vidéo n’est pas encore prête : un emplacement « Vidéo à venir » s’affichera.' },
        { k: 'transcript', label: 'Transcription ou résumé (obligatoire)', type: 'textarea', rows: 6, help: 'Indispensable pour les personnes sourdes ou malentendantes. Rappel : si des personnes apparaissent ou parlent dans la vidéo, il faut leur autorisation signée de droit à l’image et à la voix (elle n’est pas stockée ici).' }]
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
      label: 'Onglets', desc: '2 à 4 onglets : une idée, une modalité ou un point de vue par onglet.',
      blank: function () { return { title: '', items: [{ name: '', text: '' }, { name: '', text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        {
          k: 'items', type: 'list', label: 'Onglets', itemName: 'Onglet', min: 2, max: 4, add: 'Ajouter un onglet', blank: function () { return { name: '', text: '' }; },
          fields: [{ k: 'name', label: 'Nom de l’onglet (court)', type: 'text' }, { k: 'text', label: 'Texte', type: 'textarea', rows: 4, max: 40 }]
        }]
    },
    journee: {
      label: 'Frise chronologique', desc: 'Une suite d’étapes dans l’ordre : une journée, un parcours de formation, l’histoire d’un métier…',
      blank: function () { return { title: '', items: [{ time: '', text: '' }, { time: '', text: '' }, { time: '', text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        {
          k: 'items', type: 'list', label: 'Étapes', itemName: 'Étape', min: 2, max: 8, add: 'Ajouter une étape', blank: function () { return { time: '', text: '' }; },
          fields: [{ k: 'time', label: 'Repère (heure, date, étape…)', type: 'text', help: 'Exemples : 7 h 30 · 1re année · 1990' }, { k: 'text', label: 'Ce qui se passe', type: 'text', max: 15 }]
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
    citation: {
      label: 'Citation', desc: 'Un extrait de témoignage d’un professionnel, avec son nom et sa fonction.', noTitle: true,
      blank: function () { return { title: '', quote: '', author: '', role: '', image: '', alt: '', decorative: false }; },
      fields: [
        { k: 'title', label: 'Titre (facultatif)', type: 'text', help: 'Exemple : Ils en parlent. ' + TITLE_HELP },
        { k: 'quote', label: 'Citation', type: 'textarea', rows: 4, max: 60, help: 'Écris-la telle que la personne l’a dite, sans guillemets : ils sont ajoutés automatiquement.' },
        { k: 'author', label: 'Prénom (ou nom)', type: 'text' },
        { k: 'role', label: 'Fonction', type: 'text', help: 'Exemple : Éducatrice de jeunes enfants en crèche' },
        { type: 'image', label: 'Portrait (facultatif)' }]
    },
    puces: {
      label: 'Liste à puces', desc: 'Une liste d’éléments courts, à puces ou numérotée, avec une image facultative.',
      blank: function () { return { title: '', intro: '', style: 'ul', items: [{ text: '' }, { text: '' }], image: '', alt: '', decorative: false }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'text' },
        { k: 'style', label: 'Présentation', type: 'select', options: [['ul', 'Puces'], ['ol', 'Numérotée (1, 2, 3…)']] },
        {
          k: 'items', type: 'list', label: 'Éléments', itemName: 'Élément', min: 1, max: 10, add: 'Ajouter un élément', blank: function () { return { text: '' }; },
          fields: [{ k: 'text', label: 'Texte', type: 'textarea', rows: 2, max: 25 }]
        },
        { type: 'image', label: 'Image (facultatif)' }]
    },
    carrousel: {
      label: 'Carrousel d’images', desc: 'Une suite d’images à faire défiler, par exemple une courte bande dessinée.',
      blank: function () { return { title: '', intro: '', items: [{ image: '', alt: '', decorative: false, caption: '' }, { image: '', alt: '', decorative: false, caption: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'text' },
        {
          k: 'items', type: 'list', label: 'Images', itemName: 'Image', min: 2, max: 10, add: 'Ajouter une image', blank: function () { return { image: '', alt: '', decorative: false, caption: '' }; },
          fields: [{ type: 'image', label: 'Image' }, { k: 'caption', label: 'Légende ou texte de la case (facultatif)', type: 'textarea', rows: 2, max: 30 }]
        }]
    },
    dialogue: {
      label: 'Dialogue', desc: 'Un échange imaginé entre deux personnes, par exemple un professionnel et une personne accompagnée.',
      blank: function () { return { title: '', intro: '', nameA: 'Professionnel·le', nameB: 'Jeune', items: [{ who: 'A', text: '' }, { who: 'B', text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'text' },
        { k: 'nameA', label: 'Personnage 1 (bulles à gauche)', type: 'text' },
        { k: 'nameB', label: 'Personnage 2 (bulles à droite)', type: 'text' },
        {
          k: 'items', type: 'list', label: 'Répliques', itemName: 'Réplique', min: 2, max: 14, add: 'Ajouter une réplique',
          blank: function (arr) { var l = arr[arr.length - 1]; return { who: l && l.who === 'A' ? 'B' : 'A', text: '' }; },
          fields: [{ k: 'who', label: 'Qui parle ?', type: 'select', options: [['A', 'Personnage 1 (à gauche)'], ['B', 'Personnage 2 (à droite)']] }, { k: 'text', label: 'Réplique', type: 'textarea', rows: 2, max: 30 }]
        }]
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
    qcm: {
      label: 'Questionnaire (profils)', desc: 'Plusieurs questions à la suite, type test de personnalité. Selon la lettre la plus choisie, le jeune obtient le retour du profil correspondant. Ses réponses sont mélangées.',
      blank: function () {
        return {
          title: 'Quel *profil* es-tu ?', intro: '', profiles: [{ name: '', feedback: '' }, { name: '', feedback: '' }],
          questions: [{ question: '', a: '', b: '', c: '', d: '' }, { question: '', a: '', b: '', c: '', d: '' }]
        };
      },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'text' },
        {
          k: 'profiles', type: 'list', letters: true, refresh: true, lastOnly: true, noMove: true, label: 'Profils possibles (résultats)', itemName: 'Profil', min: 2, max: 4, add: 'Ajouter un profil',
          help: 'Il y a 2 profils au départ. Chaque profil ajouté crée automatiquement une réponse de plus dans toutes les questions ; chaque profil retiré en supprime une. Seul le dernier profil peut être supprimé.',
          blank: function () { return { name: '', feedback: '' }; },
          fields: [{ k: 'name', label: 'Nom du profil (court)', type: 'text', help: 'Exemple : Plutôt à l’écoute' }, { k: 'feedback', label: 'Retour affiché si ce profil est majoritaire', type: 'textarea', rows: 3, max: 60 }]
        },
        {
          k: 'questions', type: 'list', label: 'Questions', itemName: 'Question', min: 2, max: 12, add: 'Ajouter une question', blank: function () { return { question: '', a: '', b: '', c: '', d: '' }; },
          fields: [
            { k: 'question', label: 'Question', type: 'text' },
            { k: 'a', label: 'Réponse A (compte pour le profil A)', type: 'text', max: 20, when: whenProf(0) },
            { k: 'b', label: 'Réponse B (compte pour le profil B)', type: 'text', max: 20, when: whenProf(1) },
            { k: 'c', label: 'Réponse C (compte pour le profil C)', type: 'text', max: 20, when: whenProf(2) },
            { k: 'd', label: 'Réponse D (compte pour le profil D)', type: 'text', max: 20, when: whenProf(3) }]
        }]
    },
    coche: {
      label: 'Liste à cocher', desc: 'Le jeune coche ce qui lui correspond (compétences, qualités…). Ses choix sont enregistrés automatiquement dans son navigateur et retrouvés à sa prochaine visite.',
      blank: function () { return { title: '', intro: '', items: [{ text: '' }, { text: '' }, { text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Consigne', type: 'text', help: 'Exemple : Coche les qualités qui te ressemblent.' },
        {
          k: 'items', type: 'list', label: 'Propositions', itemName: 'Proposition', min: 2, max: 12, add: 'Ajouter une proposition', blank: function () { return { text: '' }; },
          fields: [{ k: 'text', label: 'Texte', type: 'text', max: 15 }]
        }]
    },
    swipe: {
      label: 'Cartes à trier (swipe)', desc: 'Le jeune trie des cartes une à une : à gauche « je garde », à droite « je ne garde pas ». À la fin, il voit les cartes gardées et un message : s’il en a gardé au moins une, un message positif ; sinon, un message de réorientation.',
      blank: function () {
        return {
          title: '', intro: '', yes: 'Ça me parle', no: 'Ça ne me parle pas', items: [{ text: '' }, { text: '' }, { text: '' }],
          resultYes: 'Bonne nouvelle : tu te reconnais dans des qualités importantes pour ce métier. Ce n’est qu’une indication, mais cela vaut la peine de continuer la fiche pour voir si le quotidien te plairait aussi.',
          resultNo: 'Aucune de ces qualités ne t’a parlé : ce métier n’est peut-être pas fait pour toi, et c’est utile de le savoir. Tu peux explorer la fiche d’un autre métier du travail social. Et s’il t’attire quand même, tente ta chance : une qualité peut s’acquérir avec la formation et l’expérience.'
        };
      },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Description (consigne)', type: 'text', help: 'Exemple : Ces qualités te ressemblent-elles ?' },
        { k: 'yes', label: 'Bouton de gauche : « je garde »', type: 'text', help: 'Exemple : Ça me parle. Le jeune glisse la carte vers la gauche.' },
        { k: 'no', label: 'Bouton de droite : « je ne garde pas »', type: 'text', help: 'Exemple : Ça ne me parle pas. Le jeune glisse la carte vers la droite.' },
        {
          k: 'items', type: 'list', label: 'Cartes', itemName: 'Carte', min: 3, max: 12, add: 'Ajouter une carte', blank: function () { return { text: '' }; },
          fields: [{ k: 'text', label: 'Texte de la carte (une qualité, une situation de travail…)', type: 'text', max: 20 }]
        },
        { k: 'resultYes', label: 'Message positif (au moins une carte gardée)', type: 'textarea', rows: 4, max: 60 },
        { k: 'resultNo', label: 'Message de réorientation (aucune carte gardée)', type: 'textarea', rows: 4, max: 60 }]
    },
    moins: {
      label: 'Accordéon', desc: 'Des sections qui s’ouvrent au toucher : réalités difficiles du métier, questions fréquentes, détails…',
      blank: function () { return { title: 'Ce qu’on *dit moins*', intro: '', items: [{ title: '', text: '' }, { title: '', text: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'textarea', rows: 2 },
        {
          k: 'items', type: 'list', label: 'Sections', itemName: 'Section', min: 1, max: 8, add: 'Ajouter une section', blank: function () { return { title: '', text: '' }; },
          fields: [{ k: 'title', label: 'Titre de la section (court)', type: 'text' }, { k: 'text', label: 'Texte', type: 'textarea', rows: 3, max: 40 }]
        }]
    },
    etoi: {
      label: 'Pistes de réflexion', desc: 'Une question pour faire réfléchir, sans réponse attendue, et quelques pistes.',
      blank: function () { return { title: 'Pistes de *réflexion*', question: '', pistes: '' }; },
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
  var ORDER = ['cover', 'textimage', 'puces', 'citation', 'video', 'carrousel', 'cartes', 'onglets', 'journee', 'points', 'dialogue', 'moins', 'quiz', 'qcm', 'coche', 'swipe', 'etoi', 'plus'];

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
    var arr = obj[f.k] = obj[f.k] || [], box = h('div', { class: 'list' }), wrap = h('fieldset', { class: 'fld lst' }, h('legend', { text: f.label + ' (' + f.min + ' à ' + f.max + ')' }), f.help ? h('p', { class: 'help', text: f.help }) : '', box);
    function draw(focusIdx) {
      box.innerHTML = '';
      arr.forEach(function (it, i) {
        var card = h('fieldset', { class: 'item' }, h('legend', { text: f.itemName + ' ' + (f.letters ? String.fromCharCode(65 + i) : i + 1) }));
        buildFields(f.fields, it, card);
        card.append(h('div', { class: 'row tools' },
          f.noMove ? '' : h('button', { type: 'button', class: 'btn sec small', disabled: i === 0, 'aria-label': 'Monter : ' + f.itemName + ' ' + (i + 1), onclick: function () { move(i, -1); } }, '↑ Monter'),
          f.noMove ? '' : h('button', { type: 'button', class: 'btn sec small', disabled: i === arr.length - 1, 'aria-label': 'Descendre : ' + f.itemName + ' ' + (i + 1), onclick: function () { move(i, 1); } }, '↓ Descendre'),
          h('button', { type: 'button', class: 'btn sec small danger', disabled: arr.length <= f.min || (f.lastOnly && i !== arr.length - 1), onclick: function () { arr.splice(i, 1); if (f.refresh) { changed(); redrawFormKeepFocus(); } else { draw(); changed(); } } }, 'Supprimer')));
        box.append(card);
      });
      box.append(h('button', { type: 'button', class: 'btn sec', disabled: arr.length >= f.max, onclick: function () { arr.push(f.blank(arr)); changed(); if (f.refresh) redrawFormKeepFocus(); else draw(arr.length - 1); } }, '+ ' + f.add));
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

  function fSelect(f, obj) {
    var id = 'f' + (++fid), sel = h('select', { id: id });
    f.options.forEach(function (o) { sel.append(h('option', { value: o[0], text: o[1] })); });
    if (obj[f.k] == null) obj[f.k] = f.options[0][0];
    sel.value = obj[f.k];
    sel.addEventListener('change', function () { obj[f.k] = sel.value; changed(); });
    return h('div', { class: 'fld' }, h('label', { for: id, text: f.label }), sel);
  }

  function buildFields(fields, obj, parent) {
    fields.forEach(function (f) {
      var el;
      if (f.when && !f.when()) return;
      if (f.type === 'text' || f.type === 'textarea') el = fText(f, obj);
      else if (f.type === 'image') el = fImage(f, obj);
      else if (f.type === 'select') el = fSelect(f, obj);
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
    curScreen = s;
    elForm.append(h('h2', { id: 'form-h', tabindex: -1, text: 'Écran ' + (sel + 1) + ' · ' + d.label }), h('p', { class: 'help', text: d.desc }));
    buildFields(d.fields, s, elForm);
  }
  function redrawFormKeepFocus() {
    var y = window.scrollY, id = document.activeElement && document.activeElement.id;
    renderForm(); window.scrollTo(0, y);
    if (id) { var e = document.getElementById(id); if (e) e.focus(); }
  }

  /* ---------- Liste des écrans ---------- */
  var dragFrom = -1;
  function screenLabel(s) { return plain(s.title) || (s.type === 'citation' && s.author) || T[s.type].label; }
  // Message sans le préfixe « Écran 3 (Vidéo) : » pour les infobulles
  function shortMsg(m) {
    var t = String(m).replace(/^Écran \d+ \([^)]*\) : /, '');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function refreshList() {
    var issues = check(), bad = {}, by = {};
    issues.forEach(function (x) {
      if (x.i == null || x.lvl === 'info') return;
      bad[x.i] = Math.max(bad[x.i] || 0, x.lvl === 'error' ? 2 : 1);
      (by[x.i] = by[x.i] || []).push(x);
    });
    elList.innerHTML = '';
    state.screens.forEach(function (s, i) {
      var li = h('li', { class: i === sel ? 'cur' : '', draggable: 'true' });
      var main = h('button', { type: 'button', class: 'pick', 'aria-current': i === sel ? 'true' : null, onclick: function () { select(i); } },
        h('span', { class: 'num', text: String(i + 1) }),
        h('span', { class: 'lbl' }, h('strong', { text: screenLabel(s) }), h('small', { text: T[s.type].label })),
        bad[i] ? h('span', { class: 'flag ' + (bad[i] === 2 ? 'err' : 'warn'), 'aria-hidden': 'true' }, '!',
          h('span', { class: 'tip' }, by[i].map(function (x) { return h('span', { class: 'tl ' + x.lvl, text: shortMsg(x.m) }); }))) : '',
        bad[i] ? h('span', { class: 'sr-only', text: ' – ' + by[i].length + ' alerte' + (by[i].length > 1 ? 's' : '') + ' : ' + by[i].map(function (x) { return shortMsg(x.m); }).join(' ; ') }) : '');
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
      if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (!/^(id|type|image|alt|url|x|y|correct|decorative|who|style)$/.test(k)) walk(o[k]); });
    })(s);
    return n;
  }
  function check() {
    var out = [];
    function P(lvl, i, m) { out.push({ lvl: lvl, i: i, m: m }); }
    var scr = state.screens;
    if (!scr.length) { P('error', null, 'La fiche est vide.'); return out; }
    if (scr[0].type !== 'cover') P('warn', 0, 'Le premier écran n’est pas une couverture.');
    scr.forEach(function (s, i) {
      var n = 'Écran ' + (i + 1) + ' (' + T[s.type].label + ')';
      if (!plain(s.title) && s.type !== 'cover' && !T[s.type].noTitle) P('warn', i, n + ' : le titre est vide.');
      if (s.type === 'cover' && !plain(s.title)) P('error', i, n + ' : l’intitulé du métier est vide.');
      if ((s.type === 'cover' || s.type === 'textimage' || s.type === 'points' || s.type === 'citation' || s.type === 'puces') && s.image && !s.decorative && !String(s.alt || '').trim()) P('error', i, n + ' : il manque le texte alternatif de l’image.');
      if (s.type === 'points' && !s.image) P('error', i, n + ' : il manque l’image sur laquelle placer les points.');
      if (s.type === 'points') (s.points || []).forEach(function (p, k) { if (!String(p.text).trim()) P('error', i, n + ' : le texte du point ' + (k + 1) + ' est vide.'); });
      if (s.type === 'video') {
        if (!String(s.transcript || '').trim()) P('error', i, n + ' : il manque la transcription ou le résumé de la vidéo.');
        if (!String(s.url || '').trim()) P('warn', i, n + ' : aucun lien vidéo, l’emplacement « Vidéo à venir » sera affiché.');
        else if (!RT.embedUrl(s.url)) P('error', i, n + ' : le lien vidéo n’est pas reconnu (YouTube, Vimeo ou PeerTube).');
        else P('info', i, n + ' : si des personnes apparaissent dans la vidéo, vérifie que leur autorisation de droit à l’image et à la voix est signée.');
      }
      if (s.type === 'quiz') {
        if (!String(s.question || '').trim()) P('error', i, n + ' : la question est vide.');
        if ((s.answers || []).some(function (a) { return !String(a).trim(); })) P('error', i, n + ' : une réponse est vide.');
      }
      if (s.type === 'etoi' && !String(s.question || '').trim()) P('error', i, n + ' : la question est vide.');
      var empty = function (v) { return !String(v == null ? '' : v).trim(); };
      if (s.type === 'citation' && empty(s.quote)) P('error', i, n + ' : la citation est vide.');
      if (s.type === 'citation' && empty(s.author)) P('warn', i, n + ' : le nom de la personne citée est vide.');
      if (s.type === 'puces' && (s.items || []).some(function (x) { return empty(x.text); })) P('error', i, n + ' : un élément de la liste est vide.');
      if (s.type === 'carrousel') (s.items || []).forEach(function (x, k) {
        if (empty(x.image)) P('error', i, n + ' : l’image ' + (k + 1) + ' est manquante.');
        else if (!x.decorative && empty(x.alt)) P('error', i, n + ' : il manque le texte alternatif de l’image ' + (k + 1) + '.');
      });
      if (s.type === 'dialogue') {
        if ((s.items || []).some(function (x) { return empty(x.text); })) P('error', i, n + ' : une réplique est vide.');
        if (empty(s.nameA) || empty(s.nameB)) P('warn', i, n + ' : le nom d’un des personnages est vide.');
      }
      if (s.type === 'coche' && (s.items || []).some(function (x) { return empty(x.text); })) P('error', i, n + ' : une proposition est vide.');
      if (s.type === 'swipe') {
        if ((s.items || []).some(function (x) { return empty(x.text); })) P('error', i, n + ' : une carte est vide.');
        if (empty(s.resultYes) || empty(s.resultNo)) P('warn', i, n + ' : un des deux messages de fin (positif ou réorientation) est vide.');
      }
      if (s.type === 'qcm') {
        var np = (s.profiles || []).length, LT = ['a', 'b', 'c', 'd'];
        (s.profiles || []).forEach(function (p, k) {
          if (empty(p.feedback)) P('error', i, n + ' : le retour du profil ' + String.fromCharCode(65 + k) + ' est vide.');
          if (empty(p.name)) P('warn', i, n + ' : le nom du profil ' + String.fromCharCode(65 + k) + ' est vide.');
        });
        (s.questions || []).forEach(function (q, k) {
          if (empty(q.question)) P('error', i, n + ' : le texte de la question ' + (k + 1) + ' est vide.');
          for (var j = 0; j < np; j++) if (empty(q[LT[j]])) P('error', i, n + ' : la réponse ' + String.fromCharCode(65 + j) + ' de la question ' + (k + 1) + ' est vide.');
        });
      }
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
