# Éditeur de fiches métiers – Fibre Sociale

Application web autonome (HTML, CSS, JavaScript ; sans serveur, sans compte, sans framework) pour composer une fiche métier en écrans successifs, la prévisualiser, puis l'exporter en **un seul fichier HTML** à coller dans l'élément Wix « Intégrer un code ».

Le cahier des charges complet est dans [`CLAUDE.md`](CLAUDE.md).

## Utiliser l'éditeur

- En ligne : publié avec GitHub Pages (Réglages du dépôt → Pages → branche `main`, dossier `/ (root)`).
- En local : ouvrir `index.html` dans le navigateur (aucune installation).

Guides : [rédacteurs](docs/guide-redacteur.md) · [administrateur du site](docs/guide-administrateur.md).

## Organisation

| Chemin | Rôle |
|---|---|
| `index.html`, `editor/` | l'éditeur (formulaires, aperçu, contrôles, export) |
| `runtime/runtime.{css,js}`, `runtime/template.html` | gabarit de la fiche exportée (sources lisibles) |
| `runtime/print.css`, `runtime/logos/` | mise en page du PDF « Télécharger la fiche métier » et logos (WebP), intégrés à `runtime.js` par `build.mjs` |
| `runtime/fonts/` | Poppins (woff2), intégrée en base64 à l'export par `build.mjs` |
| `runtime/bundle.js` | **généré** : gabarit + exemple regroupés pour que l'éditeur marche sans serveur |
| `examples/fiche-eje.json` | fiche exemple (EJE) |
| `reference/fiche-eje-demo.html` | premier prototype en page longue (test Wix du 2/12/2026) |
| `build.mjs` | génère `runtime/bundle.js` |

## Développer

Après toute modification de `runtime/*` ou de `examples/fiche-eje.json` :

```bash
node build.mjs
```

et commiter `runtime/bundle.js`. Règles à ne pas enfreindre dans `runtime/` : jamais `scrollIntoView` (il ferait défiler la page Wix) ; cartes mémo en `display:block; width:100%` ; aucune ressource externe (hors lecteur vidéo).

Les fichiers projet des vraies fiches (`.json`) ne vont pas dans ce dépôt public.

## Skill d'aide à la rédaction

Dans Claude Code, la skill `fiche-metier` (dossier `.claude/skills/fiche-metier/`) génère le fichier projet JSON d'une fiche, à rouvrir avec « Ouvrir… » dans l'éditeur. Pour l'utiliser dans tous vos projets, copiez ce dossier dans `~/.claude/skills/`.
