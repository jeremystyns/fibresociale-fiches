# Guide de l'administrateur du site (Wix)

Pour chaque fiche reçue (fichier `fiche-….html`) :

1. Dans l'éditeur Wix Harmony, ajoute un élément **« Intégrer un code »** (code HTML) à l'emplacement voulu.
2. Ouvre le fichier HTML dans un éditeur de texte, copie **tout** son contenu et colle-le dans l'élément. (L'éditeur propose aussi « Copier le code ».)
3. **Hauteur fixe** : l'élément a une hauteur réglée à la main, une valeur pour ordinateur et une pour mobile. Valeurs de départ : **640 px** dans les deux cas (à valider en test, à régler dans l'élément Wix). La fiche ne défile pas dans la page : elle passe d'un écran à l'autre, et défile seulement à l'intérieur de son cadre si un contenu est long (texte agrandi, petit écran).
4. **Titre d'accessibilité** : renseigne le champ « Titre » de l'élément, lu par les lecteurs d'écran (par exemple « Fiche métier : éducateur·rice de jeunes enfants »).
5. Largeur : laisse le cadre à la largeur de la colonne. La fiche se réorganise (média à gauche / texte à droite sur ordinateur, média en haut sur mobile).
6. Vérifie à 375 px et à 1280 px : pas de coupure, pas de double défilement. Un clic sur le menu ou sur « Continuer » ne doit jamais faire bouger la page autour.

## À tester (inconnues du projet)
- Taille maximale du code collé : 22 Ko et 150 Ko passent. Une fiche sans image pèse environ 155 Ko (la police Poppins et les logos du PDF sont intégrés au fichier) : à valider au collage dans Wix. Au-delà, notamment avec des images intégrées, à tester.
- Plein écran des vidéos dans l'iframe Wix.

## Images
Téléverse les images dans les médias du site et transmets leur adresse (https://…) au rédacteur.

## Bouton « Télécharger la fiche métier »
En bas de l'écran des chapitres, il génère un PDF léger (150 à 180 Ko) des textes de la fiche et des réponses du lecteur, sans images ni vidéos : il ouvre un nouvel onglet puis la fenêtre d'impression du navigateur (« Enregistrer au format PDF »). À tester dans Wix : les fenêtres contextuelles ne doivent pas être bloquées par l'élément « Intégrer un code » (sinon un cadre caché prend le relais). Rien n'est envoyé : tout est calculé sur l'appareil du lecteur.
