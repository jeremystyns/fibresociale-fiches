# Catalogue des écrans

Les 17 types d'écrans de l'éditeur, avec leur forme JSON **minimale** : `fiche.mjs completer` ajoute les `id`, les champs vides et les valeurs par défaut. Les limites de mots sont des **conseils** (jamais bloquants).

Rappel : « riche » = HTML limité accepté (`<b>`, `<i>`, `<s>`, `<mark>`, `<span style="color:#hex">`, `<a href>`), « brut » = texte tel quel (pas de balises). Les paragraphes se séparent par `\n` ; une ligne qui commence par `- ` devient une puce.

## Tableau de choix

| Pour… | Écran (`type`) |
|---|---|
| Présenter le métier en quelques phrases, avec un encadré « À retenir » | `textimage` |
| Énumérer (missions, qualités, étapes d'accès) | `puces` |
| Donner la parole à un·e professionnel·le (extrait de témoignage) | `citation` |
| Montrer une vidéo (interview, reportage, animation) | `video` |
| Une suite d'images (courte BD, illustrations) | `carrousel` |
| Définitions, missions : idée au recto, explication au verso | `cartes` |
| Un même sujet sous 2 à 4 angles (lieux, publics, statuts) | `onglets` |
| Une journée, un parcours de formation, une évolution de carrière | `journee` (frise chronologique) |
| Une image avec des points à toucher (salle, plan, outil) | `points` — **uniquement si on a l'image** |
| Une scène imaginée entre un·e pro et une personne accompagnée | `dialogue` |
| Les réalités difficiles, les idées reçues, une FAQ | `moins` (accordéon) |
| Tester une idée reçue (vrai/faux) ou une connaissance | `quiz` |
| Un test de personnalité qui oriente vers un profil | `qcm` |
| Faire cocher des qualités / compétences | `coche` |
| Trier des qualités ou situations « ça me parle / ça ne me parle pas » | `swipe` |
| Faire réfléchir sans réponse attendue | `etoi` (pistes de réflexion) |
| Formation, Parcoursup, contacts, immersions | `plus` |

## Couverture, écran des chapitres, chapitres

```json
"cover": { "kicker": "Fiche métier · Petite enfance", "title": "Éducateur·rice de <mark>jeunes enfants</mark>",
  "tagline": "Accompagner les tout-petits… (≤ 25 mots)", "tag1": "Bac + 3", "tag2": "Diplôme d’État", "tag3": "Enfants de 0 à 7 ans" }
```
- `title` riche, obligatoire ; `kicker`, `tag1..3` bruts. Image facultative : `"image": "https://…", "alt": "…"` (ou `"decorative": true`).
- `intro` (écran des chapitres, après la couverture) : facultatif, `{ "title": "…", "intro": "Choisis le chapitre qui t’intéresse." }`. Titre par défaut : « Chapitres de la fiche métier ».
- Chapitre : `{ "title": "Découvrir le <mark>métier</mark>", "subtitle": "Ce que fait un·e EJE, avec qui et où", "readingTime": 4, "screens": [ … ] }`. `readingTime` (minutes) : calculé automatiquement s'il est absent ; `""` pour ne rien afficher. L'illustration du chapitre est facultative (`image`, toujours décorative).

## Écrans (dans `chapters[].screens[]`)

Tous ont `"type"` et `"title"` (riche, obligatoire sauf `citation`). Un mot du titre peut être mis en valeur avec `<mark>mot</mark>` (trait de crayon doré) : un mot par titre au plus.

### `textimage` — texte + image
```json
{ "type": "textimage", "title": "Le métier <mark>en bref</mark>", "text": "Phrase 1.\nParagraphe 2.\n- une puce", "retenir": "L’idée à garder." }
```
`text` riche ≤ 60 mots (obligatoire) ; `retenir` riche (encadré « À retenir », facultatif) ; image facultative (`image`, `alt`).

### `puces` — liste à puces
```json
{ "type": "puces", "title": "Les missions", "intro": "Au quotidien :", "style": "ul", "items": [ { "text": "Accompagner…" }, { "text": "Écouter…" } ] }
```
1 à 10 éléments (≤ 25 mots) ; `style` : `"ul"` (puces) ou `"ol"` (numérotée) ; image facultative.

### `citation` — extrait de témoignage
```json
{ "type": "citation", "title": "Ils en parlent", "quote": "Chaque jour est différent.", "author": "Camille", "role": "Éducatrice en crèche" }
```
`quote` ≤ 60 mots, sans guillemets (ajoutés automatiquement). **Ne jamais inventer** une citation attribuée à une vraie personne : utiliser un témoignage fourni, ou laisser un emplacement signalé à l'utilisateur.

### `video` — vidéo
```json
{ "type": "video", "title": "Rencontre avec une EJE", "url": "<iframe width=\"560\" height=\"315\" src=\"https://www.youtube.com/embed/ID\" …></iframe>", "transcript": "Résumé ou transcription." }
```
`url` = **code d'intégration complet** (`<iframe src="https://…">`, n'importe quelle plateforme) ou un lien YouTube / Vimeo / PeerTube ; vide = « Vidéo à venir ». `transcript` **obligatoire** (accessibilité). Rappeler les autorisations de droit à l'image et à la voix.

### `carrousel` — suite d'images
```json
{ "type": "carrousel", "title": "Mini BD", "items": [ { "image": "https://…", "alt": "Case 1 : …", "caption": "Texte de la case" } ] }
```
2 à 10 images ; chacune avec `image` (https) et `alt` (ou `decorative`) ; `caption` ≤ 30 mots. Seulement si les images existent.

### `cartes` — cartes mémo (à retourner)
```json
{ "type": "cartes", "title": "Ses <mark>missions</mark>", "items": [ { "front": "Accompagner l’enfant", "back": "Observer, proposer des jeux…" }, { "front": "…", "back": "…" } ] }
```
2 à 4 cartes ; `front` brut court ; `back` riche ≤ 30 mots.

### `onglets` — onglets
```json
{ "type": "onglets", "title": "Où travaille-t-on ?", "items": [ { "name": "Crèche", "text": "…" }, { "name": "PMI", "text": "…" } ] }
```
2 à 4 onglets ; `name` brut court ; `text` riche ≤ 40 mots.

### `journee` — frise chronologique
```json
{ "type": "journee", "title": "Une journée type", "items": [ { "time": "7 h 30", "text": "Accueil des enfants." }, { "time": "9 h 30", "text": "Jeu libre." } ] }
```
2 à 8 étapes ; `time` brut (heure, date, « 1re année »…) ; `text` riche ≤ 15 mots.

### `points` — image à points
```json
{ "type": "points", "title": "Dans la salle de vie", "image": "https://…", "alt": "Schéma de la salle…", "points": [ { "x": 36, "y": 13, "text": "Un coin calme…" }, { "x": 92, "y": 13, "text": "…" } ] }
```
**Image obligatoire** ; 2 à 5 points ; `x` et `y` en % de l'image (0 = gauche/haut, 100 = droite/bas) ; `text` ≤ 30 mots. Sans image disponible, utiliser `puces` ou `onglets`.

### `dialogue` — dialogue
```json
{ "type": "dialogue", "title": "Un échange", "nameA": "Éducatrice", "nameB": "Parent", "items": [ { "who": "A", "text": "Bonjour !" }, { "who": "B", "text": "Bonjour, comment va-t-il ?" } ] }
```
2 à 14 répliques ; `who` : `"A"` (gauche) ou `"B"` (droite) ; ≤ 30 mots par réplique.

### `moins` — accordéon
```json
{ "type": "moins", "title": "Ce qu’on <mark>dit moins</mark>", "intro": "Un métier passionnant, mais pas toujours facile.", "items": [ { "title": "La fatigue physique", "text": "…" } ] }
```
1 à 8 sections ; `title` brut court ; `text` riche ≤ 40 mots. Recommandé dans chaque fiche pour ne pas idéaliser le métier (non obligatoire).

### `quiz` — vrai ou faux / série de questions
```json
{ "type": "quiz", "title": "Vrai ou <mark>faux</mark> ?", "questions": [
  { "question": "« Un EJE, c’est une nounou avec un diplôme. »", "answers": ["Vrai", "Faux"], "correct": 1, "explanation": "L’EJE a un diplôme d’État de niveau bac + 3…" },
  { "question": "Un EJE travaille uniquement en crèche.", "answers": ["Vrai", "Faux"], "correct": 1, "explanation": "…" } ] }
```
1 à 10 questions **dans un seul écran** : à privilégier plutôt que plusieurs écrans quiz à la suite, qui alourdissent le menu du chapitre. Une question : elle s'affiche seule. Plusieurs : le jeune les enchaîne puis voit son score. Par question : 2 à 4 `answers` (brut) ; `correct` = **index à partir de 0** ; `explanation` ≤ 40 mots. Un clic sur une réponse la valide aussitôt (pas de bouton « Vérifier »). L'ancienne forme (`question`/`answers`/`correct` directement dans l'écran) est convertie automatiquement.

### `qcm` — questionnaire de profils
```json
{ "type": "qcm", "title": "Quel <mark>profil</mark> es-tu ?",
  "profiles": [ { "name": "Plutôt à l’écoute", "feedback": "Tu aimes comprendre…" }, { "name": "Plutôt dans l’action", "feedback": "…" } ],
  "questions": [ { "question": "Face à un conflit, tu…", "a": "écoutes chacun", "b": "proposes une solution" } ] }
```
2 à 4 `profiles` (A, B, C, D dans l'ordre) ; 2 à 12 `questions`. **Chaque question a autant de réponses que de profils** : 2 profils → `a`, `b` ; 3 profils → `a`, `b`, `c` ; 4 → `a` à `d`. La réponse `a` compte pour le profil A, etc. (les réponses sont mélangées pour le jeune ; un clic sur une réponse la valide et passe à la question suivante). Réponses brèves (≤ 20 mots). Retour de profil ≤ 60 mots, bienveillant.

### `coche` — liste à cocher
```json
{ "type": "coche", "title": "Tes <mark>qualités</mark>", "intro": "Coche celles qui te ressemblent.", "items": [ { "text": "Patience" }, { "text": "Écoute" } ] }
```
2 à 12 propositions brèves (brut, ≤ 15 mots). Les cases sont mémorisées dans le navigateur du jeune et reprises dans le PDF.

### `swipe` — cartes à trier
```json
{ "type": "swipe", "title": "Ces qualités te <mark>ressemblent-elles</mark> ?", "intro": "Glisse chaque carte : à gauche si ça te ressemble, à droite sinon.",
  "yes": "Je garde", "no": "Je ne garde pas",
  "items": [ { "text": "J’ai de la patience" }, { "text": "J’aime travailler en équipe" }, { "text": "Je sais écouter" } ],
  "resultYes": "Bonne nouvelle : …", "resultNo": "Aucune de ces qualités ne t’a parlé : …" }
```
3 à 12 cartes (brut, ≤ 20 mots) ; `yes` = bouton de gauche (« je garde »), `no` = bouton de droite ; `resultYes` s'affiche dès qu'**au moins une** carte est gardée, `resultNo` sinon (réorientation). Messages par défaut conseillés : voir `redaction.md`.

### `etoi` — pistes de réflexion
```json
{ "type": "etoi", "title": "Pistes de <mark>réflexion</mark>", "question": "Qu’est-ce qui t’attire le plus dans ce métier ?", "pistes": "Jouer avec les enfants\nSoutenir des parents\nTravailler en équipe" }
```
`pistes` : une par ligne (facultatif). Pas de réponse attendue ; dans le PDF, des lignes « Mes notes » sont ajoutées.

### `plus` — pour aller plus loin
```json
{ "type": "plus", "title": "Pour aller <mark>plus loin</mark>", "items": [
  { "title": "La formation", "text": "Diplôme d’État…" },
  { "title": "Parcoursup", "text": "Inscription via Parcoursup.", "label": "Voir Parcoursup", "url": "https://www.parcoursup.gouv.fr" } ] }
```
1 à 6 blocs ; `title`, `label` bruts ; `url` : `https://`, `mailto:` ou `tel:` (bouton affiché si `label` et `url`). Idées : La formation, Parcoursup, Contacts, Ateliers et immersions Fibre Sociale.
