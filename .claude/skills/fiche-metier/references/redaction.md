# Guide de rédaction d'une fiche métier

À lire avant d'écrire les textes. Principe directeur : la fiche donne **envie de rencontrer** un métier humain, en restant **honnête**.

## Public, ton, langue
- Public : jeunes (collège, lycée) et adultes en orientation ou reconversion. Aucune connaissance préalable du travail social.
- **Tutoiement** (comme la fiche EJE de référence : « découvre un métier plus varié qu'on ne le croit »), sauf demande contraire (le site et les documents officiels de Fibre Sociale vouvoient : demander en cas de doute).
- Phrases courtes, mots simples, pas de jargon institutionnel (« projet éducatif », « PMI », « VAE »… s'expliquent en quelques mots la première fois).
- **Écriture inclusive au point médian** : éducateur·rice, étudiant·e, professionnel·le. Mot-clé du projet : « les métiers du travail social ».
- Pas d'émojis. Humour permis dans les dialogues, pas dans les textes d'information.
- Une idée par écran ; un écran se lit en 20 à 30 secondes.

## Ne rien inventer
- Faits (durée et niveau du diplôme, lieux de formation, conditions d'accès, salaires, chiffres, noms d'établissements) : **uniquement ceux des sources fournies**. Sinon, rédiger une formulation prudente et le **signaler** dans le compte rendu (« à vérifier : durée du diplôme »).
- Citations et témoignages : jamais inventés, jamais attribués à une vraie personne sans source. Sans témoignage fourni, ne pas créer d'écran `citation`, ou le laisser vide dans le plan en le signalant.
- Images, vidéos, liens : ne mettre que ce que l'utilisateur fournit (adresses https des médias Wix, code d'intégration vidéo). Sinon : aucune image (`image` vide), vidéo « à venir ».

## Structure type (3 chapitres, adaptable)
1. **Découvrir le métier** : `textimage` (le métier en bref + « À retenir »), `video` ou `citation` si disponibles, `cartes` (les missions), `onglets` (où travaille-t-on ?).
2. **Le quotidien** : `journee` (une journée type), `dialogue` (une scène), `moins` (« Ce qu'on dit moins » : fatigue, émotions, contraintes — pour ne pas idéaliser), éventuellement `points` si on a une image.
3. **Et toi dans tout ça ?** : `quiz` (idées reçues), `swipe` ou `coche` (qualités), `qcm` (profil) si pertinent, `etoi` (pistes de réflexion), `plus` (formation, Parcoursup, immersions).
- Compter 2 à 5 écrans par chapitre, 8 à 14 écrans au total pour une première fiche. Varier les formes : pas deux écrans de texte de suite sans interaction.
- Les chapitres sont lus dans l'ordre que le jeune veut : chacun doit se comprendre seul.
- Titre de chapitre court (2 à 5 mots) + sous-titre qui dit ce qu'on y trouve.

## Mise en forme du texte
- `<mark>mot</mark>` : un mot par titre au plus, pour l'idée forte. Éviter le surlignage dans le corps de texte.
- `<b>mot</b>` : très ponctuel (un mot clé par paragraphe). Pas de MAJUSCULES.
- Couleurs (`<span style="color:#hex">`) : seulement la palette #4e41ff (bleu), #262535 (encre), #a1261c (rouge), #1b6b3a (vert), #814316 (brun), #69647d (gris). **Jamais** de jaune ni d'orange en texte (illisibles). En pratique, ne pas colorer sans demande.
- Liens `<a href="https://…">` seulement si l'utilisateur en fournit.
- Ne jamais écrire `*mot*` ni `**mot**` : ce n'est plus une mise en forme.
- Caractères `&`, `<`, `>` dans le texte : écrire `&amp;`, `&lt;`, `&gt;` (le script `completer` les corrige s'ils sont isolés).
- Apostrophes et guillemets : `’` et « » conseillés (comme dans la charte), `'` toléré.

## Longueurs conseillées (jamais bloquantes)
Accroche ≤ 25 mots · texte ≤ 60 · verso de carte ≤ 30 · onglet ≤ 40 · étape de frise ≤ 15 · point ≤ 30 · explication de quiz ≤ 40 · section d'accordéon ≤ 40 · retour de profil ≤ 60 · carte à trier ≤ 20 · proposition à cocher ≤ 15. C'est la personne qui crée la fiche qui juge si un écran est trop chargé : ne pas couper de force un contenu utile.

## Interactions : bonnes pratiques
- **Quiz** : tester une idée reçue (« Un EJE, c'est une nounou avec un diplôme »). Regrouper 2 à 5 questions dans **un seul écran** (`questions`) plutôt que d'enchaîner des écrans. `answers` : `["Vrai","Faux"]`, `correct` à partir de 0. L'explication rétablit la réalité en une ou deux phrases, sans moquerie.
- **Questionnaire (qcm)** : 2 à 4 profils, tous valorisants (jamais « tu n'es pas fait·e pour ça ») ; 3 à 6 questions de situation ; autant de réponses que de profils, de longueur équilibrée, sans réponse « évidente ».
- **Cartes à trier (swipe)** : 5 à 8 qualités ou situations de travail concrètes (« J'ai de la patience », « J'aime travailler en équipe »). Messages par défaut à reprendre si rien de spécifique :
  - `resultYes` : « Bonne nouvelle : tu te reconnais dans des qualités importantes pour ce métier. Ce n’est qu’une indication, mais cela vaut la peine de continuer la fiche pour voir si le quotidien te plairait aussi. »
  - `resultNo` : « Aucune de ces qualités ne t’a parlé : ce métier n’est peut-être pas fait pour toi, et c’est utile de le savoir. Tu peux explorer la fiche d’un autre métier du travail social. Et s’il t’attire quand même, tente ta chance : une qualité peut s’acquérir avec la formation et l’expérience. »
- **Liste à cocher** : consigne claire dans `intro` (« Coche celles qui te ressemblent »).
- **Accordéon « Ce qu'on dit moins »** : 3 à 5 réalités honnêtes mais constructives (ce qui aide : équipe, analyse de la pratique).
- **Pour aller plus loin** : formation (durée, niveau, établissement s'il est connu), Parcoursup si pertinent, immersions et ateliers Fibre Sociale (https://www.fibresociale.fr).

## Accessibilité et droits
- Toute image porteuse de sens : `alt` qui la décrit ; purement décorative : `"decorative": true`.
- Toute vidéo : `transcript` (résumé ou transcription).
- Témoignage filmé ou citation d'une personne : rappeler qu'il faut l'**autorisation signée de droit à l'image et à la voix** (non stockée dans l'outil).
- Contenus sensibles (violences, handicap, protection de l'enfance) : vocabulaire respectueux, pas de détails anxiogènes gratuits.
