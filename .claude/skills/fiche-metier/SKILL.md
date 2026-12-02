---
name: fiche-metier
description: Produit le fichier projet JSON (format version 3) de l'éditeur de fiches métiers multimodales Fibre Sociale, à rouvrir avec « Ouvrir… » dans l'éditeur puis à exporter pour Wix. À utiliser dès que l'utilisateur parle de fiche métier, fiche Fibre Sociale, éditeur de fiches, écrans, chapitres, couverture, quiz, swipe, frise, onglets, cartes mémo, ou veut transformer un document, une interview, une fiche ROME/ONISEP ou des notes en fiche interactive sur un métier du travail social (EJE, AS, ES, ME, CESF, ASS…), même sans prononcer le mot « JSON ».
---

# Skill fiche-metier — produire le JSON d'une fiche Fibre Sociale

Cette skill transforme un métier et des sources (notes, documents, interviews) en **fichier projet `.json`** que la personne ouvre dans l'éditeur (`index.html`, bouton « Ouvrir… »), relit, complète avec ses images, puis exporte. Le script `scripts/fiche.mjs` ajoute les identifiants et valeurs par défaut et **vérifie** le fichier : n'écris donc que le contenu, pas la plomberie.

## Déroulé

1. **Cadrer** (poser les questions manquantes en une seule fois, sans bloquer si on peut avancer) : métier ; sources fournies ; public (collégien·nes, lycéen·nes, adultes en reconversion) ; tutoiement ou vouvoiement (tutoiement par défaut) ; images, vidéos, témoignages réellement disponibles (adresses https des médias Wix, code d'intégration vidéo) ; nombre d'écrans souhaité.
2. **Lire** `references/redaction.md` (ton, plan type, règles) puis, pour choisir et écrire les écrans, `references/ecrans.md` (JSON minimal de chacun des 17 types).
3. **Proposer le plan** en quelques lignes (chapitres → écrans avec leur type) et le faire valider s'il y a un doute ; sinon enchaîner. Défaut : 3 chapitres, 8 à 14 écrans, au moins deux interactions (quiz, swipe, coche, qcm, accordéon…).
4. **Rédiger le brouillon minimal** dans `fiches-projets/<metier>-brouillon.json` (dossier à la racine du dépôt, ignoré par git : les vraies fiches ne vont pas dans le dépôt public).

   ```json
   { "meta": { "name": "Éducateur·rice de jeunes enfants" },
     "cover": { "kicker": "…", "title": "…<mark>mot</mark>", "tagline": "…", "tag1": "…", "tag2": "…", "tag3": "…" },
     "chapters": [ { "title": "…", "subtitle": "…", "screens": [ { "type": "textimage", "title": "…", "text": "…" } ] } ] }
   ```
5. **Compléter et vérifier** (depuis la racine du dépôt) :
   ```bash
   node .claude/skills/fiche-metier/scripts/fiche.mjs completer fiches-projets/<metier>-brouillon.json fiches-projets/<metier>.json
   ```
   Corriger le brouillon tant qu'il reste des erreurs (le fichier n'est pas écrit en cas d'erreur ; `--forcer` seulement si l'utilisateur le demande). Options : `--conseils` (longueurs conseillées), `verifier <fichier>`, `resume <fichier>` (plan avec nombre de mots).
6. **Livrer** : donner le chemin du fichier, le plan en quelques lignes, puis la liste **« À vérifier / à fournir »** (faits non sourcés, témoignages, images, vidéos, droits à l'image). Expliquer : éditeur → « Ouvrir… » → relire → « Contrôler et exporter ». Joindre le fichier à l'utilisateur (SendUserFile) si l'outil est disponible.

## Règles à ne pas oublier
- **Ne rien inventer** : faits, chiffres, diplômes, citations, noms. Sans source : formulation prudente + signalement dans « À vérifier ».
- Images : uniquement des adresses https fournies ; sinon aucune image (rien ne s'affiche). Écran `points` et `carrousel` : seulement avec images. Chaque image a un `alt` (ou `"decorative": true`). Chaque vidéo a une `transcript` ; vidéo non fournie : `url` vide.
- Texte enrichi : HTML limité (`<b> <i> <s> <mark> <span style="color:#hex"> <a href>`), jamais d'astérisques ; `<mark>` = soulignement doré, un mot par titre. Champs « brut » (étiquettes, noms d'onglets, réponses…) : texte simple.
- `quiz.correct` compte à partir de 0 ; chaque question de `qcm` a autant de réponses (`a`, `b`, …) que de profils.
- Ton : tutoiement, phrases courtes, point médian (éducateur·rice), pas d'émojis, ne pas idéaliser le métier (prévoir un accordéon « Ce qu'on dit moins »).
- Les longueurs sont des conseils : ne pas couper de force un contenu utile.
- Écrire dans `fiches-projets/` ; ne jamais committer une vraie fiche.

## Fichiers
- `scripts/fiche.mjs` : complète, vérifie, résume. `scripts/schema.mjs` : définition des champs (à tenir synchrone avec `editor/editor.js` si l'éditeur évolue).
- `references/ecrans.md` : catalogue des 17 écrans, de la couverture, de l'écran des chapitres et des chapitres.
- `references/redaction.md` : guide éditorial.
