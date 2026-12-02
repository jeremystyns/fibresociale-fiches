/* Fibre Sociale – moteur de la fiche exportée. Aucune dépendance, aucun appel réseau (hors lecteur vidéo choisi).
   Règle importante : ne jamais utiliser scrollIntoView (il ferait défiler la page Wix parente) ; on utilise scrollTo sur le conteneur interne. */
(function () {
  'use strict';

  var LABELS = {
    cover: 'Couverture', textimage: 'Texte et image', video: 'Vidéo', cartes: 'Cartes mémo',
    onglets: 'Lieux d’exercice', journee: 'Journée type', points: 'Image à points',
    quiz: 'Vrai ou faux', moins: 'Ce qu’on dit moins', etoi: 'Et toi ?', plus: 'Pour aller plus loin'
  };

  /* ---------- Utilitaires ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
  // Titre : *mot* = soulignement jaune façon feutre
  function title(s) { return esc(s).replace(/\*(.+?)\*/g, '<span class="mark">$1</span>'); }
  function plain(s) { return String(s || '').replace(/\*+/g, ''); }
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

  window.FSRuntime = { embedUrl: embedUrl, labels: LABELS };

  var dataEl = document.getElementById('fiche-data');
  var root = document.getElementById('fs');
  if (!dataEl || !root) return;

  var data;
  try { data = JSON.parse(dataEl.textContent); } catch (e) { root.textContent = 'Fiche illisible.'; return; }
  var screens = data.screens || [];
  var meta = data.meta || {};
  var cur = Math.min(Math.max(parseInt(window.FS_START, 10) || 0, 0), Math.max(screens.length - 1, 0));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Rendu des écrans ---------- */
  function head(s) { return '<h2 class="fs-h" id="fs-h" tabindex="-1">' + title(s.title) + '</h2>'; }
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
      var e = embedUrl(s.url), box;
      if (e) box = '<div class="video"><iframe src="' + esc(e.src) + '" title="' + esc('Vidéo ' + e.kind + ' : ' + plain(s.title)) + '" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
      else box = '<div class="video ph" role="img" aria-label="Vidéo à venir"><div><span aria-hidden="true">▶</span>Vidéo à venir</div></div>';
      return '<div class="vid">' + head(s) + box +
        (s.transcript ? '<details class="tr"><summary>Lire la transcription ou le résumé</summary><div class="in">' + rich(s.transcript) + '</div></details>' : '') + '</div>';
    },
    cartes: function (s) {
      return head(s) + '<p class="hint">Touche une carte pour la retourner.</p><div class="cards">' + items(s).map(function (c) {
        return '<button type="button" class="card" aria-pressed="false"><span class="card-in">' +
          '<span class="face front"><span class="ft">' + inline(c.front) + '</span><small>Touche pour voir</small></span>' +
          '<span class="face back" aria-hidden="true">' + inline(c.back) + '</span></span></button>';
      }).join('') + '</div>';
    },
    onglets: function (s) {
      var it = items(s);
      return head(s) + '<div class="tabs"><div class="tablist" role="tablist" aria-label="' + esc(plain(s.title)) + '">' + it.map(function (t, i) {
        return '<button type="button" class="tab" role="tab" id="tab' + i + '" aria-selected="' + (i === 0) + '" aria-controls="pan' + i + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + esc(t.name) + '</button>';
      }).join('') + '</div>' + it.map(function (t, i) {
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
      var tabs = [].slice.call(el.querySelectorAll('[role=tab]'));
      function sel(t, focus) {
        tabs.forEach(function (x) {
          var on = x === t;
          x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
          el.querySelector('#' + x.getAttribute('aria-controls')).hidden = !on;
        });
        if (focus) t.focus({ preventScroll: true });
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
        fb.textContent = (good ? 'Bien vu ! ' : 'Pas tout à fait. La bonne réponse est : « ' + (s.answers[+s.correct || 0] || '') + ' ». ') + (s.explanation || '');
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

  /* ---------- Cadre : barre, menu, navigation ---------- */
  var total = screens.length;
  root.innerHTML =
    '<header class="fs-top"><div class="fs-name">' + esc(meta.name || '') + '</div><span class="fs-count" id="fs-count" aria-hidden="true"></span>' +
    '<button type="button" class="fs-menu-btn" id="fs-menu-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="fs-menu" aria-label="Menu : liste des écrans"><i></i><i></i><i></i></button></header>' +
    '<div class="fs-bar" aria-hidden="true"><span id="fs-prog"></span></div>' +
    '<main class="fs-stage" id="fs-stage" tabindex="0" aria-label="Contenu de la fiche"></main>' +
    '<nav class="fs-nav" aria-label="Navigation entre les écrans"><button type="button" class="btn sec" id="fs-prev">← Précédent</button><button type="button" class="btn" id="fs-next">Continuer →</button></nav>' +
    '<div class="sr-only" id="fs-live" aria-live="polite" role="status"></div>' +
    '<div class="fs-menu" id="fs-menu" role="dialog" aria-modal="true" aria-labelledby="fs-menu-t" hidden><div class="fs-menu-panel">' +
    '<div class="fs-menu-head"><h2 id="fs-menu-t">Tous les écrans</h2><button type="button" class="fs-close" id="fs-close" aria-label="Fermer le menu">×</button></div>' +
    '<ul class="fs-menu-list" id="fs-menu-list">' + screens.map(function (s, i) {
      return '<li><button type="button" data-i="' + i + '"><span class="n" aria-hidden="true">' + (i + 1) + '</span><span>' + esc(plain(s.title) || LABELS[s.type] || 'Écran ' + (i + 1)) + '</span></button></li>';
    }).join('') + '</ul></div></div>';

  var stage = root.querySelector('#fs-stage'), prev = root.querySelector('#fs-prev'), next = root.querySelector('#fs-next');
  var menu = root.querySelector('#fs-menu'), menuBtn = root.querySelector('#fs-menu-btn');
  var live = root.querySelector('#fs-live');
  var outside = [root.querySelector('.fs-top'), root.querySelector('.fs-bar'), stage, root.querySelector('.fs-nav')];

  function render(dir, focus) {
    var s = screens[cur];
    if (!s) { stage.innerHTML = '<div class="fs-screen"><p>Cette fiche est vide.</p></div>'; return; }
    var cls = 'fs-screen type-' + s.type + (!reduce && dir ? ' enter-' + dir : '');
    stage.innerHTML = '<section class="' + cls + '" aria-labelledby="fs-h">' + (R[s.type] ? R[s.type](s) : '') + '</section>';
    var sec = stage.firstChild;
    if (I[s.type]) I[s.type](sec, s);
    stage.scrollTo(0, 0);
    root.querySelector('#fs-count').textContent = (cur + 1) + ' / ' + total;
    root.querySelector('#fs-prog').style.width = ((cur + 1) / total * 100) + '%';
    prev.disabled = cur === 0;
    next.textContent = cur === total - 1 ? 'Revenir au début' : 'Continuer →';
    root.querySelectorAll('#fs-menu-list button').forEach(function (b) {
      if (+b.dataset.i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    if (focus) {
      var h = stage.querySelector('#fs-h');
      if (h) h.focus({ preventScroll: true });
      live.textContent = '';
      setTimeout(function () { live.textContent = 'Écran ' + (cur + 1) + ' sur ' + total + ' : ' + plain(s.title); }, 50);
    }
  }
  function go(n, focus) {
    if (n < 0 || n >= total || n === cur) return;
    var dir = n > cur ? 'next' : 'prev';
    cur = n; render(dir, focus !== false);
  }

  prev.addEventListener('click', function () { go(cur - 1); });
  next.addEventListener('click', function () { cur === total - 1 ? go(0) : go(cur + 1); });

  document.addEventListener('keydown', function (e) {
    if (!menu.hidden) {
      if (e.key === 'Escape') closeMenu();
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.target.closest && e.target.closest('input,select,textarea,[role=tablist]')) return;
    go(cur + (e.key === 'ArrowRight' ? 1 : -1));
  });

  var sx = 0, sy = 0, swipe = true;
  stage.addEventListener('touchstart', function (e) {
    var t = e.touches[0]; sx = t.clientX; sy = t.clientY;
    swipe = !(e.target.closest && e.target.closest('.tablist'));
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (!swipe) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(cur + (dx < 0 ? 1 : -1));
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
