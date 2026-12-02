/* Fibre Sociale – moteur de la fiche exportée. Aucune dépendance, aucun appel réseau (hors lecteur vidéo choisi).
   Règle importante : ne jamais utiliser scrollIntoView (il ferait défiler la page Wix parente) ; on utilise scrollTo sur le conteneur interne. */
(function () {
  'use strict';

  var LABELS = {
    cover: 'Couverture', textimage: 'Texte et image', video: 'Vidéo', cartes: 'Cartes mémo',
    onglets: 'Onglets', journee: 'Frise chronologique', points: 'Image à points',
    citation: 'Citation', puces: 'Liste à puces', carrousel: 'Carrousel d’images', dialogue: 'Dialogue',
    quiz: 'Vrai ou faux', qcm: 'Questionnaire', coche: 'Liste à cocher', swipe: 'Cartes à trier',
    moins: 'Accordéon', menu: 'Chapitres de la fiche métier', etoi: 'Pistes de réflexion', plus: 'Pour aller plus loin'
  };

  /* ---------- Utilitaires ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* Texte enrichi : le contenu est du HTML limité (gras, italique, barré, surlignage, couleur, lien) saisi dans l'éditeur.
     Tout est reconstruit ici à partir d'une liste blanche : aucune autre balise ni aucun attribut ne passe. */
  function san(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html == null ? '' : html);
    function walk(n) {
      var out = '';
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { out += esc(c.nodeValue); continue; }
        if (c.nodeType !== 1) continue;
        var tag = c.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE') continue;
        var inner = walk(c), m;
        if (tag === 'B' || tag === 'STRONG') out += '<strong>' + inner + '</strong>';
        else if (tag === 'I' || tag === 'EM') out += '<em>' + inner + '</em>';
        else if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') out += '<s>' + inner + '</s>';
        else if (tag === 'MARK') out += '<mark>' + inner + '</mark>';
        else if (tag === 'A') {
          var hr = safeLink(c.getAttribute('href'));
          out += hr ? '<a href="' + esc(hr) + '"' + (/^https/i.test(hr) ? ' target="_blank" rel="noopener noreferrer">' + inner + '<span class="sr-only"> (nouvel onglet)</span>' : '>' + inner) + '</a>' : inner;
        } else if (tag === 'SPAN' && (m = (c.getAttribute('style') || '').match(/(?:^|;)\s*color:\s*(#[0-9a-f]{6})/i))) out += '<span class="tc" style="color:' + m[1] + '">' + inner + '</span>';
        else out += inner;
      }
      return out;
    }
    return walk(t.content);
  }
  function inline(s) { return san(s); }
  // Titre : *mot* = soulignement jaune façon feutre
  function title(s) { return san(s); }
  // Texte brut d'un champ enrichi (libellés de menu, annonces vocales)
  function plain(s) { var t = document.createElement('template'); t.innerHTML = String(s || ''); return t.content.textContent; }
  function rich(s) {
    var out = [], list = null;
    String(s || '').split(/\r?\n/).forEach(function (l) {
      var t = l.trim();
      if (!t) { list = null; return; }
      var m = t.match(/^[-•]\s+(.*)/);
      if (m) { if (!list) { list = []; out.push(list); } list.push(m[1]); }
      else { list = null; out.push(t); }
    });
    return out.map(function (x) {
      return Array.isArray(x) ? '<ul>' + x.map(function (i) { return '<li>' + inline(i) + '</li>'; }).join('') + '</ul>' : '<p>' + inline(x) + '</p>';
    }).join('');
  }
  function safeImg(u) {
    u = String(u || '').trim();
    return /^https:\/\//i.test(u) || /^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i.test(u) ? u : '';
  }
  function safeLink(u) {
    u = String(u || '').trim();
    return /^(https:\/\/|mailto:|tel:)/i.test(u) ? u : '';
  }

  /* Lien vidéo -> adresse d'intégration (YouTube sans cookies, Vimeo, PeerTube) */
  function embedUrl(raw) {
    raw = String(raw || '').trim();
    if (!raw) return null;
    var u, m, id;
    try { u = new URL(raw); } catch (e) { return null; }
    if (u.protocol !== 'https:') return null;
    var h = u.hostname.replace(/^www\./, ''), p = u.pathname;
    if (h === 'youtu.be') {
      m = p.match(/^\/([\w-]{6,})/);
      if (m) return { kind: 'YouTube', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0' };
    }
    if (h === 'youtube.com' || h === 'm.youtube.com' || h === 'youtube-nocookie.com') {
      id = u.searchParams.get('v');
      if (!id) { m = p.match(/^\/(?:embed|shorts|live|v)\/([\w-]{6,})/); id = m && m[1]; }
      if (id && /^[\w-]{6,}$/.test(id)) return { kind: 'YouTube', src: 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0' };
    }
    if (h === 'vimeo.com' || h === 'player.vimeo.com') {
      m = p.match(/(\d{5,})(?:\/([a-f0-9]+))?/);
      if (m) {
        var hash = m[2] || u.searchParams.get('h');
        return { kind: 'Vimeo', src: 'https://player.vimeo.com/video/' + m[1] + '?dnt=1' + (hash && /^[a-f0-9]+$/.test(hash) ? '&h=' + hash : '') };
      }
    }
    m = p.match(/^\/(?:w|videos\/watch|videos\/embed)\/([\w-]+)/);
    if (m) return { kind: 'PeerTube', src: 'https://' + u.host + '/videos/embed/' + m[1] };
    return null;
  }

  /* Code d'intégration collé par l'auteur (n'importe quelle plateforme) ou simple lien YouTube / Vimeo / PeerTube.
     On n'en retient que l'adresse https du lecteur, la taille et le titre : le lecteur est ensuite reconstruit ici, jamais recopié tel quel. */
  function parseEmbed(raw) {
    raw = String(raw == null ? '' : raw).trim();
    if (!raw) return null;
    var src = '', w = 0, h = 0, ttl = '';
    if (/<iframe/i.test(raw)) {
      var t = document.createElement('template'); t.innerHTML = raw;
      var f = t.content.querySelector('iframe'); if (!f) return null;
      src = (f.getAttribute('src') || '').trim();
      if (/^\/\//.test(src)) src = 'https:' + src;
      var aw = f.getAttribute('width') || '', ah = f.getAttribute('height') || '';
      if (!/%/.test(aw + ah)) { w = parseFloat(aw) || 0; h = parseFloat(ah) || 0; }
      ttl = (f.getAttribute('title') || '').trim();
    } else {
      var e = embedUrl(raw); if (!e) return null; src = e.src;
    }
    var u; try { u = new URL(src); } catch (x) { return null; }
    if (u.protocol !== 'https:') return null;
    var host = u.hostname.replace(/^www\./, ''), kind = host, link = u.href, m;
    if ((host === 'youtube.com' || host === 'youtube-nocookie.com') && (m = u.pathname.match(/^\/embed\/([\w-]{6,})/))) {
      u.hostname = 'www.youtube-nocookie.com'; kind = 'YouTube'; link = 'https://www.youtube.com/watch?v=' + m[1];
    } else if (host === 'player.vimeo.com' && (m = u.pathname.match(/\/video\/(\d+)/))) {
      if (!u.searchParams.has('dnt')) u.searchParams.set('dnt', '1');
      kind = 'Vimeo'; link = 'https://vimeo.com/' + m[1];
    } else if (host === 'dailymotion.com' || host === 'geo.dailymotion.com') kind = 'Dailymotion';
    var ar = w > 0 && h > 0 ? w / h : 16 / 9;
    if (ar < 0.4 || ar > 3) ar = 16 / 9;
    return { src: u.href, kind: kind, ar: ar, title: ttl, link: link };
  }

  window.FSRuntime = { embedUrl: embedUrl, parseEmbed: parseEmbed, labels: LABELS };

  var dataEl = document.getElementById('fiche-data');
  var root = document.getElementById('fs');
  if (!dataEl || !root) return;

  var data;
  try { data = JSON.parse(dataEl.textContent); } catch (e) { root.textContent = 'Fiche illisible.'; return; }
  var meta = data.meta || {};
  var chapters = Array.isArray(data.chapters) ? data.chapters : [];
  var coverScr = Object.assign({ type: 'cover', id: 'cover' }, data.cover || {});
  var menuScr = Object.assign({ type: 'menu', id: 'menu' }, data.intro || {});
  if (!String(menuScr.title || '').trim()) menuScr.title = 'Chapitres de la *fiche métier*';
  // Pages : couverture, écran des chapitres, puis les écrans de chaque chapitre
  var pages = [{ t: 'cover', s: coverScr }, { t: 'menu', s: menuScr }], first = [];
  chapters.forEach(function (c, ci) {
    var sc = Array.isArray(c.screens) ? c.screens : [];
    first[ci] = sc.length ? pages.length : -1;
    sc.forEach(function (x, si) { pages.push({ t: 'screen', s: x, ci: ci, si: si }); });
  });
  var total = pages.length;
  var ficheName = meta.name || String(coverScr.title || '').replace(/\*+/g, '');
  var cur = Math.min(Math.max(parseInt(window.FS_START, 10) || 0, 0), total - 1);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Rendu des écrans ---------- */
  // Mémoire des écrans interactifs (pour retrouver sa progression en changeant d'écran)
  var mem = {};
  function key(s) { return s.id || ('i' + cur); }
  function M(s) { return mem[key(s)] || (mem[key(s)] = {}); }
  // Mémoire durable dans le navigateur du lecteur (rien n'est envoyé nulle part)
  function stored(s) {
    try { var v = window.localStorage.getItem('fs:' + (meta.name || 'fiche') + ':' + key(s)); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function persist(s, v) {
    try { window.localStorage.setItem('fs:' + (meta.name || 'fiche') + ':' + key(s), JSON.stringify(v)); } catch (e) { }
  }
  function head(s) {
    var empty = !String(s.title || '').trim();
    return '<h2 class="fs-h' + (empty ? ' sr-only' : '') + '" id="fs-h" tabindex="-1">' + (empty ? esc(LABELS[s.type] || '') : title(s.title)) + '</h2>';
  }
  function media(s) {
    var src = safeImg(s.image);
    if (!src) return '';
    return '<figure class="media"><img src="' + esc(src) + '" alt="' + (s.decorative ? '' : esc(s.alt)) + '" loading="lazy"></figure>';
  }
  function split(cls, s, inner) {
    var has = !!safeImg(s.image);
    return '<div class="split ' + cls + (has ? '' : ' solo') + '">' + media(s) + '<div class="txt">' + inner + '</div></div>';
  }
  function items(s) { return Array.isArray(s.items) ? s.items : []; }

  var R = {
    cover: function (s) {
      var tags = [s.tag1, s.tag2, s.tag3].filter(Boolean).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
      return split('cover', s,
        (s.kicker ? '<p class="kicker">' + esc(s.kicker) + '</p>' : '') + head(s) +
        (s.tagline ? '<p class="lead">' + inline(s.tagline) + '</p>' : '') +
        (tags ? '<ul class="chips" aria-label="En bref">' + tags + '</ul>' : ''));
    },
    textimage: function (s) {
      return split('', s, head(s) + rich(s.text) +
        (s.retenir ? '<aside class="callout"><strong>À retenir</strong>' + rich(s.retenir) + '</aside>' : ''));
    },
    video: function (s) {
      var e = parseEmbed(s.url), box;
      if (e) box = '<div class="video" style="--ar:' + e.ar.toFixed(4) + '"><iframe src="' + esc(e.src) + '" title="' + esc(e.title || ('Vidéo ' + e.kind + ' : ' + plain(s.title))) +
        '" allow="fullscreen; picture-in-picture; autoplay; encrypted-media; accelerometer; gyroscope; clipboard-write; web-share" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin" ' +
        'sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"></iframe></div>' +
        '<p class="hint vid-link"><a href="' + esc(e.link) + '" target="_blank" rel="noopener noreferrer">Si la vidéo ne s’affiche pas, l’ouvrir dans un nouvel onglet<span class="sr-only"> (' + esc(e.kind) + ')</span></a></p>';
      else box = '<div class="video ph" role="img" aria-label="Vidéo à venir"><div><span aria-hidden="true">▶</span>Vidéo à venir</div></div>';
      return '<div class="vid">' + head(s) + box +
        (s.transcript ? '<details class="tr"><summary>Lire la transcription ou le résumé</summary><div class="in">' + rich(s.transcript) + '</div></details>' : '') + '</div>';
    },
    cartes: function (s) {
      return head(s) + '<p class="hint">Touche une carte pour la retourner.</p><div class="cards">' + items(s).map(function (c) {
        return '<button type="button" class="card" aria-pressed="false"><span class="card-in">' +
          '<span class="face front"><span class="ft">' + esc(c.front) + '</span><small>Touche pour voir</small></span>' +
          '<span class="face back" aria-hidden="true">' + inline(c.back) + '</span></span></button>';
      }).join('') + '</div>';
    },
    onglets: function (s) {
      var it = items(s);
      return head(s) + '<div class="tabs"><div class="tabs-wrap"><button type="button" class="tab-arrow l" aria-hidden="true" tabindex="-1" hidden>‹</button><div class="tablist" role="tablist" aria-label="' + esc(plain(s.title) || 'Onglets') + '">' + it.map(function (t, i) {
        return '<button type="button" class="tab" role="tab" id="tab' + i + '" aria-selected="' + (i === 0) + '" aria-controls="pan' + i + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + esc(t.name) + '</button>';
      }).join('') + '</div><button type="button" class="tab-arrow r" aria-hidden="true" tabindex="-1" hidden>›</button></div>' + it.map(function (t, i) {
        return '<div class="tabpanel" role="tabpanel" id="pan' + i + '" aria-labelledby="tab' + i + '" tabindex="0"' + (i ? ' hidden' : '') + '>' + rich(t.text) + '</div>';
      }).join('') + '</div>';
    },
    journee: function (s) {
      return head(s) + '<ol class="timeline">' + items(s).map(function (t) {
        return '<li><time>' + esc(t.time) + '</time>' + inline(t.text) + '</li>';
      }).join('') + '</ol>';
    },
    points: function (s) {
      var src = safeImg(s.image), pts = Array.isArray(s.points) ? s.points : [];
      var img = src ? '<figure class="media"><div class="hs"><img src="' + esc(src) + '" alt="' + (s.decorative ? '' : esc(s.alt)) + '">' + pts.map(function (p, i) {
        return '<button type="button" class="spot" style="left:' + (+p.x || 0) + '%;top:' + (+p.y || 0) + '%" aria-expanded="false" aria-label="Point ' + (i + 1) + '" data-i="' + i + '">' + (i + 1) + '</button>';
      }).join('') + '</div></figure>' : '';
      return '<div class="split' + (src ? '' : ' solo') + '">' + img + '<div class="txt">' + head(s) +
        (s.intro ? rich(s.intro) : '<p class="hint">Touche les points numérotés pour en savoir plus.</p>') +
        '<div class="spot-info" id="spot-info" aria-live="polite"><p>Choisis un point sur l’image.</p></div>' +
        (src ? '' : '<ol>' + pts.map(function (p) { return '<li>' + inline(p.text) + '</li>'; }).join('') + '</ol>') + '</div></div>';
    },
    quiz: function (s) {
      var ans = Array.isArray(s.answers) ? s.answers : [];
      return head(s) + '<fieldset class="quiz"><legend>' + inline(s.question) + '</legend>' + ans.map(function (a, i) {
        return '<label class="opt" data-i="' + i + '"><input type="radio" name="q" value="' + i + '"><span>' + esc(a) + '</span></label>';
      }).join('') + '<button type="button" class="btn" id="qcheck">Vérifier ma réponse</button>' +
        '<div class="feedback" id="qfb" aria-live="polite"></div></fieldset>';
    },
    moins: function (s) {
      return head(s) + (s.intro ? rich(s.intro) : '') + '<div class="acc">' + items(s).map(function (t, i) {
        return '<div class="acc-item"><h3 style="margin:0;font-size:inherit"><button type="button" class="acc-btn" aria-expanded="false" aria-controls="acc' + i + '" id="accb' + i + '">' + esc(t.title) + '</button></h3>' +
          '<div class="acc-panel" id="acc' + i + '" role="region" aria-labelledby="accb' + i + '" hidden>' + rich(t.text) + '</div></div>';
      }).join('') + '</div>';
    },
    etoi: function (s) {
      var p = String(s.pistes || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      return head(s) + '<p class="bigq">' + inline(s.question) + '</p>' +
        (p.length ? '<ul class="piste">' + p.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="hint">Il n’y a pas de bonne ou de mauvaise réponse : prends le temps d’y réfléchir.</p>';
    },
    citation: function (s) {
      var cap = (s.author || s.role) ? '<figcaption>' + (s.author ? '<strong>' + esc(s.author) + '</strong>' : '') + (s.role ? '<span>' + esc(s.role) + '</span>' : '') + '</figcaption>' : '';
      return split('', s, head(s) + '<figure class="quote"><blockquote><p>' + inline(s.quote) + '</p></blockquote>' + cap + '</figure>');
    },
    puces: function (s) {
      var tag = s.style === 'ol' ? 'ol' : 'ul';
      return split('', s, head(s) + (s.intro ? rich(s.intro) : '') + '<' + tag + ' class="bul">' + items(s).map(function (x) { return '<li>' + inline(x.text) + '</li>'; }).join('') + '</' + tag + '>');
    },
    carrousel: function (s) {
      return head(s) + (s.intro ? rich(s.intro) : '') +
        '<div class="carousel" role="group" aria-roledescription="carrousel" aria-label="' + esc(plain(s.title) || 'Images') + '">' +
        '<div class="cs-view" id="cs-view" aria-live="polite" aria-atomic="true"></div>' +
        '<div class="cs-bar"><button type="button" class="btn sec cs-btn" id="cs-prev" aria-label="Image précédente">‹</button><span class="cs-count" id="cs-count"></span><button type="button" class="btn sec cs-btn" id="cs-next" aria-label="Image suivante">›</button></div></div>';
    },
    dialogue: function (s) {
      var A = s.nameA || 'Personne 1', B = s.nameB || 'Personne 2';
      return head(s) + (s.intro ? rich(s.intro) : '') + '<ol class="dlg">' + items(s).map(function (l) {
        var b = l.who === 'B';
        return '<li class="turn ' + (b ? 'r' : 'l') + '"><span class="who">' + esc(b ? B : A) + '</span><p>' + inline(l.text) + '</p></li>';
      }).join('') + '</ol>';
    },
    coche: function (s) {
      return head(s) + (s.intro ? rich(s.intro) : '') +
        '<fieldset class="chk"><legend class="sr-only">' + esc(plain(s.title) || 'Liste à cocher') + '</legend>' + items(s).map(function (x, i) {
          return '<label class="opt"><input type="checkbox" value="' + i + '"><span>' + esc(x.text) + '</span></label>';
        }).join('') + '</fieldset><p class="hint" id="ck-count" aria-live="polite"></p>';
    },
    swipe: function (s) {
      return head(s) + (s.intro ? rich(s.intro) : '') +
        '<div class="swipe" id="sw" role="group" aria-label="Cartes à trier"><p class="hint" id="sw-n"></p>' +
        '<div class="sw-stack" id="sw-stack"></div>' +
        '<p class="hint sw-help">Fais glisser la carte vers la gauche pour la garder, vers la droite pour l’écarter, ou utilise les boutons.</p>' +
        '<div class="sw-btns"><button type="button" class="btn" id="sw-yes">← ' + esc(s.yes || 'Je garde') + '</button><button type="button" class="btn sec" id="sw-no">' + esc(s.no || 'Je ne garde pas') + ' →</button></div>' +
        '<div class="sr-only" id="sw-live" aria-live="polite"></div><div id="sw-res" class="swres" hidden></div></div>';
    },
    qcm: function (s) {
      return head(s) + (s.intro ? rich(s.intro) : '') + '<div class="qcm" id="qcm"></div>';
    },
    menu: function (s) {
      var k = 0;
      return head(s) + (s.intro ? rich(s.intro) : '') + '<ol class="chaps">' + chapters.map(function (c, ci) {
        var n = (c.screens || []).length;
        if (!n) return '';
        k++;
        var src = safeImg(c.image), time = +c.readingTime > 0 ? '⏱ ' + (+c.readingTime) + ' min · ' : '';
        return '<li><button type="button" class="chap" data-c="' + ci + '">' +
          (src ? '<span class="chap-img"><img src="' + esc(src) + '" alt="" loading="lazy"></span>' : '') +
          '<span class="chap-txt"><span class="chap-n">Chapitre ' + k + '</span><span class="chap-t">' + title(c.title) + '</span>' +
          (c.subtitle ? '<span class="chap-s">' + esc(c.subtitle) + '</span>' : '') +
          '<span class="chap-m">' + time + n + ' écran' + (n > 1 ? 's' : '') + '</span></span></button></li>';
      }).join('') + '</ol>';
    },
    plus: function (s) {
      return head(s) + (s.intro ? rich(s.intro) : '') + '<div class="more">' + items(s).map(function (c) {
        var l = safeLink(c.url);
        return '<div class="more-card"><h3>' + esc(c.title) + '</h3>' + rich(c.text) +
          (l && c.label ? '<a class="btn sec" href="' + esc(l) + '"' + (/^https/i.test(l) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(c.label) + (/^https/i.test(l) ? '<span class="sr-only"> (nouvel onglet)</span>' : '') + '</a>' : '') + '</div>';
      }).join('') + '</div>';
    }
  };

  /* ---------- Interactions propres à chaque écran ---------- */
  var I = {
    cartes: function (el) {
      el.querySelectorAll('.card').forEach(function (c) {
        c.addEventListener('click', function () {
          var on = c.getAttribute('aria-pressed') !== 'true';
          c.setAttribute('aria-pressed', on);
          c.querySelector('.front').setAttribute('aria-hidden', on);
          c.querySelector('.back').setAttribute('aria-hidden', !on);
        });
      });
    },
    onglets: function (el) {
      var tabs = [].slice.call(el.querySelectorAll('[role=tab]')), tl = el.querySelector('.tablist');
      var al = el.querySelector('.tab-arrow.l'), ar = el.querySelector('.tab-arrow.r');
      function arrows() {
        var over = tl.scrollWidth > tl.clientWidth + 2;
        al.hidden = ar.hidden = !over;
        if (over) {
          al.classList.toggle('off', tl.scrollLeft <= 2);
          ar.classList.toggle('off', tl.scrollLeft + tl.clientWidth >= tl.scrollWidth - 2);
        }
      }
      function scrollBy(d) { tl.scrollTo({ left: tl.scrollLeft + d * Math.max(120, tl.clientWidth * 0.6), behavior: reduce ? 'auto' : 'smooth' }); }
      al.addEventListener('click', function () { scrollBy(-1); });
      ar.addEventListener('click', function () { scrollBy(1); });
      tl.addEventListener('scroll', arrows, { passive: true });
      window.addEventListener('resize', arrows);
      arrows(); setTimeout(arrows, 60);
      function reveal(t) {
        var l = t.offsetLeft - 44, r = t.offsetLeft + t.offsetWidth + 44;
        if (l < tl.scrollLeft) tl.scrollTo({ left: Math.max(0, l) });
        else if (r > tl.scrollLeft + tl.clientWidth) tl.scrollTo({ left: r - tl.clientWidth });
      }
      function sel(t, focus) {
        tabs.forEach(function (x) {
          var on = x === t;
          x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
          el.querySelector('#' + x.getAttribute('aria-controls')).hidden = !on;
        });
        if (focus) { t.focus({ preventScroll: true }); reveal(t); }
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { sel(t); });
        t.addEventListener('keydown', function (e) {
          var n = null;
          if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
          else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
          else if (e.key === 'Home') n = 0;
          else if (e.key === 'End') n = tabs.length - 1;
          if (n !== null) { e.preventDefault(); sel(tabs[n], true); }
        });
      });
    },
    points: function (el, s) {
      var info = el.querySelector('#spot-info'), pts = s.points || [], spots = el.querySelectorAll('.spot');
      spots.forEach(function (b) {
        b.addEventListener('click', function () {
          spots.forEach(function (o) { o.setAttribute('aria-expanded', 'false'); });
          b.setAttribute('aria-expanded', 'true');
          var i = +b.dataset.i;
          info.innerHTML = '<p><strong>' + (i + 1) + '.</strong> ' + inline(pts[i].text) + '</p>';
        });
      });
    },
    quiz: function (el, s) {
      var fb = el.querySelector('#qfb'), opts = el.querySelectorAll('.opt');
      el.querySelector('#qcheck').addEventListener('click', function () {
        var chosen = null;
        opts.forEach(function (o) { o.classList.remove('ok', 'ko'); if (o.querySelector('input').checked) chosen = o; });
        if (!chosen) { fb.className = 'feedback info'; fb.textContent = 'Choisis une réponse avant de vérifier.'; return; }
        var good = +chosen.dataset.i === (+s.correct || 0);
        chosen.classList.add(good ? 'ok' : 'ko');
        if (!good) opts[+s.correct || 0].classList.add('ok');
        fb.className = 'feedback ' + (good ? 'ok' : 'ko');
        fb.innerHTML = esc(good ? 'Bien vu ! ' : 'Pas tout à fait. La bonne réponse est : « ' + (s.answers[+s.correct || 0] || '') + ' ». ') + san(s.explanation || '');
      });
    },
    carrousel: function (el, s) {
      var m = M(s), it = items(s).filter(function (x) { return safeImg(x.image); }), n = it.length;
      var view = el.querySelector('#cs-view'), cnt = el.querySelector('#cs-count'), pv = el.querySelector('#cs-prev'), nx = el.querySelector('#cs-next'), box = el.querySelector('.carousel');
      m.i = Math.min(m.i || 0, Math.max(n - 1, 0));
      function draw() {
        if (!n) { view.innerHTML = '<p class="hint">Aucune image.</p>'; cnt.textContent = ''; return; }
        var x = it[m.i];
        view.innerHTML = '<figure class="cs-fig"><img src="' + esc(safeImg(x.image)) + '" alt="' + (x.decorative ? '' : esc(x.alt)) + '">' + (x.caption ? '<figcaption>' + inline(x.caption) + '</figcaption>' : '') + '</figure>';
        cnt.textContent = (m.i + 1) + ' / ' + n;
        pv.setAttribute('aria-disabled', m.i === 0); nx.setAttribute('aria-disabled', m.i >= n - 1);
      }
      function go(d) { var k = m.i + d; if (k < 0 || k >= n) return; m.i = k; draw(); }
      pv.addEventListener('click', function () { go(-1); });
      nx.addEventListener('click', function () { go(1); });
      box.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      });
      var sx = 0, sy = 0;
      box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      box.addEventListener('touchend', function (e) {
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
      }, { passive: true });
      draw();
    },
    coche: function (el, s) {
      var m = M(s), boxes = [].slice.call(el.querySelectorAll('.chk input')), n = boxes.length, cnt = el.querySelector('#ck-count');
      m.on = (m.on || stored(s) || []).filter(function (k) { return k < n; });
      function upd() { cnt.textContent = m.on.length ? m.on.length + ' coché' + (m.on.length > 1 ? 's' : '') + ' sur ' + n : ''; }
      boxes.forEach(function (b, i) {
        b.checked = m.on.indexOf(i) > -1;
        b.addEventListener('change', function () {
          m.on = boxes.map(function (x, k) { return x.checked ? k : -1; }).filter(function (k) { return k >= 0; });
          persist(s, m.on); upd();
        });
      });
      upd();
    },
    swipe: function (el, s) {
      var m = M(s), cards = items(s), n = cards.length, busy = false;
      var stack = el.querySelector('#sw-stack'), nEl = el.querySelector('#sw-n'), live = el.querySelector('#sw-live'), res = el.querySelector('#sw-res');
      var btns = el.querySelector('.sw-btns'), help = el.querySelector('.sw-help'), root = el.querySelector('#sw');
      m.ans = m.ans || [];
      function draw(announce) {
        var i = m.ans.length;
        if (i >= n) return finish(announce);
        res.hidden = true; btns.hidden = false; help.hidden = false; stack.hidden = false;
        nEl.textContent = 'Carte ' + (i + 1) + ' sur ' + n;
        stack.innerHTML = '<div class="sw-card sw-back" aria-hidden="true"></div><div class="sw-card" id="sw-card"><span class="sw-tag yes" aria-hidden="true">✓</span><span class="sw-tag no" aria-hidden="true">✕</span><p>' + esc(cards[i].text) + '</p></div>';
        if (announce) live.textContent = 'Carte ' + (i + 1) + ' sur ' + n + ' : ' + cards[i].text;
        bind(stack.querySelector('#sw-card'));
      }
      function finish(announce) {
        var kept = cards.filter(function (c, k) { return m.ans[k]; }), y = kept.length, ok = y >= 1;
        stack.hidden = true; btns.hidden = true; help.hidden = true; nEl.textContent = 'Tri terminé';
        res.hidden = false;
        res.innerHTML = '<h3 tabindex="-1" id="sw-rt">' + (y ? 'Tu as gardé ' + y + ' carte' + (y > 1 ? 's' : '') + ' sur ' + n : 'Tu n’as gardé aucune carte') + '</h3>' +
          (y ? '<ul class="kept" aria-label="Cartes gardées">' + kept.map(function (c) { return '<li><span aria-hidden="true">✓</span>' + esc(c.text) + '</li>'; }).join('') + '</ul>' : '') +
          '<div class="feedback ' + (ok ? 'ok' : 'reo') + '"><strong>' + (ok ? 'Ce métier pourrait te correspondre' : 'Et si tu explorais d’autres pistes ?') + '</strong>' + rich(ok ? s.resultYes : s.resultNo) + '</div>' +
          '<button type="button" class="btn sec" id="sw-redo">Recommencer le tri</button>';
        res.querySelector('#sw-redo').addEventListener('click', function () { m.ans = []; draw(true); el.querySelector('#sw-yes').focus({ preventScroll: true }); });
        if (announce) res.querySelector('#sw-rt').focus({ preventScroll: true });
      }
      function decide(yes, card) {
        if (busy) return; busy = true;
        card = card || stack.querySelector('#sw-card');
        card.classList.add(yes ? 'out-yes' : 'out-no');
        var done = function () { m.ans.push(yes); busy = false; draw(true); };
        if (reduce) done(); else setTimeout(done, 220);
      }
      function bind(card) {
        var x0 = null, dx = 0;
        card.addEventListener('pointerdown', function (e) { if (busy) return; x0 = e.clientX; dx = 0; try { card.setPointerCapture(e.pointerId); } catch (x) { } card.classList.add('drag'); });
        card.addEventListener('pointermove', function (e) {
          if (x0 === null) return;
          dx = e.clientX - x0;
          card.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 18) + 'deg)';
          card.dataset.dir = dx < -40 ? 'yes' : dx > 40 ? 'no' : '';
        });
        function end() {
          if (x0 === null) return;
          var d = dx; x0 = null; card.classList.remove('drag');
          if (Math.abs(d) > 90) decide(d < 0, card); else { card.style.transform = ''; card.dataset.dir = ''; }
        }
        card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
      }
      el.querySelector('#sw-yes').addEventListener('click', function () { decide(true); });
      el.querySelector('#sw-no').addEventListener('click', function () { decide(false); });
      root.addEventListener('keydown', function (e) {
        if (res.hidden === false || (e.target.closest && e.target.closest('#sw-res'))) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); decide(true); } else if (e.key === 'ArrowRight') { e.preventDefault(); decide(false); }
      });
      draw(false);
    },
    qcm: function (el, s) {
      var box = el.querySelector('#qcm'), profs = s.profiles || [], qs = s.questions || [], LT = ['a', 'b', 'c', 'd'];
      if (!profs.length || !qs.length) { box.innerHTML = '<p class="hint">Ce questionnaire est incomplet.</p>'; return; }
      var m = M(s);
      function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
      m.order = m.order || qs.map(function (q) {
        var o = []; for (var k = 0; k < profs.length && k < 4; k++) if (String(q[LT[k]] || '').trim()) o.push(k);
        return shuffle(o);
      });
      m.ans = m.ans || []; m.step = m.step || 0;
      function draw(focus) {
        if (m.step >= qs.length) return result(focus);
        var q = qs[m.step], sel = m.ans[m.step];
        box.innerHTML = '<div class="qprog" aria-hidden="true"><span style="width:' + (m.step / qs.length * 100) + '%"></span></div><p class="hint">Question ' + (m.step + 1) + ' sur ' + qs.length + '</p>' +
          '<fieldset class="quiz"><legend tabindex="-1" id="qq">' + inline(q.question) + '</legend>' + m.order[m.step].map(function (k) {
            return '<label class="opt"><input type="radio" name="qc" value="' + k + '"' + (sel === k ? ' checked' : '') + '><span>' + esc(q[LT[k]]) + '</span></label>';
          }).join('') + '</fieldset><div class="qnav">' + (m.step ? '<button type="button" class="btn sec" id="qprev">← Précédent</button>' : '<span></span>') +
          '<button type="button" class="btn" id="qnext"' + (sel == null ? ' disabled' : '') + '>' + (m.step === qs.length - 1 ? 'Voir mon résultat' : 'Suivant →') + '</button></div>';
        var nx = box.querySelector('#qnext');
        box.querySelectorAll('input').forEach(function (r) { r.addEventListener('change', function () { m.ans[m.step] = +r.value; nx.disabled = false; }); });
        nx.addEventListener('click', function () { m.step++; draw(true); });
        var pv = box.querySelector('#qprev'); if (pv) pv.addEventListener('click', function () { m.step--; draw(true); });
        if (focus) box.querySelector('#qq').focus({ preventScroll: true });
      }
      function result(focus) {
        var c = profs.map(function () { return 0; }), win = [];
        m.ans.forEach(function (k) { if (k != null && c[k] != null) c[k]++; });
        var mx = Math.max.apply(null, c);
        c.forEach(function (v, k) { if (v === mx) win.push(k); });
        box.innerHTML = '<h3 class="qres" tabindex="-1" id="qq">' + (win.length > 1 ? 'Tu te reconnais dans plusieurs profils' : 'Ton résultat') + '</h3>' +
          win.map(function (k) { return '<div class="more-card"><h3>' + esc(profs[k].name || 'Profil ' + String.fromCharCode(65 + k)) + '</h3>' + rich(profs[k].feedback) + '</div>'; }).join('') +
          '<button type="button" class="btn sec" id="qredo">Refaire le questionnaire</button>';
        box.querySelector('#qredo').addEventListener('click', function () { delete mem[key(s)]; I.qcm(el, s); box.querySelector('#qq').focus({ preventScroll: true }); });
        if (focus) box.querySelector('#qq').focus({ preventScroll: true });
      }
      draw(false);
    },
    menu: function (el) {
      el.querySelectorAll('.chap').forEach(function (b) {
        b.addEventListener('click', function () { go(first[+b.dataset.c], true); });
      });
    },
    moins: function (el) {
      el.querySelectorAll('.acc-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          var open = b.getAttribute('aria-expanded') === 'true';
          b.setAttribute('aria-expanded', !open);
          el.querySelector('#' + b.getAttribute('aria-controls')).hidden = open;
        });
      });
    }
  };

  /* ---------- Cadre : barre, bandeau, menu du chapitre, navigation ---------- */
  root.innerHTML =
    '<header class="fs-top" id="fs-top" hidden><button type="button" class="fs-back" id="fs-back"><span aria-hidden="true">←</span> Retour au menu de la fiche</button><span class="fs-count" id="fs-count" aria-hidden="true"></span>' +
    '<button type="button" class="fs-menu-btn" id="fs-menu-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="fs-menu" aria-label="Menu : écrans du chapitre"><i></i><i></i><i></i></button></header>' +
    '<div class="fs-band" id="fs-band" hidden>' + esc(ficheName) + '</div>' +
    '<div class="fs-bar" id="fs-barwrap" aria-hidden="true" hidden><span id="fs-prog"></span></div>' +
    '<main class="fs-stage" id="fs-stage" tabindex="0" aria-label="Contenu de la fiche"></main>' +
    '<nav class="fs-nav" aria-label="Navigation entre les écrans"><button type="button" class="btn sec" id="fs-prev">← Précédent</button><button type="button" class="btn" id="fs-next">Continuer →</button></nav>' +
    '<div class="sr-only" id="fs-live" aria-live="polite" role="status"></div>' +
    '<div class="fs-menu" id="fs-menu" role="dialog" aria-modal="true" aria-labelledby="fs-menu-t" hidden><div class="fs-menu-panel">' +
    '<div class="fs-menu-head"><h2 id="fs-menu-t">Écrans du chapitre</h2><button type="button" class="fs-close" id="fs-close" aria-label="Fermer le menu">×</button></div>' +
    '<ul class="fs-menu-list" id="fs-menu-list"></ul></div></div>';

  var stage = root.querySelector('#fs-stage'), prev = root.querySelector('#fs-prev'), next = root.querySelector('#fs-next');
  var menu = root.querySelector('#fs-menu'), menuBtn = root.querySelector('#fs-menu-btn'), top = root.querySelector('#fs-top');
  var band = root.querySelector('#fs-band'), barwrap = root.querySelector('#fs-barwrap'), live = root.querySelector('#fs-live');
  var outside = [top, band, barwrap, stage, root.querySelector('.fs-nav')];

  function chLen(ci) { return (chapters[ci].screens || []).length; }
  // Écrans voisins : on circule dans le chapitre ; au bout, retour au menu de la fiche
  function nextIdx() {
    var P = pages[cur];
    if (P.t === 'cover') return 1;
    if (P.t === 'menu') return -1;
    return P.si < chLen(P.ci) - 1 ? cur + 1 : 1;
  }
  function prevIdx() {
    var P = pages[cur];
    if (P.t === 'cover') return -1;
    if (P.t === 'menu') return 0;
    return P.si > 0 ? cur - 1 : 1;
  }
  function buildMenuList(ci) {
    var c = chapters[ci];
    root.querySelector('#fs-menu-t').textContent = plain(c.title) || 'Écrans du chapitre';
    root.querySelector('#fs-menu-list').innerHTML = (c.screens || []).map(function (x, si) {
      return '<li><button type="button" data-i="' + (first[ci] + si) + '"><span class="n" aria-hidden="true">' + (si + 1) + '</span><span>' + esc(plain(x.title) || LABELS[x.type] || 'Écran ' + (si + 1)) + '</span></button></li>';
    }).join('');
  }

  function render(dir, focus) {
    var P = pages[cur], s = P.s, type = P.t === 'screen' ? s.type : P.t, inChap = P.t === 'screen';
    var cls = 'fs-screen type-' + type + (!reduce && dir ? ' enter-' + dir : '');
    stage.innerHTML = '<section class="' + cls + '" aria-labelledby="fs-h">' + (R[type] ? R[type](s) : '') + '</section>';
    var sec = stage.firstChild;
    if (I[type]) I[type](sec, s);
    stage.scrollTo(0, 0);
    top.hidden = !inChap; barwrap.hidden = !inChap; band.hidden = P.t === 'cover' || !ficheName;
    if (inChap) {
      var n = chLen(P.ci);
      root.querySelector('#fs-count').textContent = (P.si + 1) + ' / ' + n;
      root.querySelector('#fs-prog').style.width = ((P.si + 1) / n * 100) + '%';
      buildMenuList(P.ci);
      root.querySelectorAll('#fs-menu-list button').forEach(function (b) {
        if (+b.dataset.i === cur) b.setAttribute('aria-current', 'true');
      });
    }
    var pi = prevIdx(), ni = nextIdx();
    prev.hidden = pi < 0; next.hidden = ni < 0;
    var last = inChap && P.si === chLen(P.ci) - 1;
    next.textContent = last ? 'Terminer' : 'Continuer →';
    if (last) next.setAttribute('aria-label', 'Terminer et retourner au menu de la fiche'); else next.removeAttribute('aria-label');
    if (focus) {
      var h = stage.querySelector('#fs-h');
      if (h) h.focus({ preventScroll: true });
      var msg = P.t === 'cover' ? 'Couverture : ' + plain(s.title) : P.t === 'menu' ? 'Menu de la fiche : ' + plain(s.title) :
        'Écran ' + (P.si + 1) + ' sur ' + chLen(P.ci) + ' du chapitre « ' + plain(chapters[P.ci].title) + ' » : ' + (plain(s.title) || LABELS[s.type]);
      live.textContent = '';
      setTimeout(function () { live.textContent = msg; }, 50);
    }
  }
  function go(n, focus) {
    if (n == null || n < 0 || n >= total || n === cur) return;
    var dir = n > cur ? 'next' : 'prev';
    cur = n; render(dir, focus !== false);
  }
  function goNext() { go(nextIdx()); }
  function goPrev() { go(prevIdx()); }

  prev.addEventListener('click', goPrev);
  next.addEventListener('click', goNext);
  root.querySelector('#fs-back').addEventListener('click', function () { go(1); });

  document.addEventListener('keydown', function (e) {
    if (!menu.hidden) {
      if (e.key === 'Escape') closeMenu();
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.target.closest && e.target.closest('input,select,textarea,[role=tablist],.carousel,.swipe')) return;
    if (e.key === 'ArrowRight') goNext(); else goPrev();
  });

  var sx = 0, sy = 0, swipe = true;
  stage.addEventListener('touchstart', function (e) {
    var t = e.touches[0]; sx = t.clientX; sy = t.clientY;
    swipe = !(e.target.closest && e.target.closest('.tablist,.carousel,.swipe'));
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (!swipe) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) { if (dx < 0) goNext(); else goPrev(); }
  }, { passive: true });

  function openMenu() {
    menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true');
    outside.forEach(function (n) { n.inert = true; });
    var cb = menu.querySelector('[aria-current]') || menu.querySelector('#fs-close');
    cb.focus({ preventScroll: true });
  }
  function closeMenu(noFocus) {
    menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false');
    outside.forEach(function (n) { n.inert = false; });
    if (!noFocus) menuBtn.focus({ preventScroll: true });
  }
  menuBtn.addEventListener('click', openMenu);
  root.querySelector('#fs-close').addEventListener('click', function () { closeMenu(); });
  menu.addEventListener('click', function (e) { if (e.target === menu) closeMenu(); });
  root.querySelector('#fs-menu-list').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var n = +b.dataset.i;
    closeMenu(true);
    var dir = n > cur ? 'next' : 'prev';
    if (n !== cur) { cur = n; render(dir, true); } else render(null, true);
  });
  // Piège à focus dans le menu
  menu.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = [].slice.call(menu.querySelectorAll('button')), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  render(null, false);
})();
