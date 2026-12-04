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
  // Texte brut d'un champ (les champs enrichis contiennent de petites balises)
  function plain(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
  function words(s) { return plain(s).trim().split(/\s+/).filter(Boolean).length; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function slug(s) {
    return String(s || 'fiche').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'fiche';
  }
  function kb(n) { return Math.round(n / 1024) + ' Ko'; }
  function round1(n) { return Math.max(0, Math.min(100, Math.round(n * 10) / 10)); }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

  /* ---------- Description des écrans (schéma des formulaires) ---------- */
  var TITLE_HELP = '';
  var curScreen = null;
  function whenProf(i) { return function () { return !curScreen || (curScreen.profiles || []).length > i; }; }
  var imageField = { type: 'image', label: 'Image' };
  var T = {
    cover: {
      label: 'Couverture', desc: 'Le premier écran, obligatoire dans chaque fiche : le nom du métier, une accroche et trois étiquettes. C’est le seul écran sans bandeau de titre.',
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
        { k: 'text', label: 'Texte', type: 'textarea', rows: 6, max: 60, help: 'Phrases courtes, mots simples. Une ligne qui commence par « - » devient une puce.' },
        { k: 'retenir', label: 'Encadré « À retenir » (facultatif)', type: 'textarea', rows: 3 },
        imageField]
    },
    video: {
      label: 'Vidéo', desc: 'Une vidéo de tout type (témoignage, reportage, animation, explication…), avec obligatoirement une transcription ou un résumé.',
      blank: function () { return { title: '', url: '', transcript: '' }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        { k: 'url', label: 'Code d’intégration de la vidéo', type: 'textarea', rows: 4, kind: 'video', placeholder: '<iframe src="https://…" …></iframe>', help: 'Colle le code d’intégration fourni par la plateforme où se trouve la vidéo (YouTube : Partager › Intégrer ; Vimeo, PeerTube, Dailymotion, etc. : bouton « Intégrer »). Tout hébergeur est accepté. Laisse vide si la vidéo n’est pas encore prête : un emplacement « Vidéo à venir » s’affichera.' },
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
      label: 'Vrai ou faux / quiz', desc: 'Une ou plusieurs questions à la suite (série), chacune avec 2 à 4 réponses, la bonne réponse et une explication.',
      blank: function () { return { title: 'Vrai ou *faux* ?', questions: [{ question: '', answers: ['Vrai', 'Faux'], correct: 1, explanation: '' }] }; },
      fields: [
        { k: 'title', label: 'Titre', type: 'text', help: TITLE_HELP },
        {
          k: 'questions', type: 'list', label: 'Questions de la série', itemName: 'Question', min: 1, max: 10, add: 'Ajouter une question',
          help: 'Une seule question : elle s’affiche seule. Plusieurs : le jeune les enchaîne dans cet écran et voit son score à la fin (inutile de créer plusieurs écrans quiz).',
          blank: function () { return { question: '', answers: ['Vrai', 'Faux'], correct: 1, explanation: '' }; },
          fields: [
            { k: 'question', label: 'Affirmation ou question', type: 'text' },
            { k: 'answers', type: 'answers', label: 'Réponses possibles', min: 2, max: 4 },
            { k: 'explanation', label: 'Explication affichée après la réponse', type: 'textarea', rows: 3, max: 40 }]
        }]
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
  T.intro = {
    label: 'Chapitres de la fiche', desc: 'Écran obligatoire, placé juste après la couverture : il présente les chapitres sous forme de cartes. Les personnes les lisent dans l’ordre de leur choix.',
    blank: function () { return { title: 'Chapitres de la *fiche métier*', intro: '' }; },
    fields: [
      { k: 'title', label: 'Titre de l’écran', type: 'text', help: TITLE_HELP },
      { k: 'intro', label: 'Phrase d’introduction (facultatif)', type: 'text', help: 'Exemple : Choisis le chapitre qui t’intéresse, dans l’ordre que tu veux.' }]
  };
  T.chapter = {
    label: 'Chapitre', desc: 'Un chapitre regroupe plusieurs écrans. Pour le déplacer avec tout son contenu, glisse son bandeau bleu ou utilise ses flèches.',
    blank: function () { return { title: '', subtitle: '', image: '', alt: '', decorative: true, readingTime: '' }; },
    fields: [
      { k: 'title', label: 'Titre du chapitre', type: 'text', help: TITLE_HELP },
      { k: 'subtitle', label: 'Sous-titre (facultatif)', type: 'text' },
      { type: 'image', label: 'Illustration (facultatif)', deco: true },
      { k: 'readingTime', type: 'reading', label: 'Temps de lecture estimé (en minutes)' }]
  };
  // Champs qui restent en texte brut (libellés courts, adresses, noms) : pas de mise en forme
  (function () {
    function lst(t, k) { return T[t].fields.filter(function (f) { return f.k === k; })[0].fields; }
    function plainKeys(fields, keys) { fields.forEach(function (f) { if (keys.indexOf(f.k) > -1) f.plain = true; }); }
    plainKeys(T.cover.fields, ['kicker', 'tag1', 'tag2', 'tag3']);
    plainKeys(T.video.fields, ['url']);
    plainKeys(lst('cartes', 'items'), ['front']);
    plainKeys(lst('onglets', 'items'), ['name']);
    plainKeys(lst('journee', 'items'), ['time']);
    plainKeys(T.citation.fields, ['author', 'role']);
    plainKeys(T.dialogue.fields, ['nameA', 'nameB']);
    plainKeys(lst('qcm', 'profiles'), ['name']);
    plainKeys(lst('qcm', 'questions'), ['a', 'b', 'c', 'd']);
    plainKeys(lst('coche', 'items'), ['text']);
    plainKeys(T.swipe.fields, ['yes', 'no']);
    plainKeys(lst('swipe', 'items'), ['text']);
    plainKeys(lst('moins', 'items'), ['title']);
    plainKeys(lst('plus', 'items'), ['title', 'label', 'url']);
    plainKeys(T.chapter.fields, ['subtitle']);
  })();
  var ORDER = ['textimage', 'puces', 'citation', 'video', 'carrousel', 'cartes', 'onglets', 'journee', 'points', 'dialogue', 'moins', 'quiz', 'qcm', 'coche', 'swipe', 'etoi', 'plus'];

  /* ---------- État ---------- */
  // Fiche = couverture (obligatoire) + écran des chapitres (obligatoire) + chapitres contenant des écrans
  var state, sel = { k: 'cover' }, mode = 'mobile';
  function mk(type) { return Object.assign({ id: uid(), type: type }, T[type].blank()); }
  function newChapter(title, screens) { return Object.assign({ id: uid() }, T.chapter.blank(), { title: title || '', screens: screens || [] }); }
  function newState() {
    return {
      format: 'fibresociale-fiche', version: 3,
      meta: { name: '', iframeTitle: '', heightDesktop: 640, heightMobile: 640, rich: true },
      cover: mk('cover'), intro: mk('intro'),
      chapters: [newChapter('Chapitre 1', [mk('textimage')])]
    };
  }
  var NOT_SCREEN = { cover: 1, intro: 1, chapter: 1 };
  function eachRich(fields, obj, fn) {
    fields.forEach(function (f) {
      if ((f.type === 'text' || f.type === 'textarea') && !f.plain) { if (typeof obj[f.k] === 'string') obj[f.k] = fn(obj[f.k]); }
      else if (f.type === 'list') (obj[f.k] || []).forEach(function (it) { eachRich(f.fields, it, fn); });
      else if (f.type === 'points') (obj.points || []).forEach(function (p) { if (typeof p.text === 'string') p.text = fn(p.text); });
    });
  }
  function normScreen(x) {
    if (!x || !T[x.type] || NOT_SCREEN[x.type]) return null;
    var o = Object.assign({ id: uid() }, T[x.type].blank(), x);
    if (o.type === 'quiz') {
      // Ancien quiz (une seule question dans l'écran) : devient une série d'une question
      if (!Array.isArray(x.questions)) o.questions = [{ question: x.question || '', answers: Array.isArray(x.answers) ? x.answers : ['Vrai', 'Faux'], correct: +x.correct || 0, explanation: x.explanation || '' }];
      delete o.question; delete o.answers; delete o.correct; delete o.explanation;
    }
    return o;
  }
  function normalize(src) {
    var n = newState(), skipped = 0;
    src = src || {};
    n.meta = Object.assign(n.meta, src.meta || {});
    n.meta.heightDesktop = +n.meta.heightDesktop || 640;
    n.meta.heightMobile = +n.meta.heightMobile || 640;
    if (!Array.isArray(src.chapters) && Array.isArray(src.screens)) {
      // Ancien format (liste plate d'écrans) : la couverture est extraite, le reste va dans un chapitre
      var cover = null, ch = newChapter('Chapitre 1', []);
      src.screens.forEach(function (x) {
        if (x && x.type === 'cover' && !cover) { cover = x; return; }
        var o = normScreen(x); if (o) ch.screens.push(o); else skipped++;
      });
      n.cover = Object.assign(n.cover, cover || {}, { type: 'cover' });
      n.chapters = ch.screens.length ? [ch] : [];
    } else {
      n.cover = Object.assign(n.cover, src.cover || {}, { type: 'cover' });
      n.intro = Object.assign(n.intro, src.intro || {}, { type: 'intro' });
      n.chapters = (src.chapters || []).map(function (c) {
        var o = Object.assign(newChapter(), c);
        o.screens = (c.screens || []).map(function (x) { var y = normScreen(x); if (!y) skipped++; return y; }).filter(Boolean);
        return o;
      });
    }
    // Fichiers créés avant le texte mis en forme : les anciens symboles deviennent de vraies mises en forme
    if (!(src.meta && src.meta.rich)) {
      eachRich(T.cover.fields, n.cover, legacyToRich); eachRich(T.intro.fields, n.intro, legacyToRich);
      n.chapters.forEach(function (c) {
        eachRich(T.chapter.fields, c, legacyToRich);
        c.screens.forEach(function (x) { eachRich(T[x.type].fields, x, legacyToRich); });
      });
    }
    n.meta.rich = true;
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
    var inp = h(f.type === 'textarea' ? 'textarea' : 'input', { id: id, rows: f.type === 'textarea' ? (f.rows || 3) : null, type: f.type === 'textarea' ? null : 'text', placeholder: f.placeholder || null, spellcheck: f.kind === 'video' ? 'false' : null });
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
        var v = inp.value.trim(), e = v && RT.parseEmbed(v);
        vmsg.textContent = !v ? '' : e ? 'Code reconnu : vidéo ' + e.kind + (e.ar < 1 ? ' (format vertical)' : '') + '.' : 'Code non reconnu. Colle le code d’intégration complet (il commence par <iframe…>) ; l’adresse du lecteur doit commencer par https://.';
        vmsg.classList.toggle('over', !!v && !e);
      }
    }
    inp.addEventListener('input', function () { obj[f.k] = inp.value; upd(); changed(); });
    upd();
    return wrap;
  }

  /* ---------- Texte mis en forme (zones de texte « riches ») ----------
     Le texte est saisi directement mis en forme (aucun symbole à taper). Il est enregistré comme du HTML limité :
     <b> <i> <s> <mark> (surlignage) <span style="color:#hex"> <a href>, un paragraphe par ligne (\n). */
  var DEF_C = '#000001';                                   // « couleur par défaut » : ne s'enregistre pas
  var COLORS = [['Par défaut', DEF_C], ['Bleu', '#4e41ff'], ['Encre', '#262535'], ['Rouge', '#a1261c'], ['Vert', '#1b6b3a'], ['Brun', '#814316'], ['Gris', '#69647d']];
  var HL = '#ffb52d';
  function escT(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function escA(s) { return escT(s).replace(/"/g, '&quot;'); }
  function safeHref(u) { u = String(u || '').trim(); return /^(https:\/\/|mailto:|tel:)/i.test(u) ? u : ''; }
  function normHref(u) {
    u = String(u || '').trim(); if (!u) return '';
    if (/^(https:\/\/|mailto:|tel:)/i.test(u)) return u;
    if (/^http:\/\//i.test(u)) return 'https://' + u.slice(7);
    if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(u)) return 'mailto:' + u;
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(u)) return 'https://' + u;
    return '';
  }
  function hexOf(c) {
    c = String(c || '').trim().toLowerCase();
    var m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
    if (m) { var x = m[1]; if (x.length === 3) x = x.replace(/./g, '$&$&'); return '#' + x; }
    m = c.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/);
    if (m) return '#' + [1, 2, 3].map(function (i) { return ('0' + (+m[i]).toString(16)).slice(-2); }).join('');
    return null;
  }
  // Texte enregistré -> contenu de la zone d'édition (liste blanche, un <div> par paragraphe)
  function toEditor(str, multi) {
    var t = document.createElement('template'); t.innerHTML = String(str == null ? '' : str);
    function walk(n) {
      var out = '';
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { out += escT(c.nodeValue); continue; }
        if (c.nodeType !== 1) continue;
        var tag = c.tagName; if (tag === 'SCRIPT' || tag === 'STYLE') continue;
        var inner = walk(c), m;
        if (tag === 'B' || tag === 'STRONG') out += '<b>' + inner + '</b>';
        else if (tag === 'I' || tag === 'EM') out += '<i>' + inner + '</i>';
        else if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') out += '<s>' + inner + '</s>';
        else if (tag === 'MARK') out += '<span style="background-color: rgb(255, 181, 45)">' + inner + '</span>';
        else if (tag === 'A') { var hr = safeHref(c.getAttribute('href')); out += hr ? '<a href="' + escA(hr) + '">' + inner + '</a>' : inner; }
        else if (tag === 'SPAN' && (m = (c.getAttribute('style') || '').match(/(?:^|;)\s*color:\s*(#[0-9a-f]{6})/i))) out += '<span style="color:' + m[1] + '">' + inner + '</span>';
        else out += inner;
      }
      return out;
    }
    var lines = walk(t.content).split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (!multi) return lines.join(' ');
    return lines.map(function (l) { return '<div>' + l + '</div>'; }).join('');
  }
  // Zone d'édition -> texte enregistré (balises toujours dans le même ordre, jamais à cheval sur deux paragraphes)
  function fromEditor(root, multi) {
    var runs = [];
    function fmtOf(el, f) {
      f = Object.assign({}, f);
      var t = el.tagName, st = el.style;
      if (t === 'B' || t === 'STRONG') f.b = 1;
      if (t === 'I' || t === 'EM') f.i = 1;
      if (t === 'S' || t === 'STRIKE' || t === 'DEL') f.s = 1;
      if (t === 'MARK') f.m = 1;
      if (t === 'A') { var hr = safeHref(el.getAttribute('href')); if (hr) f.a = hr; }
      if (t === 'FONT' && el.getAttribute('color')) f.c = hexOf(el.getAttribute('color'));
      if (st) {
        if (st.color) f.c = hexOf(st.color);
        var bg = st.backgroundColor; if (bg && !/transparent|rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(bg)) f.m = 1;
        if (st.fontWeight === 'bold' || +st.fontWeight >= 600) f.b = 1;
        if (st.fontStyle === 'italic') f.i = 1;
        if (/line-through/.test(st.textDecorationLine || st.textDecoration || '')) f.s = 1;
      }
      if (f.c === DEF_C || !f.c) delete f.c;
      return f;
    }
    function walk(n, f) {
      if (n.nodeType === 3) { var tx = n.nodeValue.replace(/ /g, ' '); if (tx) runs.push({ t: tx, f: f }); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName;
      if (tag === 'BR') { runs.push({ nl: 1 }); return; }
      var f2 = n === root ? f : fmtOf(n, f), block = n !== root && /^(DIV|P|LI)$/.test(tag);
      if (block && runs.length && !runs[runs.length - 1].nl) runs.push({ nl: 1 });
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c, f2);
      if (block) runs.push({ nl: 1 });
    }
    walk(root, {});
    var lines = [], cur = [];
    runs.forEach(function (r) {
      if (r.nl) { lines.push(cur); cur = []; return; }
      var last = cur[cur.length - 1];
      if (last && JSON.stringify(last.f) === JSON.stringify(r.f)) last.t += r.t; else cur.push({ t: r.t, f: r.f });
    });
    lines.push(cur);
    var out = lines.map(function (parts) {
      return parts.map(function (p) {
        var s = escT(p.t), f = p.f;
        if (f.s) s = '<s>' + s + '</s>';
        if (f.i) s = '<i>' + s + '</i>';
        if (f.b) s = '<b>' + s + '</b>';
        if (f.m) s = '<mark>' + s + '</mark>';
        if (f.c) s = '<span style="color:' + f.c + '">' + s + '</span>';
        if (f.a) s = '<a href="' + escA(f.a) + '">' + s + '</a>';
        return s;
      }).join('').trim();
    }).filter(Boolean);
    return multi ? out.join('\n') : out.join(' ');
  }
  // Anciens fichiers : **gras** et *mot* (surlignage des titres) deviennent de vraies mises en forme
  function legacyToRich(s) {
    return escT(s == null ? '' : s).replace(/\*\*([^*\n]+?)\*\*/g, '<b>$1</b>').replace(/\*([^*\n]+?)\*/g, '<mark>$1</mark>');
  }

  /* Barre d'outils flottante : apparaît à la sélection d'une partie du texte */
  var rtBar = null, rtPop = null, rtLink = null, rtActive = null, rtSaved = null, rtBtns = {};
  function rtOf(n) { var el = n && (n.nodeType === 1 ? n : n.parentElement); return el && el.closest ? el.closest('.rt') : null; }
  function rtRestore() {
    if (!rtActive) return;
    rtActive.focus();
    if (rtSaved) { var s = getSelection(); s.removeAllRanges(); s.addRange(rtSaved); }
  }
  function rtSync() {
    rtActive.dispatchEvent(new Event('input', { bubbles: true }));
    var s = getSelection(); if (s.rangeCount) rtSaved = s.getRangeAt(0).cloneRange();
    rtUpdate();
  }
  function rtExec(cmd, val, css) {
    if (!rtActive) return;
    rtRestore();
    document.execCommand('styleWithCSS', false, !!css);
    document.execCommand(cmd, false, val == null ? null : val);
    document.execCommand('styleWithCSS', false, false);
    rtSync();
  }
  function rtMarked() {
    var s = getSelection(); if (!s.rangeCount || !rtActive) return false;
    function on(n) {
      var el = n && (n.nodeType === 1 ? n : n.parentElement);
      while (el && el !== rtActive) {
        var bg = el.style && el.style.backgroundColor;
        if (bg && !/transparent|rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(bg)) return true;
        el = el.parentElement;
      }
      return false;
    }
    return on(s.anchorNode) && on(s.focusNode);
  }
  function rtLinkOf() {
    var s = getSelection(), el = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
    return el && el.closest ? el.closest('a') : null;
  }
  function rtUpdate() {
    if (!rtBar || !rtActive) return;
    function set(id, on) { rtBtns[id].setAttribute('aria-pressed', on ? 'true' : 'false'); }
    try { set('bold', document.queryCommandState('bold')); set('italic', document.queryCommandState('italic')); set('strike', document.queryCommandState('strikeThrough')); } catch (e) { }
    set('mark', rtMarked()); set('link', !!rtLinkOf());
  }
  function rtPlace() {
    if (!rtBar || rtBar.hidden || !rtSaved) return;
    var r = rtSaved.getBoundingClientRect(), bw = rtBar.offsetWidth, bh = rtBar.offsetHeight;
    var top = r.top - bh - 10; if (top < 8) top = r.bottom + 10;
    rtBar.style.top = Math.max(8, top) + 'px';
    rtBar.style.left = Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), window.innerWidth - bw - 8) + 'px';
  }
  function rtHide() { if (rtBar) { rtBar.hidden = true; rtClosePop(); } }
  function rtClosePop() { if (rtPop) rtPop.hidden = true; ['color', 'link'].forEach(function (k) { if (rtBtns[k]) rtBtns[k].setAttribute('aria-expanded', 'false'); }); }
  function rtTogglePop(kind) {
    var open = !rtPop.hidden && rtPop.dataset.kind === kind;
    rtClosePop(); if (open) return;
    rtPop.dataset.kind = kind; rtPop.hidden = false;
    rtPop.querySelector('.pc').hidden = kind !== 'color'; rtPop.querySelector('.pl').hidden = kind !== 'link';
    rtBtns[kind].setAttribute('aria-expanded', 'true');
    if (kind === 'link') { var a = rtLinkOf(); rtLink.value = a ? a.getAttribute('href') : ''; rtLink.focus(); rtLink.select(); }
    rtPlace();
  }
  function rtApplyLink() {
    var u = normHref(rtLink.value);
    if (!u) { rtPop.querySelector('.err').textContent = 'Adresse non valide (https://…, mailto: ou tel:).'; return; }
    rtPop.querySelector('.err').textContent = '';
    rtExec('createLink', u); rtClosePop();
  }
  function rtEnsure() {
    if (rtBar) return;
    function btn(id, label, content, fn) {
      var b = h('button', { type: 'button', class: 'rtb', 'aria-label': label, title: label, 'aria-pressed': 'false', onclick: fn }, content);
      rtBtns[id] = b; return b;
    }
    rtLink = h('input', { type: 'text', 'aria-label': 'Adresse du lien', placeholder: 'https://…', onkeydown: function (e) { if (e.key === 'Enter') { e.preventDefault(); rtApplyLink(); } } });
    rtPop = h('div', { class: 'rt-pop', hidden: true },
      h('div', { class: 'pc' }, COLORS.map(function (c) {
        return h('button', { type: 'button', class: 'sw', 'aria-label': c[0], title: c[0], style: c[1] === DEF_C ? '' : 'background:' + c[1], onclick: function () { rtExec('foreColor', c[1]); rtClosePop(); } }, c[1] === DEF_C ? 'A' : '');
      })),
      h('div', { class: 'pl' }, rtLink, h('button', { type: 'button', class: 'rtb', onclick: rtApplyLink }, 'Appliquer'),
        h('button', { type: 'button', class: 'rtb', onclick: function () { rtExec('unlink'); rtClosePop(); } }, 'Retirer'), h('span', { class: 'err', role: 'alert' })));
    rtBar = h('div', { class: 'rt-bar', role: 'toolbar', 'aria-label': 'Mise en forme du texte', hidden: true },
      h('div', { class: 'row1' },
        btn('bold', 'Gras (Ctrl+B)', h('b', { text: 'G' }), function () { rtExec('bold'); }),
        btn('italic', 'Italique (Ctrl+I)', h('i', { text: 'I' }), function () { rtExec('italic'); }),
        btn('strike', 'Barré', h('s', { text: 'S' }), function () { rtExec('strikeThrough'); }),
        btn('mark', 'Surligner (trait de crayon)', h('span', { class: 'ico-mark', text: 'Surligner' }), function () { rtExec('hiliteColor', rtMarked() ? 'transparent' : HL, true); }),
        btn('color', 'Couleur du texte', h('span', { class: 'ico-col', text: 'Couleur' }), function () { rtTogglePop('color'); }),
        btn('link', 'Lien (Ctrl+K)', h('span', { text: 'Lien' }), function () { rtTogglePop('link'); }),
        btn('clear', 'Effacer la mise en forme', h('span', { text: '✕' }), function () { rtExec('removeFormat'); rtExec('unlink'); })),
      rtPop);
    rtBtns.color.setAttribute('aria-expanded', 'false'); rtBtns.link.setAttribute('aria-expanded', 'false');
    // les boutons ne doivent pas faire perdre la sélection du texte
    rtBar.addEventListener('mousedown', function (e) { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    rtBar.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); if (!rtPop.hidden) { rtClosePop(); } else { rtRestore(); } }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var bs = [].slice.call(rtBar.querySelectorAll('.row1 .rtb')), i = bs.indexOf(document.activeElement);
        if (i > -1) { e.preventDefault(); bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length].focus(); }
      }
    });
    document.body.append(rtBar);
    document.addEventListener('selectionchange', function () {
      if (rtBar.contains(document.activeElement)) return;
      var s = getSelection();
      if (!s || !s.rangeCount || s.isCollapsed) { rtHide(); return; }
      var a = rtOf(s.anchorNode);
      if (!a || a !== rtOf(s.focusNode)) { rtHide(); return; }
      rtActive = a; rtSaved = s.getRangeAt(0).cloneRange();
      rtBar.hidden = false; rtUpdate(); rtPlace();
    });
    window.addEventListener('scroll', rtPlace, true);
    window.addEventListener('resize', rtPlace);
  }
  function fRich(f, obj) {
    rtEnsure();
    var id = 'f' + (++fid), multi = f.type === 'textarea', wrap = h('div', { class: 'fld' });
    var help = f.help ? h('p', { class: 'help', id: id + 'h', text: f.help }) : null, cnt = f.max ? h('p', { class: 'cnt', id: id + 'c' }) : null, desc = [];
    if (help) desc.push(id + 'h'); if (cnt) desc.push(id + 'c');
    var ed = h('div', { id: id, class: 'rt' + (multi ? ' multi' : ''), contenteditable: 'true', role: 'textbox', 'aria-multiline': String(multi), 'aria-labelledby': id + 'l', spellcheck: 'true', lang: 'fr', style: '--rows:' + (f.rows || 3) });
    if (desc.length) ed.setAttribute('aria-describedby', desc.join(' '));
    ed.innerHTML = toEditor(obj[f.k], multi);
    wrap.append(h('label', { id: id + 'l', text: f.label, onclick: function () { ed.focus(); } }), help || '', ed, cnt || '');
    function upd() {
      if (!cnt) return;
      var n = words(obj[f.k]), over = n > f.max;
      cnt.textContent = n + ' / ' + f.max + ' mots' + (over ? ' – un peu long, pense à raccourcir' : '');
      cnt.classList.toggle('over', over);
    }
    ed.addEventListener('input', function () {
      if (!ed.textContent.trim() && !ed.querySelector('a')) ed.innerHTML = '';
      obj[f.k] = fromEditor(ed, multi); upd(); changed();
    });
    ed.addEventListener('keydown', function (e) {
      if (!multi && e.key === 'Enter') { e.preventDefault(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        var s = getSelection(); if (!s.rangeCount || s.isCollapsed) return;
        rtActive = ed; rtSaved = s.getRangeAt(0).cloneRange(); rtBar.hidden = false; rtUpdate(); rtPlace(); rtTogglePop('link');
      } else if (e.altKey && e.key === 'F10' && !rtBar.hidden) { e.preventDefault(); rtBar.querySelector('.rtb').focus(); }
    });
    ed.addEventListener('paste', function (e) {
      e.preventDefault();
      var tx = (e.clipboardData || window.clipboardData).getData('text/plain');
      if (!multi) tx = tx.replace(/\s*\n\s*/g, ' ');
      document.execCommand('insertText', false, tx);
    });
    ed.addEventListener('drop', function (e) { e.preventDefault(); });
    upd();
    return wrap;
  }
  function fField(f, obj) { return f.plain ? fText(f, obj) : fRich(f, obj); }

  function fImage(f, obj) {
    if (f.deco) obj.decorative = true;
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
      f.deco ? h('p', { class: 'help', text: 'Cette illustration est purement décorative : le titre du chapitre suffit pour les lecteurs d’écran.' }) :
        h('div', { class: 'fld' }, h('label', { for: altId, text: 'Texte alternatif (décris l’image pour les personnes qui ne la voient pas)' }), alt),
      f.deco ? '' : h('div', { class: 'chk' }, dec, h('label', { for: id + 'd', text: 'Image purement décorative (pas de texte alternatif nécessaire)' })));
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
        card.append(fField({ k: 'text', label: 'Texte du point', type: 'textarea', rows: 3, max: 30 }, p));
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

  function estimateMinutes(c) {
    var w = 0; (c.screens || []).forEach(function (x) { w += screenWords(x); });
    return Math.max(1, Math.round(w / 120 + (c.screens || []).length * 0.3));
  }
  function fReading(f, obj) {
    var id = 'f' + (++fid), inp = h('input', { id: id, type: 'number', min: 0, max: 180, step: 1, 'aria-describedby': id + 'h' }), est = estimateMinutes(obj);
    inp.value = obj.readingTime === '' || obj.readingTime == null ? '' : obj.readingTime;
    inp.addEventListener('input', function () { obj.readingTime = inp.value === '' ? '' : Math.max(0, +inp.value); changed(); });
    return h('div', { class: 'fld' }, h('label', { for: id, text: f.label }),
      h('p', { class: 'help', id: id + 'h', text: 'Suggestion d’après le contenu actuel : environ ' + est + ' min. Laisse vide pour ne rien afficher.' }), inp,
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sec small', onclick: function () { obj.readingTime = est; inp.value = est; changed(); } }, 'Utiliser la suggestion (' + est + ' min)')));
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
      if (f.type === 'text' || f.type === 'textarea') el = fField(f, obj);
      else if (f.type === 'image') el = fImage(f, obj);
      else if (f.type === 'select') el = fSelect(f, obj);
      else if (f.type === 'reading') el = fReading(f, obj);
      else if (f.type === 'list') el = fList(f, obj);
      else if (f.type === 'answers') el = fAnswers(f, obj);
      else if (f.type === 'points') el = fPoints(f, obj);
      if (el) parent.append(el);
    });
  }

  /* ---------- Sélection ---------- */
  function isSel(l) { return sel.k === l.k && (l.ci == null || sel.ci === l.ci) && (l.si == null || sel.si === l.si); }
  function getSel() {
    if (sel.k === 'cover') return state.cover;
    if (sel.k === 'intro') return state.intro;
    var c = state.chapters[sel.ci];
    if (!c) return null;
    return sel.k === 'chapter' ? c : c.screens[sel.si] || null;
  }
  function locKey(l) { return l.k === 'screen' ? 'c' + l.ci + 's' + l.si : l.k === 'chapter' ? 'c' + l.ci : l.k; }
  // Position dans la fiche exportée : 0 couverture, 1 chapitres, puis les écrans chapitre par chapitre
  function pageOf(l) {
    if (l.k === 'cover') return 0;
    if (l.k !== 'screen') return 1;
    var n = 2; for (var i = 0; i < l.ci; i++) n += state.chapters[i].screens.length;
    return n + l.si;
  }

  /* ---------- Formulaire de l'élément sélectionné ---------- */
  function renderForm() {
    if (!getSel()) sel = { k: 'cover' };
    elForm.innerHTML = '';
    var o = getSel(), d, head;
    if (sel.k === 'cover') { d = T.cover; head = 'Couverture'; }
    else if (sel.k === 'intro') { d = T.intro; head = 'Écran des chapitres'; }
    else if (sel.k === 'chapter') { d = T.chapter; head = 'Chapitre ' + (sel.ci + 1); }
    else { d = T[o.type]; head = 'Chapitre ' + (sel.ci + 1) + ' · écran ' + (sel.si + 1) + ' · ' + d.label; }
    curScreen = o;
    rtHide();
    elForm.append(h('h2', { id: 'form-h', tabindex: -1, text: head }), h('p', { class: 'help', text: d.desc }), h('p', { class: 'help rthint', text: 'Pour mettre en forme un texte (gras, italique, barré, surlignage, couleur, lien), sélectionne-le : les options apparaissent au-dessus.' }));
    buildFields(d.fields, o, elForm);
  }
  function redrawFormKeepFocus() {
    var y = window.scrollY, id = document.activeElement && document.activeElement.id;
    renderForm(); window.scrollTo(0, y);
    if (id) { var e = document.getElementById(id); if (e) e.focus(); }
  }
  function refreshAll() { renderForm(); refreshList(); refreshPreview(); }
  // Chapitres repliés dans le plan (simple confort d'affichage, mémorisé dans ce navigateur, absent de la fiche)
  var COLKEY = 'fs-fiche-editeur-replies', collapsed = {};
  try { collapsed = JSON.parse(localStorage.getItem(COLKEY)) || {}; } catch (e) { }
  function saveCollapsed() { try { localStorage.setItem(COLKEY, JSON.stringify(collapsed)); } catch (e) { } }
  function toggleChap(id, focus) {
    if (collapsed[id]) delete collapsed[id]; else collapsed[id] = 1;
    saveCollapsed(); refreshList();
    if (focus) { var b = elList.querySelector('[data-toggle="' + id + '"]'); if (b) b.focus(); }
  }
  function foldAll(fold) {
    collapsed = {}; if (fold) state.chapters.forEach(function (c) { collapsed[c.id] = 1; });
    saveCollapsed(); refreshList();
  }
  function select(loc) {
    if (loc.k === 'screen' && state.chapters[loc.ci]) delete collapsed[state.chapters[loc.ci].id];
    sel = loc; refreshAll();
  }

  /* ---------- Liste : couverture, chapitres, écrans ---------- */
  var drag = null;
  function screenLabel(s) { return plain(s.title) || (s.type === 'citation' && s.author) || T[s.type].label; }
  // Message sans le préfixe « Chapitre 2, écran 3 (Vidéo) : » pour les infobulles
  function shortMsg(m) {
    var t = String(m).replace(/^.*? : /, '');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function onDrop(el, accept, fn) {
    el.addEventListener('dragover', function (e) { if (drag && accept(drag)) { e.preventDefault(); el.classList.add('over'); } });
    el.addEventListener('dragleave', function () { el.classList.remove('over'); });
    el.addEventListener('drop', function (e) {
      el.classList.remove('over');
      if (!drag || !accept(drag)) return;
      e.preventDefault(); e.stopPropagation();
      var d = drag; drag = null; fn(d);
    });
  }
  function refreshList() {
    var issues = check(), bad = {}, by = {}, nScreens = 0;
    issues.forEach(function (x) {
      if (!x.loc || x.lvl === 'info') return;
      var k = locKey(x.loc);
      bad[k] = Math.max(bad[k] || 0, x.lvl === 'error' ? 2 : 1);
      (by[k] = by[k] || []).push(x);
    });
    // keys : clés d'alertes à regrouper ; full : message complet (avec chapitre et écran) pour un chapitre replié
    function flags(keys, full) {
      var list = [], worst = 0;
      keys.forEach(function (k) { if (bad[k]) { worst = Math.max(worst, bad[k]); list = list.concat(by[k]); } });
      if (!list.length) return [];
      var msg = function (x) { return full ? x.m.charAt(0).toUpperCase() + x.m.slice(1) : shortMsg(x.m); };
      return [
        h('span', { class: 'flag ' + (worst === 2 ? 'err' : 'warn'), 'aria-hidden': 'true' }, '!',
          h('span', { class: 'tip' }, list.map(function (x) { return h('span', { class: 'tl ' + x.lvl, text: msg(x) }); }))),
        h('span', { class: 'sr-only', text: ' – ' + list.length + ' alerte' + (list.length > 1 ? 's' : '') + ' : ' + list.map(msg).join(' ; ') })];
    }
    function pick(loc, num, label, sub, cls, keys, full) {
      return h('button', { type: 'button', class: 'pick ' + (cls || ''), 'aria-current': isSel(loc) ? 'true' : null, onclick: function () { select(loc); } },
        h('span', { class: 'num', text: num }), h('span', { class: 'lbl' }, h('strong', { text: label }), h('small', { text: sub })), flags(keys || [locKey(loc)], full));
    }
    function tb(label, text, fn, dis, danger) { return h('button', { type: 'button', 'aria-label': label, disabled: dis, class: danger ? 'danger' : null, onclick: fn }, text); }

    elList.innerHTML = '';
    elList.append(
      h('div', { class: 'fixed' + (isSel({ k: 'cover' }) ? ' cur' : '') }, pick({ k: 'cover' }, '★', plain(state.cover.title) || 'Couverture', 'Couverture · obligatoire')),
      h('div', { class: 'fixed' + (isSel({ k: 'intro' }) ? ' cur' : '') }, pick({ k: 'intro' }, '☰', 'Chapitres de la fiche', 'Écran obligatoire')));

    var nCh = state.chapters.length;
    state.chapters.forEach(function (c, ci) {
      var cl = { k: 'chapter', ci: ci }, nS = c.screens.length, isCol = !!collapsed[c.id];
      nScreens += nS;
      var keys = ['c' + ci];
      if (isCol) for (var q = 0; q < nS; q++) keys.push('c' + ci + 's' + q);
      var hd = h('div', { class: 'chap-h' + (isSel(cl) ? ' cur' : ''), draggable: 'true' },
        pick(cl, String(ci + 1), plain(c.title) || 'Chapitre sans titre', 'Chapitre · ' + nS + ' écran' + (nS > 1 ? 's' : '') + (+c.readingTime > 0 ? ' · ' + c.readingTime + ' min' : ''), 'chap-pick', keys, isCol),
        h('span', { class: 'tools' },
          h('button', { type: 'button', class: 'fold', 'data-toggle': c.id, 'aria-expanded': String(!isCol), 'aria-label': (isCol ? 'Déplier' : 'Réduire') + ' le chapitre ' + (ci + 1), title: isCol ? 'Déplier le chapitre' : 'Réduire le chapitre', onclick: function () { toggleChap(c.id, true); } }, isCol ? '▸ Déplier' : '▾ Réduire'),
          tb('Monter le chapitre ' + (ci + 1), '↑', function () { moveChapterTo(ci, ci - 1); }, ci === 0),
          tb('Descendre le chapitre ' + (ci + 1), '↓', function () { moveChapterTo(ci, ci + 2); }, ci === nCh - 1),
          tb('Dupliquer le chapitre ' + (ci + 1), '⧉', function () { dupChapter(ci); }),
          tb('Supprimer le chapitre ' + (ci + 1), '🗑', function () { delChapter(ci); })));
      hd.addEventListener('dragstart', function (e) { drag = { kind: 'chapter', ci: ci }; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'c' + ci); } catch (x) { } });
      hd.addEventListener('dragend', function () { drag = null; });
      onDrop(hd, function () { return true; }, function (d) { if (d.kind === 'chapter') moveChapterTo(d.ci, ci); else moveScreenTo(d.ci, d.si, ci, 0); });

      var ol = h('ol', { class: 'chap-list' });
      c.screens.forEach(function (s, si) {
        var sl = { k: 'screen', ci: ci, si: si }, num = nScreens - nS + si + 1;
        var li = h('li', { class: isSel(sl) ? 'cur' : '', draggable: 'true' },
          pick(sl, String(si + 1), screenLabel(s), T[s.type].label),
          h('span', { class: 'tools' },
            tb('Monter l’écran ' + (si + 1) + ' du chapitre ' + (ci + 1), '↑', function () { upScreen(ci, si); }, ci === 0 && si === 0),
            tb('Descendre l’écran ' + (si + 1) + ' du chapitre ' + (ci + 1), '↓', function () { downScreen(ci, si); }, ci === nCh - 1 && si === nS - 1),
            tb('Dupliquer l’écran ' + (si + 1) + ' du chapitre ' + (ci + 1), '⧉', function () { dupScreen(ci, si); }),
            tb('Supprimer l’écran ' + (si + 1) + ' du chapitre ' + (ci + 1), '🗑', function () { delScreen(ci, si); }, false, true)));
        li.addEventListener('dragstart', function (e) { e.stopPropagation(); drag = { kind: 'screen', ci: ci, si: si }; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 's' + si); } catch (x) { } });
        li.addEventListener('dragend', function () { drag = null; });
        onDrop(li, function (d) { return d.kind === 'screen'; }, function (d) { moveScreenTo(d.ci, d.si, ci, si); });
        ol.append(li);
      });
      var dz = h('li', { class: 'dz' + (nS ? '' : ' empty'), text: nS ? '' : 'Aucun écran : glisses-en un ici ou utilise « Ajouter un écran ».' });
      onDrop(dz, function (d) { return d.kind === 'screen'; }, function (d) { moveScreenTo(d.ci, d.si, ci, nS); });
      ol.append(dz);
      elList.append(h('section', { class: 'chap' + (isCol ? ' collapsed' : ''), 'aria-label': 'Chapitre ' + (ci + 1) }, hd, isCol ? '' : ol));
    });
    if (nCh) {
      var end = h('div', { class: 'dz-chap', 'aria-hidden': 'true' });
      onDrop(end, function (d) { return d.kind === 'chapter'; }, function (d) { moveChapterTo(d.ci, nCh); });
      elList.append(end);
    }
    $('#count').textContent = nCh + ' chapitre' + (nCh > 1 ? 's' : '') + ' · ' + nScreens + ' écran' + (nScreens > 1 ? 's' : '');
  }

  /* ---------- Déplacer, dupliquer, supprimer ---------- */
  // L'élément est inséré juste avant celui qui se trouvait à (tc, ts) avant le déplacement
  function moveScreenTo(fc, fs, tc, ts) {
    var s = state.chapters[fc].screens.splice(fs, 1)[0];
    if (fc === tc && fs < ts) ts--;
    state.chapters[tc].screens.splice(ts, 0, s);
    sel = { k: 'screen', ci: tc, si: ts }; refreshAll(); save();
  }
  function moveChapterTo(from, to) {
    var c = state.chapters.splice(from, 1)[0];
    if (from < to) to--;
    state.chapters.splice(to, 0, c);
    sel = { k: 'chapter', ci: to }; refreshAll(); save();
  }
  function upScreen(ci, si) {
    if (si > 0) moveScreenTo(ci, si, ci, si - 1);
    else if (ci > 0) moveScreenTo(ci, si, ci - 1, state.chapters[ci - 1].screens.length);
  }
  function downScreen(ci, si) {
    var n = state.chapters[ci].screens.length;
    if (si < n - 1) moveScreenTo(ci, si, ci, si + 2);
    else if (ci < state.chapters.length - 1) moveScreenTo(ci, si, ci + 1, 0);
  }
  function dupScreen(ci, si) {
    var c = clone(state.chapters[ci].screens[si]); c.id = uid();
    state.chapters[ci].screens.splice(si + 1, 0, c);
    sel = { k: 'screen', ci: ci, si: si + 1 }; refreshAll(); save();
  }
  function delScreen(ci, si) {
    if (!confirm('Supprimer l’écran « ' + screenLabel(state.chapters[ci].screens[si]) + ' » ?')) return;
    state.chapters[ci].screens.splice(si, 1);
    sel = { k: 'chapter', ci: ci }; refreshAll(); save();
  }
  function dupChapter(ci) {
    var c = clone(state.chapters[ci]); c.id = uid(); c.screens.forEach(function (x) { x.id = uid(); });
    state.chapters.splice(ci + 1, 0, c);
    sel = { k: 'chapter', ci: ci + 1 }; refreshAll(); save();
  }
  function delChapter(ci) {
    var c = state.chapters[ci], n = c.screens.length;
    if (!confirm('Supprimer le chapitre « ' + (plain(c.title) || 'sans titre') + ' »' + (n ? ' et ses ' + n + ' écran' + (n > 1 ? 's' : '') : '') + ' ?')) return;
    state.chapters.splice(ci, 1);
    sel = state.chapters.length ? { k: 'chapter', ci: Math.min(ci, state.chapters.length - 1) } : { k: 'intro' };
    refreshAll(); save();
  }

  /* ---------- Ajouter un écran ou un chapitre ---------- */
  var dlgAdd = $('#dlg-add');
  function addScreen(type) {
    if (!state.chapters.length) state.chapters.push(newChapter('', []));
    var ci, si;
    if (sel.k === 'screen') { ci = sel.ci; si = sel.si + 1; }
    else if (sel.k === 'chapter') { ci = sel.ci; si = state.chapters[ci].screens.length; }
    else { ci = 0; si = state.chapters[0].screens.length; }
    state.chapters[ci].screens.splice(si, 0, mk(type));
    delete collapsed[state.chapters[ci].id];
    sel = { k: 'screen', ci: ci, si: si }; refreshAll(); save();
  }
  function addChapter() {
    var at = sel.k === 'chapter' || sel.k === 'screen' ? sel.ci + 1 : state.chapters.length;
    state.chapters.splice(at, 0, newChapter('', []));
    sel = { k: 'chapter', ci: at }; refreshAll(); save();
    var f = $('#form input'); if (f) f.focus();
  }
  (function () {
    var box = $('#add-types');
    ORDER.forEach(function (t) {
      box.append(h('button', { type: 'button', class: 'type', onclick: function () {
        dlgAdd.close(); addScreen(t);
        var f = $('#form input,#form textarea'); if (f) f.focus();
      }, title: T[t].desc }, h('span', { class: 'tico', 'aria-hidden': 'true' }, h('span', { class: 'ico t-' + t })), h('strong', { text: T[t].label })));
    });
  })();
  $('#btn-add').addEventListener('click', function () { dlgAdd.showModal(); });
  $('#btn-add-chapter').addEventListener('click', addChapter);
  $('#btn-fold').addEventListener('click', function () { foldAll(true); });
  $('#btn-unfold').addEventListener('click', function () { foldAll(false); });

  /* ---------- Construction du HTML de la fiche (aperçu et export) ---------- */
  function displayName() {
    if (state.meta.name) return state.meta.name;
    return plain(state.cover.title) || 'Fiche métier';
  }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function buildHtml(start) {
    var data = { format: 'fibresociale-fiche', version: 3, meta: { name: displayName(), rich: true }, cover: state.cover, intro: state.intro, chapters: state.chapters };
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
    $('#fi-mode').textContent = mode === 'mobile' ? 'Mobile' : 'Ordinateur';
    $('#fi-w').textContent = w;
    var inp = $('#fi-h'); if (document.activeElement !== inp) inp.value = hh;
    $('#fi-scale').textContent = sc < 1 ? '(affiché à ' + Math.round(sc * 100) + ' %)' : '';
  }
  // La hauteur de l'aperçu se règle directement sur la ligne « Mobile : 375 × 640 px » (une valeur par vue)
  (function () {
    var inp = $('#fi-h'), saveH = debounce(save, 400);
    function key() { return mode === 'mobile' ? 'heightMobile' : 'heightDesktop'; }
    inp.addEventListener('input', function () {
      var v = Math.round(+inp.value);
      if (v >= 200 && v <= 2000) { state.meta[key()] = v; fit(); saveH(); }
    });
    inp.addEventListener('change', function () {
      var v = Math.max(200, Math.min(2000, Math.round(+inp.value) || 640));
      state.meta[key()] = v; inp.value = v; fit(); save();
    });
  })();
  function refreshPreview(now) {
    fit();
    elFrame.setAttribute('title', 'Aperçu de la fiche');
    elFrame.srcdoc = buildHtml(pageOf(sel));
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
    function P(lvl, loc, m) { out.push({ lvl: lvl, loc: loc, m: m }); }
    function checkScreen(s, i, n) {
      if (!plain(s.title) && s.type !== 'cover' && !T[s.type].noTitle) P('warn', i, n + ' : le titre est vide.');
      if (s.type === 'cover' && !plain(s.title)) P('error', i, n + ' : l’intitulé du métier est vide.');
      if ((s.type === 'cover' || s.type === 'textimage' || s.type === 'points' || s.type === 'citation' || s.type === 'puces') && s.image && !s.decorative && !String(s.alt || '').trim()) P('error', i, n + ' : il manque le texte alternatif de l’image.');
      if (s.type === 'points' && !s.image) P('error', i, n + ' : il manque l’image sur laquelle placer les points.');
      if (s.type === 'points') (s.points || []).forEach(function (p, k) { if (!String(p.text).trim()) P('error', i, n + ' : le texte du point ' + (k + 1) + ' est vide.'); });
      if (s.type === 'video') {
        if (!String(s.transcript || '').trim()) P('error', i, n + ' : il manque la transcription ou le résumé de la vidéo.');
        if (!String(s.url || '').trim()) P('warn', i, n + ' : aucun code d’intégration vidéo, l’emplacement « Vidéo à venir » sera affiché.');
        else if (!RT.parseEmbed(s.url)) P('error', i, n + ' : le code d’intégration de la vidéo n’est pas reconnu (colle le code complet, qui commence par <iframe…>).');
        else P('info', i, n + ' : si des personnes apparaissent dans la vidéo, vérifie que leur autorisation de droit à l’image et à la voix est signée.');
      }
      if (s.type === 'quiz') {
        (s.questions || []).forEach(function (q, k) {
          var w = n + (s.questions.length > 1 ? ' (question ' + (k + 1) + ')' : '');
          if (!String(q.question || '').trim()) P('error', i, w + ' : la question est vide.');
          if ((q.answers || []).some(function (a) { return !String(a).trim(); })) P('error', i, w + ' : une réponse est vide.');
        });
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
    }
    var C = state.chapters;
    checkScreen(state.cover, { k: 'cover' }, 'Couverture');
    if (!C.length) P('error', null, 'Il faut au moins un chapitre : utilise « Ajouter un chapitre ».');
    C.forEach(function (c, ci) {
      var cl = { k: 'chapter', ci: ci }, cn = 'Chapitre ' + (ci + 1);
      if (!plain(c.title).trim()) P('warn', cl, cn + ' : le titre du chapitre est vide.');
      if (!c.screens.length) P('warn', cl, cn + ' : ce chapitre ne contient aucun écran, il n’apparaîtra pas dans le menu de la fiche.');
      c.screens.forEach(function (s, si) {
        checkScreen(s, { k: 'screen', ci: ci, si: si }, cn + ', écran ' + (si + 1) + ' (' + T[s.type].label + ')');
      });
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
    $('#exp-summary').textContent = errs ? errs + ' point(s) à corriger avant d’exporter' + (warns ? ', ' + warns + ' à vérifier.' : '.') : warns ? 'Aucune erreur. ' + warns + ' point(s) à vérifier.' : 'Tous les contrôles sont passés.';
    $('#exp-summary').className = errs ? 'sum err' : warns ? 'sum warn' : 'sum ok';
    var ul = h('ul', { class: 'issues' });
    ['error', 'warn', 'info'].forEach(function (lvl) {
      issues.filter(function (x) { return x.lvl === lvl; }).forEach(function (x) {
        var tag = lvl === 'error' ? 'À corriger' : lvl === 'warn' ? 'À vérifier' : 'Rappel';
        var li = h('li', { class: lvl }, h('span', { class: 'tag', text: tag }), ' ',
          x.loc ? h('button', { type: 'button', class: 'link', onclick: function () { dlgExp.close(); select(x.loc); } }, x.m) : document.createTextNode(x.m));
        ul.append(li);
      });
    });
    if (!ul.children.length) ul.append(h('li', { class: 'ok' }, 'Rien à signaler.'));
    box.append(ul);
    $('#exp-copy-msg').textContent = '';
    dlgExp.dataset.name = name; dlgExp._html = html;
    dlgExp.showModal();
  }
  $('#btn-export').addEventListener('click', openExport);
  $('#exp-download').addEventListener('click', function () { download(dlgExp.dataset.name, dlgExp._html, 'text/html'); });
  $('#exp-copy').addEventListener('click', function () {
    copyText(dlgExp._html, function (ok) { $('#exp-copy-msg').textContent = ok ? 'Code HTML copié dans le presse-papiers.' : 'Copie impossible : utilise « Télécharger le fichier HTML ».'; });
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

  /* ---------- Fichier projet : nouveau, ouvrir, enregistrer ---------- */
  function load(s, msg) {
    state = normalize(s); sel = { k: 'cover' }; elName.value = state.meta.name;
    refreshAll(); save();
    if (msg) elStatus.textContent = msg + (state.skipped ? ' (' + state.skipped + ' écran(s) inconnu(s) ignoré(s).)' : '');
  }
  $('#btn-new').addEventListener('click', function () {
    if (confirm('Commencer une nouvelle fiche ? Le brouillon actuel sera effacé de ce navigateur. Pense à l’enregistrer avant si besoin.')) load(newState(), 'Nouvelle fiche créée.');
  });
  $('#btn-open').addEventListener('click', function () { $('#file-open').click(); });
  $('#file-open').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var d = JSON.parse(rd.result);
        if (!d || !(Array.isArray(d.chapters) || Array.isArray(d.screens))) throw new Error('format');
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
  if (saved && (Array.isArray(saved.chapters) || (Array.isArray(saved.screens) && saved.screens.length))) {
    load(saved, 'Ton brouillon a été retrouvé dans ce navigateur.');
  } else {
    load(newState(), 'Nouvelle fiche. Tu peux aussi charger la fiche exemple.');
  }
  window.__fs = { get state() { return state; }, check: check, buildHtml: buildHtml, exportProject: function () { var o = clone(state); delete o.skipped; return o; }, loadExample: function () { load(clone(B.example), 'Fiche exemple chargée.'); } };
})();
