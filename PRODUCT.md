# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Application statique : HTML, CSS et JavaScript sans framework ni serveur (`index.html`, `editor/`, `runtime/`), publiée avec GitHub Pages. Décision déjà prise dans CLAUDE.md : ne pas introduire de framework.

## Users

Rédacteurs de fiches : formateurs et formatrices des EFTS (APRADIS, CRFPE, IRTS, OFRE…) en Hauts-de-France. Ils connaissent le travail social et la pédagogie, pas les outils de création web. Ils travaillent à leur bureau, sur ordinateur, par sessions espacées, et n'ont pas accès au site Wix. Ils transmettent un fichier ou un code à l'administrateur du site, seul à pouvoir le coller dans Wix. Les lecteurs finaux des fiches (jeunes en orientation) ne voient jamais l'éditeur.

## Product Purpose

Projet FEDER/FSE+ « Fibre Sociale » (P10 Orientation) : rendre visibles et attractifs les métiers du travail social auprès des jeunes. L'éditeur permet de composer une fiche métier en écrans successifs, de la prévisualiser en mobile et ordinateur, d'enregistrer le projet (JSON) et d'exporter un seul fichier HTML autonome. Réussite : une rédactrice sans compétence technique crée une fiche EJE complète en moins d'une heure.

## Positioning

Outil sur mesure du projet, sans compte, sans serveur, sans licence, qui produit des fiches dans la charte et accessibles, là où Rise, Genially ou Brusnika ont été écartés (licence, complexité, charte non personnalisable).

## Operating Context

Ordinateur de bureau ou portable, navigateur récent. Sauvegarde automatique dans le navigateur, fichiers projet `.json` échangés entre rédacteurs. Les rédacteurs saisissent surtout du texte, assemblent des écrans de 17 types (couverture, texte + image, quiz, cartes mémo, frise, etc.) regroupés en chapitres, et contrôlent l'aperçu avant l'export.

## Capabilities and Constraints

- Structure fixe : une couverture (obligatoire, en premier), un écran « Chapitres de la fiche métier » (obligatoire), puis des chapitres contenant des écrans.
- Plan de la fiche, formulaire par écran avec compteurs de mots et alertes, aperçu en direct mobile/ordinateur avec hauteur réglable, contrôles avant export, export en fichier HTML ou code à copier.
- Zones de texte mises en forme (barre flottante à la sélection).
- Contrainte technique : tout le DOM de l'éditeur est généré par `editor/editor.js` ; l'habillage doit rester compatible avec ce code. La fiche exportée (runtime) et sa charte ne changent pas.
- Vocabulaire : « fiche », « écran », « chapitre », « couverture », « aperçu », « export ».

## Brand Commitments

- Charte Fibre Sociale pour la fiche exportée : bleu #4e41ff, Poppins, lavande, trait de crayon doré. Inchangée.
- Pour l'éditeur lui-même, décision du 4 décembre 2026 : rester reconnaissable (le bleu Fibre Sociale reste le repère), mais changer la structure, les formes et la typographie.
- Pas d'émoji.

## Evidence on Hand

- Application en ligne : https://jeremystyns.github.io/fibresociale-fiches/
- Retour du terrain (relayé par le porteur du projet) : l'interface actuelle « emprunte trop les codes de l'IA » et a bloqué des membres du projet ; elle est jugée trop générique et trop chargée.
- Aucun test utilisateur formel ni verbatim d'origine disponible dans le dépôt.

## Product Principles

1. L'outil doit ressembler à un outil du projet, pas à un gabarit générique : une identité reconnaissable sans grammaire d'application « IA » (violet saturé, cartes très arrondies, ombres décalées, badges ronds).
2. Montrer d'abord l'essentiel : à tout moment, une seule chose à faire est évidente ; le reste est disponible mais ne crie pas.
3. Rassurer : l'auteur sait toujours où il en est dans la fiche et ce qui est enregistré.
4. Langage simple, vocabulaire du métier de formateur, pas de jargon technique.
5. Accessibilité RGAA / WCAG 2.2 AA visée, y compris pour l'éditeur.

## Accessibility & Inclusion

Navigation complète au clavier, focus visible, contrastes AA, `prefers-reduced-motion` respecté, langue `fr`.
