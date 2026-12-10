# Éditeur de fiches métiers multimodales – Fibre Sociale

Ce fichier sert de cahier des charges et de mémoire de projet pour Claude Code. Il résume les décisions prises le 2 décembre 2026 après les tests d'intégration sur un site Wix de test.

## Contexte

- Projet FEDER/FSE+ « Fibre Sociale » (P10 Orientation), inter-EFTS en Hauts-de-France. Objectif : rendre visibles et attractifs les métiers du travail social auprès des jeunes.
- Le site public fibresociale.fr est sous **Wix (éditeur Wix Harmony)**. Seul l'administrateur du site y a accès.
- Les rédacteurs des fiches (formateurs des EFTS) **n'ont pas d'accès au site**. Ils doivent produire les fiches dans un outil à part, puis transmettre un code que l'administrateur colle dans Wix.
- Outils écartés : Rise (licence, intégration, linéarité), Genially (complexe, peu responsive), Brusnika Longread Builder (projets supprimés après 72 h, charte non personnalisable, mention de l'éditeur dans l'export).

## Ce qu'on construit

Une application web **autonome** (HTML, CSS et JavaScript, sans serveur, sans compte, sans framework obligatoire) qui permet de :

1. composer une fiche métier en **écrans successifs** (format proche des « stories ») ;
2. voir un aperçu en direct, en vue mobile et en vue ordinateur ;
3. enregistrer et rouvrir le projet de fiche (fichier JSON) ;
4. exporter **un seul fichier HTML autonome**, à coller dans l'élément Wix « Intégrer un code ».

L'outil sera publié avec GitHub Pages. Les rédacteurs l'ouvrent par une simple adresse web.

## Ce que les tests Wix ont établi

- L'élément « Intégrer un code » de Wix place le code dans une **iframe dont la hauteur est fixe** : une valeur réglée à la main pour ordinateur, une autre pour mobile. La largeur suit l'écran.
- La carte interactive déjà en ligne sur fibresociale.fr fonctionne ainsi : un fichier HTML unique d'environ 150 Ko, sans script externe, dont la mise en page se réorganise selon la largeur.
- Un premier prototype en page longue (fichier `reference/fiche-eje-demo.html`) s'intègre correctement, mais crée un **double défilement** (la fiche dans la page). D'où le choix du format en écrans.
- `element.scrollIntoView()` dans l'iframe **fait défiler la page Wix parente**. Il ne faut jamais l'utiliser : faire défiler le conteneur interne avec `scrollTo`.
- Les cartes mémo en `<button>` doivent être en `display:block; width:100%`, sinon elles s'écrasent sur mobile.
- Taille du code collé : 22 Ko passent sans problème, 150 Ko aussi (carte). **Limite maximale inconnue, à tester** avant d'intégrer des images en base64. Depuis l'intégration de Poppins et des logos du PDF, une fiche sans image pèse environ 155 Ko (voir « Télécharger la fiche métier »).

## Charte graphique

Source : design system « Fibre Sociale — P10 Orientation » (artifact claude.ai, fichiers `site-web.md`, `tokens.json`, `components/bundle.css`) et module « Le calendrier de l'event » de fibresociale.fr. Le site lui-même n'est pas accessible depuis les sessions Claude (domaine bloqué) : tout vient du design system.

```css
:root{
  --blue:#4e41ff;     /* bleu : texte, contours, pleins (6:1 sur blanc) */
  --blue-r:#3222ff;   /* bleu-relief : ombres pleines "relief" */
  --ink:#262535;      /* encre : texte courant */
  --muted:#69647d;    /* gris-texte */
  --lav:#e4e2ff;      /* lavande */  --lav-r:#bdb3ff; /* lavande-relief */  --line:#d9d4f5; /* filet */
  --jaune:#ffca3b; --orange:#ff9446; --jaune-pale:#ffeab6;
  --panel:linear-gradient(165deg,#fff,#efedff);   /* fond du bloc « calendrier de l'event » */
  --r-block:30px; --r-card:22px; --r-btn:16px; --r-cat:10px;
}
```

- **Polices : Poppins intégrée** (400, 600, 700, 900, sous-ensemble latin, licence OFL) en base64 dans le CSS de l'export par `node build.mjs` : fichiers dans `runtime/fonts/`, aucun appel à Google Fonts (RGPD). L'export passe d'environ 40 Ko à environ 115 Ko (150 Ko déjà testés dans Wix).
- **Titres** : Poppins 900, interlettrage −0,045 em, `--blue`. **Soulignement d'un mot** (option « Surligner » de la barre de mise en forme) : fin **trait de crayon** doré (#ffb52d, effilé aux extrémités, doublé d'une seconde passe plus claire, SVG en `background-image`), posé sous le mot comme sur « Le calendrier de l'event » de fibresociale.fr, et qui se dessine à l'apparition de l'écran.
- **Blocs** (couverture, panneaux d'onglets, citation, cartes de chapitres, quiz…) : fond dégradé blanc → #efedff, filet 1,5 px, arrondi 30 px, comme le calendrier.
- **Boutons** : « Continuer » plein bleu avec relief lavande ; « Précédent » blanc, contour bleu, relief bleu-relief. Au survol ils se soulèvent (−1 px, relief plus grand), à l'appui ils s'enfoncent. Onglets, réponses de quiz, liste à cocher, cartes de chapitres : comportement des catégories du calendrier (blanc + contour bleu, soulevés avec relief lavande au survol, pleins bleus quand choisis). Les effets de survol ne s'appliquent qu'aux appareils qui survolent (`hover:hover`).
- **Animations légères** : apparition échelonnée des éléments de chaque écran, trait crayonné qui se dessine, petit bonhomme doré fin (deux traits et un sourire, dans le style des traits autour de « RDV » sur le site) qui oscille sur la couverture, points de l'image qui pulsent, menu qui glisse, accordéon et réponses qui apparaissent. Tout est coupé par `prefers-reduced-motion`.
- Pastille jaune inclinée pour la rubrique de la couverture (comme l'étiquette « RDV »). Pas d'émoji.
- Écarts volontaires avec le site : Comic Block (police sous licence, non fournie) est remplacée par Poppins Black ; aucun texte en orange ou jaune (contraste).

## Format de la fiche exportée

- Cadre de hauteur fixe par type d'écran. Hauteurs de départ à valider en test : **ordinateur 640px, mobile 640px** (l'administrateur les règle une fois pour toutes).
- La fiche ne défile pas : on passe d'un écran à l'autre.
- **Structure** : une **couverture** (obligatoire, toujours en premier), un **écran « Chapitres de la fiche métier »** (obligatoire, juste après), puis des **chapitres** qui contiennent chacun des écrans. Les personnes circulent librement entre les chapitres, dans l'ordre de leur choix.
- **Cellule du haut** (visible seulement dans un chapitre) : à gauche le bouton « Retour au menu de la fiche » (renvoie à l'écran des chapitres), à droite le compteur « 3 / 6 » (dans le chapitre) et le **menu sandwich**, qui ne liste que les écrans du chapitre en cours. Ni menu sandwich ni cellule du haut sur la couverture et sur l'écran des chapitres.
- **Bandeau de titre** : juste sous la cellule du haut, avant la barre de progression, toujours visible, fond bleu du thème, texte blanc, titre de la fiche. Tous les écrans l'ont sauf la couverture (le titre y est déjà en grand). Le nom de la fiche n'apparaît plus dans la cellule du haut.
- Navigation : bouton « Continuer », flèches gauche et droite, glissement du doigt, touches fléchées. Dans un chapitre, le dernier écran propose un bouton court « Terminer » (retour au menu de la fiche) ; « Précédent » au premier écran ramène au menu des chapitres.
- Mise en page adaptative : sur ordinateur, média à gauche et texte à droite ; sur mobile, média en haut et texte en dessous.
- **Repli accessibilité** : si le contenu d'un écran dépasse (texte agrandi à 200 %, petit écran), l'écran défile en interne. Le contenu ne doit jamais être coupé.

## Télécharger la fiche métier (PDF)

- Bouton **« Télécharger la fiche métier »** en bas de l'écran des chapitres de la fiche exportée.
- Au clic, la fiche construit un document A4 mis en page dans la charte (Poppins, bleu, blocs lavande, surlignage doré), **sans images ni vidéos**, qui s'ouvre dans un nouvel onglet (repli : cadre caché si la fenêtre est bloquée) et lance l'impression ; le jeune choisit « Enregistrer au format PDF ». Pas de bibliothèque PDF (plus de 300 Ko) : le texte du PDF reste sélectionnable. Mise en page dans `runtime/print.css`.
- **En-tête de chaque page** : logo Fibre Sociale à gauche, titre de la fiche à sa droite. **Pied de page de chaque page** : logos obligatoires (Fibre Sociale, Union européenne « Cofinancé par l'Union européenne », Région Hauts-de-France, APRADIS, CRFPE, IRTS, OFRE) et texte réglementaire FSE+ mot pour mot (l'emblème UE est le plus grand des logos de partenaires). Logos pris sur fibresociale.fr (versions bleues du site), recadrés, ramenés à une palette de couleurs réduite et compressés en WebP sans perte dans `runtime/logos/` (intégrés par `build.mjs`).
- **Contenu repris** : couverture (rubrique, titre, accroche, étiquettes), puis chaque chapitre (sans temps de lecture) et ses écrans en texte structuré. **Non repris** : écrans vidéo, image à points, carrousel sans légende.
  - **Cartes mémo** : une ligne par carte, recto à gauche et verso à droite.
  - **Onglets** : un sous-titre (nom de l'onglet) suivi de son paragraphe.
  - **Quiz** : pour chaque question, toujours la bonne réponse et son explication ; en plus « Ta réponse » si le jeune a répondu.
  - **Tri de cartes** : si le tri est fait, le résultat (cartes gardées et écartées) et le message final ; sinon, simplement la liste des cartes proposées.
  - **Test de profil** : uniquement le résultat, et seulement s'il a été fait (sinon l'écran n'apparaît pas).
  - **Liste à cocher** : cases cochées ou non. Autres écrans : leur texte (citation, frise, accordéon, dialogue, listes, « pour aller plus loin » avec adresses en clair, pistes de réflexion avec lignes « Mes notes »).
- **Choix du jeune** (quiz, cases, tri, questionnaire) : mémorisés dans le navigateur du lecteur (localStorage, rien n'est envoyé) et retrouvés à la visite suivante.
- **Légèreté** : PDF d'environ 150 à 180 Ko (au lieu de 450 Ko) : seules les 3 graisses de Poppins sont embarquées, aucune police de secours (cases et marques dessinés en CSS, pas de symboles), surlignage en soulignement vectoriel, logos nettoyés (aplats). Pas de gros aplats de couleur (économie d'encre).
- Poids de l'export : une fiche vide pèse environ 155 Ko, fiche exemple environ 165 Ko, polices et logos compris. 150 Ko sont validés dans Wix, **au-delà à tester**.

## Chapitres (éditeur)

- Bouton « Ajouter un chapitre » sous « Ajouter un écran ». Un chapitre est un encadré distinct (bandeau bleu) dans lequel on ajoute ou glisse des écrans ; déplacer ou dupliquer ou supprimer un chapitre déplace, duplique ou supprime tout son contenu. Les flèches ↑ ↓ des écrans peuvent aussi les faire passer d'un chapitre à l'autre.
- Chaque chapitre peut être réduit ou déplié (bouton dans son bandeau, plus « Tout réduire / Tout déplier ») pour alléger la vue ; l'état est mémorisé dans le navigateur et n'entre pas dans la fiche. Un chapitre réduit regroupe les alertes de ses écrans sur son bandeau.
- Aucune image par défaut : sans image, rien n'est affiché (cartes de chapitres, couverture, écrans).
- Options d'un chapitre : titre, sous-titre, illustration (décorative), temps de lecture estimé (une suggestion est calculée d'après le texte).
- La couverture n'est plus dans la liste des écrans à ajouter : elle existe toujours et ne peut être ni supprimée ni déplacée. Un chapitre vide n'apparaît pas dans le menu de la fiche.
- Format du fichier projet : version 2 (`cover`, `intro`, `chapters[].screens[]`). Les fichiers version 1 (liste plate d'écrans) sont migrés à l'ouverture : la couverture est extraite et les autres écrans vont dans « Chapitre 1 ».

## Écrans types (version 1)

Seules la couverture et l'écran des chapitres sont obligatoires ; aucun autre type d'écran ne l'est. Les limites de mots sont des repères : le compteur « 59 / 30 mots » reste affiché, sans message d'avertissement ni alerte à l'export (décision du 10 décembre 2026 : c'est à l'auteur de juger).

| Écran | Champs | Limites indicatives |
|---|---|---|
| Couverture | intitulé du métier, accroche, 3 étiquettes (niveau, durée, public), image | accroche ≤ 25 mots |
| Texte + image | titre, texte, image, encadré « À retenir » facultatif | texte ≤ 60 mots |
| Liste à puces | titre, introduction, 1 à 10 éléments (puces ou numérotée), image facultative | ≤ 25 mots par élément |
| Citation | titre facultatif, extrait de témoignage, prénom, fonction, portrait facultatif | citation ≤ 60 mots |
| Vidéo (tout type) | titre, **code d'intégration** (iframe) collé depuis n'importe quelle plateforme (YouTube, Vimeo, PeerTube, Dailymotion, hébergeur propre…) ; un simple lien YouTube, Vimeo ou PeerTube reste accepté ; transcription ou résumé obligatoire | |
| Carrousel d'images | 2 à 10 images (texte alternatif, légende facultative), par ex. une courte BD | légende ≤ 30 mots |
| Cartes mémo | titre, 2 à 4 cartes (recto, verso) | verso ≤ 30 mots |
| Onglets | titre, 2 à 4 onglets (nom, texte) ; flèches discrètes si les onglets dépassent | ≤ 40 mots par onglet |
| Frise chronologique | titre, 2 à 8 étapes (repère, texte) : journée, parcours, histoire… | ≤ 15 mots par étape |
| Image à points | image, 2 à 5 points (position, texte) | ≤ 30 mots par point |
| Dialogue | deux personnages, 2 à 14 répliques en bulles | ≤ 30 mots par réplique |
| Accordéon | titre, introduction, 1 à 8 sections qui s'ouvrent (ex. « Ce qu'on dit moins ») | ≤ 40 mots par section |
| Vrai ou faux / quiz | **série de 1 à 10 questions** dans un même écran (évite de multiplier les écrans quiz) : chacune a une affirmation ou question, 2 à 4 réponses, bonne réponse, explication ; un clic sur une réponse la valide (pas de bouton « Vérifier ») ; avec plusieurs questions, passage à la suivante par un bouton puis score final. Anciens fichiers (une question dans l'écran) migrés en `questions[]` | explication ≤ 40 mots |
| Questionnaire (profils) | 2 à 12 questions, 2 profils par défaut (4 maximum) ; chaque profil ajouté ou retiré ajoute ou retire automatiquement une réponse dans toutes les questions (seul le dernier profil est supprimable) ; réponses mélangées pour le jeune ; **un clic sur une réponse la valide et passe à la question suivante** (pas de bouton « Suivant » ni « Valider », seulement un lien discret « Revenir à la question précédente ») ; retour du profil majoritaire (ex æquo : plusieurs retours) | retour ≤ 60 mots |
| Liste à cocher | consigne, 2 à 12 propositions, sans encadré ni bouton ; les cases cochées sont enregistrées automatiquement dans le navigateur du lecteur (localStorage, rien n'est envoyé) | ≤ 15 mots par proposition |
| Cartes à trier (swipe) | titre, description, 3 à 12 cartes, intitulés des deux boutons : celui de gauche « je garde » puis celui de droite « je ne garde pas » (glisser à gauche = garder, à droite = écarter ; boutons et flèches clavier en alternative). À la fin : liste des cartes gardées (bandeaux horizontaux fins), puis feedback : au moins une carte gardée = message positif, aucune = message de réorientation (exploration d'autres métiers, « une qualité peut s'acquérir ») | ≤ 20 mots par carte, messages ≤ 60 mots |
| Pistes de réflexion | question de réflexion, pistes, sans réponse attendue | |
| Pour aller plus loin | formation, lien Parcoursup, contacts, ateliers et immersions Fibre Sociale | |

Identifiants internes conservés pour la compatibilité des fichiers projet : `journee` (frise chronologique), `moins` (accordéon), `etoi` (pistes de réflexion).

## Fonctions de l'éditeur (version 1)

- Ajouter, supprimer, dupliquer et réordonner des écrans.
- Formulaire par écran avec compteur de mots et alertes.
- **Zones de texte mises en forme** : on sélectionne une partie du texte et une barre flottante propose gras, italique, barré, surlignage (trait de crayon doré), couleur (palette du thème : bleu, encre, rouge, vert, brun, gris ; jamais de jaune ni d'orange en texte) et lien (https, mailto, tel). Aucun symbole à saisir (plus de `*mot*` ni de `**gras**`). Raccourcis Ctrl+B, Ctrl+I, Ctrl+K ; la barre est atteignable au clavier (Alt+F10). Le collage ne garde que le texte brut. Les libellés courts (étiquettes, noms d'onglets, boutons, adresses, réponses de quiz…) restent en texte simple.
- **Format du texte enrichi** : les champs enrichis sont enregistrés comme un HTML limité (`<b> <i> <s> <mark> <span style="color:#hex"> <a href>`), un paragraphe par ligne ; le runtime le reconstruit à partir d'une liste blanche (aucune autre balise ni attribut ne passe). Fichiers projet en version 3 (`meta.rich`) ; les anciens fichiers sont migrés à l'ouverture (`*mot*` devient un surlignage, `**mot**` du gras).
- Aperçu en direct avec bascule mobile / ordinateur. La hauteur de l'aperçu se règle directement sur la ligne sous l'aperçu (« Mobile : 375 × 640 px », le nombre est modifiable ; une valeur pour chaque vue, enregistrée avec le projet).
- Sauvegarde automatique dans le navigateur, plus enregistrement et ouverture d'un fichier projet `.json`.
- Contrôles puis deux options d'export, sans consignes de publication : télécharger le fichier HTML, ou copier le code HTML complet (à coller dans l'élément Wix « Intégrer un code »). Pas de boutons « Exemple » ni « Réglages » dans l'éditeur.
- Contrôles avant export : texte alternatif présent pour chaque image, résumé ou transcription pour chaque vidéo, champs vides signalés (pas d'avertissement sur la longueur d'un écran : c'est à l'auteur de juger). Chaque alerte de la liste des écrans a une infobulle (au survol ou au focus) qui en donne le détail.

## Accessibilité (RGAA / WCAG 2.2 AA visé)

- Navigation complète au clavier, focus visible, ordre logique.
- Changement d'écran annoncé (`aria-live`) et focus placé sur le titre de l'écran.
- Onglets, accordéons et menu avec les rôles et attributs ARIA adaptés.
- Contraste vérifié (attention au texte blanc sur fond coloré).
- `prefers-reduced-motion` respecté : pas d'animation de glissement si l'utilisateur l'a désactivée.
- Langue `fr`, langage simple, pas de jargon institutionnel.

## Médias

- Images : téléversées dans les médias du site Wix par l'administrateur, et appelées par leur adresse. Base64 seulement pour de petites illustrations, après test de la limite de taille.
- Vidéos : lecteur externe intégré à partir du **code d'intégration** collé par l'auteur. Seuls l'adresse https du lecteur, la taille (pour le format, y compris vertical) et le titre sont retenus ; le lecteur est reconstruit avec un `sandbox` (sans navigation de la page) et un `referrerpolicy` ; YouTube est passé en version sans cookies (youtube-nocookie.com). Un lien « Si la vidéo ne s'affiche pas, l'ouvrir dans un nouvel onglet » est affiché sous le lecteur. Erreur YouTube « Erreur de configuration du lecteur » (153) : la page qui intègre n'a pas d'adresse web (fichier ouvert en local) ; elle n'apparaît pas une fois la fiche en ligne. Le plein écran peut être bloqué par l'iframe Wix : à tester.
- Droits : chaque témoignage filmé doit avoir une autorisation de droit à l'image et à la voix signée. L'outil peut afficher un rappel, il ne stocke aucune autorisation.

## Hors périmètre de la version 1

- Export SCORM (prévu plus tard, pour Moodle).
- Statistiques d'usage.
- Édition à plusieurs en temps réel (on s'échange les fichiers projet).

## Organisation du dépôt proposée

```
/index.html            l'éditeur (publié par GitHub Pages)
/runtime/              gabarit de la fiche exportée (HTML, CSS, JS)
/examples/fiche-eje.json   fiche exemple
/reference/fiche-eje-demo.html   premier prototype en page longue (test Wix du 2/12/2026)
/docs/guide-redacteur.md         mode d'emploi pour les rédacteurs
/docs/guide-administrateur.md    réglages Wix (hauteurs, titre d'accessibilité)
```

Les fichiers projet des vraies fiches ne vont **pas** dans le dépôt public : ils restent dans l'espace partagé du projet, tant que les contenus et les droits ne sont pas validés.

## Critères de recette du prototype

1. Une rédactrice sans compétence technique crée la fiche EJE complète en moins d'une heure.
2. Le fichier exporté, collé dans Wix, s'affiche sans coupure ni double défilement à 375px et à 1280px de large.
3. Toutes les interactions fonctionnent au doigt, à la souris et au clavier.
4. Un clic dans le menu ou sur « Continuer » ne fait jamais bouger la page Wix autour.
5. Le projet enregistré se rouvre à l'identique dans un autre navigateur.

## Skill « fiche-metier »

- `.claude/skills/fiche-metier/` : skill Claude Code qui produit le fichier projet JSON (version 3) d'une fiche à partir de sources. `SKILL.md` (déroulé), `references/ecrans.md` (catalogue des 17 écrans), `references/redaction.md` (guide éditorial), `scripts/fiche.mjs` (`completer`, `verifier`, `resume`) et `scripts/schema.mjs` (champs ; à garder synchrone avec `editor/editor.js`).
- Les fiches produites vont dans `fiches-projets/` (ignoré par git : pas de vraie fiche dans le dépôt public).
