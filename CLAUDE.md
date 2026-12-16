# L'Encyclopédie — consignes pour Claude

Manuel de cuisine personnel de Lucas, lu sur un Galaxy Z Fold (plié et déplié), hors ligne.
Lucas est en CAP cuisine adulte (examen juin 2027). Ancien développeur, il ne code plus : il vibecode.
Toujours tout expliquer, étape par étape, en français.

Documents de référence (claude.ai) : « Manuel de cuisine — Plans » (plan de travail, cahier des charges
de 220 questions, suivi) et « Manuel de cuisine — Charte » (règles d'écriture, 12 gabarits, exemples).

## Architecture

- Appli web installable (PWA), sans framework ni étape de compilation côté navigateur.
- Publiée par GitHub Pages depuis la branche `main`, à la racine.
- `index.html`, `css/` (polices, ambiances, app), `js/md.js` (Markdown), `js/app.js` (toute l'appli).
- Données perso de Lucas (favoris, notes, prix, réglages, carnet) : `localStorage`, jamais dans le dépôt.

## Écrire des fiches

1. Une fiche = un fichier `contenu/fiches/<id>.md` : en-tête YAML entre `---`, puis sections `## Titre {.classe}`.
2. Classes de section : science, hygiene, histoire, critique, astuce, bp, chef, temperatures, adaptations, sources, examen, retenir.
3. Recette : bloc `recette:` (rendement, grammage, temps_actif, temps_total en minutes, materiel,
   ingredients par groupe avec `id`, `nom`, `qte`, `unite`, et phases/etapes).
   Dans une étape, `[[id]]` affiche la quantité recalculée de l'ingrédient. Mettre entre guillemets
   toute étape qui contient « : ». Les durées (« 15 min », « 1 h 30 ») deviennent des boutons minuteur.
4. Lien vers une autre fiche : `[texte](fiche:id)`.
5. Ranger la fiche dans `contenu/sommaire.yaml` (livre → partie → chapitre → liste d'ids). Règle de rangement :
   le geste va dans Les techniques, le produit dans Les produits, la règle d'hygiène dans Le métier,
   la recette de conservation dans Charcuterie. Une fiche ne vit qu'à un endroit ; ailleurs, un lien.
   Les fiches informatives du métier sont de type `article`. Sections spéciales : `{.examen}` (À savoir pour
   l'examen) et `{.retenir}` (tableau À retenir), à mettre dans toute fiche utile pour le CAP.
6. Ajouter une entrée en haut de `contenu/nouveautes.yaml`.
7. Dictionnaire (annexe) : les fiches `dictionnaire-*` sont générées par `outils/dictionnaire.py` (appelé par
   construire.py) à partir des sections `## Vocabulaire` (listes « **Mot** : sens » ou tableaux « Mot | Sens »),
   de la fiche vocabulaire-professionnel et de `contenu/dictionnaire-complements.yaml`. Ne jamais les modifier
   à la main : corriger la fiche source ou ajouter/réécrire l'entrée dans les compléments.
8. Lancer `python3 outils/construire.py` : il vérifie tout et régénère `data/` et `sw.js`. Ne jamais
   modifier `data/` ni `sw.js` à la main.

Règles de la charte : infinitif, ton de livre de référence, vocabulaire pro, poids bruts, rendement adapté
à la recette + grammage par personne, températures systématiques, encadré Hygiène si risque,
adaptations (végétarien, sans gluten ou lactose, halal). Chaque fiche est vérifiée deux fois avant publication.

Recettes et sources (demande de Lucas, 11/12/2026) :
- Priorité aux recettes des grands chefs et aux recettes qui n'appartiennent à personne (classiques, traditionnelles).
- Recette d'un vrai chef : c'est SA recette, fidèle (ingrédients, proportions, gestes, temps et températures),
  vérifiée en ligne ou dans ses livres, avec la source précise (livre, année, page ; site officiel ; émission).
  Le texte est réécrit avec nos mots, jamais copié mot pour mot. Mention « Recette fidèle de … ».
  Si on ne trouve pas de source fiable : le dire, et proposer « dans l'esprit de … » clairement signalé.
- Bonnes sources seulement : livres des chefs, sites officiels, Escoffier, Larousse gastronomique, écoles
  (Ferrandi, Institut Paul Bocuse), référentiel du CAP, presse culinaire sérieuse. Pas de blogs anonymes.
- Toute fiche recette porte une section Sources, même pour un classique.

Fiches informatives (pays, produit, épice, chef, technique) : développées comme un vrai livre de référence,
jamais en quelques lignes. Une fiche pays contient au minimum : philosophie et histoire, produits clés,
garde-manger de base, ustensiles, techniques propres, plats incontournables (avec liens), repas et service,
saisons, conseils pratiques pour bien réussir, erreurs à éviter, vocabulaire, où trouver les produits en France,
pour aller plus loin.

## Publier

```
python3 outils/construire.py
git add -A && git commit -m "…" && git -c push.negotiate=true push origin main
```
L'appli de Lucas se met à jour toute seule (bouton « Mettre à jour » + écran des nouveautés).
