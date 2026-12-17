# L'Encyclopédie — consignes pour Claude

Manuel de cuisine personnel de Lucas, lu sur un Galaxy Z Fold (plié et déplié), dans Firefox, hors ligne.
Un manuel **ultra complet pour toute une vie de cuisinier**, qui apprend aussi ce qu'il faut pour le CAP
(Lucas est en CAP cuisine adulte, examen en juin 2027). Ancien développeur, il ne code plus : il vibecode.
Toujours tout expliquer, étape par étape, en français.

## À relire au début de chaque session (obligatoire)

- `docs/charte.md` : **la charte** (écriture, sources, recettes, badges, gabarits, contrôle qualité, interdits,
  organisation du travail). Même contenu que le document « Manuel de cuisine — Charte » sur claude.ai :
  toute modification se fait aux deux endroits.
- `docs/sommaire-cible.md` : le sommaire cible (9 livres + annexes) et où ranger chaque fiche.
- `docs/plans.md` : cahier des charges de l'appli, plan du chantier et avancement. Même contenu que le
  document « Manuel de cuisine — Plans » sur claude.ai (c'est là que Lucas suit l'avancement).

En cas de doute, la charte l'emporte sur ce fichier.

## Architecture

- Appli web installable (PWA), sans framework ni étape de compilation : modules JavaScript natifs.
- Publiée par GitHub Pages depuis la branche `main`, à la racine.
- `index.html` charge `js/md.js` (Markdown) et `js/illustrations.js` (dessins, `window.ILLU`) en scripts
  classiques, puis `js/main.js` (module de démarrage).
- `js/noyau/` : `etat.js` (données perso, objet `S` partagé ; `remplacerS` pour une restauration),
  `libelles.js`, `base.js` (raccourcis, accès aux données), `quantites.js`, `minuteurs.js`, `apparence.js`,
  `navigation.js` (aiguillage), `maj.js` (mises à jour, nouveautés), `enc.js` (contexte partagé `ENC`).
- `js/vues/` : une page par module (`sommaire`, `fiche`, `cuisine`, `recherche`, `reglages`, `outils`, `carnet`,
  `mesrecettes` (livre « Mes recettes », « Faire ma version »), `imprimer` (PDF)).
  Chaque page s'enregistre elle-même : `ENC.routes.<nom> = fonction(id, qs)` (accueil : `ENC.routes[""]`).
  Une erreur dans une page est attrapée par l'aiguillage et signalée aux tests.
- Données perso de Lucas (favoris, notes, prix, réglages, carnet, photos) : `localStorage` et IndexedDB du
  téléphone, **jamais dans le dépôt**. Ne jamais changer la clé `encyclopedie.v1` ni la base `encyclopedie-carnet`.

## Écrire des fiches (format actuel ; il évoluera avec la refonte, voir la charte)

1. Une fiche = un fichier `contenu/fiches/<id>.md` : en-tête YAML entre `---`, puis sections `## Titre {.classe}`.
   L'id d'une fiche ne doit pas être égal à un id de chapitre.
2. Recette : bloc `recette:` (rendement, grammage, temps_actif, temps_total en minutes, materiel,
   ingredients par groupe avec `id`, `nom`, `qte`, `unite`, et phases/etapes).
   Dans une étape, `[[id]]` affiche la quantité recalculée de l'ingrédient. Mettre entre guillemets
   toute étape ou tout nom qui contient « : » ou une virgule. Les durées (« 15 min », « 1 h 30 ») deviennent
   des minuteurs. Un ingrédient « PM » n'a pas de `qte` et n'est jamais cité par `[[id]]`.
   Progression (onglet à part) : `progression:` dans `recette:`, liste de `{debut, duree, tache}` (minutes depuis
   le début du travail, négatif = la veille). Badges : `badges: [examen, classique]`, `fidelite`, `chef` ;
   « Recette de chef », BP/Chef, Nouveau et Revu sont calculés (dates dans `contenu/dates.yaml`, automatique).
3. Lien vers une autre fiche : `[texte](fiche:id)`.
4. Ranger la fiche dans `contenu/sommaire.yaml` (livre → partie → chapitre → liste d'ids), selon
   `docs/sommaire-cible.md`. Une fiche ne vit qu'à un endroit ; ailleurs, un lien.
5. Ajouter une entrée en haut de `contenu/nouveautes.yaml`.
6. Dictionnaire (annexe) : les fiches `dictionnaire-*` sont générées par `outils/dictionnaire.py` (appelé par
   construire.py) à partir des sections `## Vocabulaire` (listes « **Mot** : sens » ou tableaux « Mot | Sens »),
   de la fiche vocabulaire-professionnel et de `contenu/dictionnaire-complements.yaml`. Ne jamais les modifier
   à la main : corriger la fiche source ou ajouter/réécrire l'entrée dans les compléments.
7. Lancer `python3 outils/construire.py` : il vérifie tout et régénère `data/` et `sw.js`. Ne jamais
   modifier `data/` ni `sw.js` à la main.
8. **Fiche reprise** : ajouter `charte: 2` dans l'en-tête. Le contrôle qualité (`outils/controle.py`, charte §10)
   devient alors **bloquant** pour cette fiche. Les anciennes fiches sont seulement comptées dans le bilan ;
   `python3 outils/construire.py --qualite` donne le détail fiche par fiche.
9. Lien vers le dictionnaire : `[mot](dico:cle)` (clé = le terme en minuscules sans accents, mots reliés par
   des tirets : `beurre-manie`). Schéma : `![Légende](schema:id)` → `assets/schemas/id.svg`.
10. Numéros fixes des fiches : `contenu/numeros.yaml`, attribués automatiquement, jamais modifiés à la main.

## Tester (obligatoire avant chaque publication)

`python3 outils/tester.py` ouvre l'appli dans **Firefox** (plié 412 px, déplié 884 px, chaque style, clair
et sombre) et signale erreurs du code, pages cassées, « undefined », « NaN », « [[ », puis joue un scénario d'utilisation
(boutons, mode cuisine, minuteurs, réglages, carnet…). Options : `--rapide`,
`--pages fiche/<id> …`, `--captures` (images dans /tmp/captures, à regarder).
Firefox n'est pas dans le dépôt : l'installer une fois par session si besoin, depuis conda-forge :
télécharger micromamba (`conda.anaconda.org/conda-forge/linux-64/micromamba-*.tar.bz2`), puis
`micromamba create -y -p /opt/ff -c conda-forge firefox geckodriver`, et `pip install --break-system-packages selenium`.

Mises à jour : `sw.js` connaît l'empreinte de chaque fichier ; le téléphone ne retélécharge que ce qui a changé.

## Publier

```
python3 outils/construire.py
git add -A && git commit -m "…" && git -c push.negotiate=true push origin main
```
L'appli de Lucas se met à jour toute seule (écran des nouveautés après la mise à jour).
