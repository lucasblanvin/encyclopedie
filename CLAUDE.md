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
2. Classes de section : science, hygiene, histoire, critique, astuce, bp, chef, temperatures, adaptations, sources.
3. Recette : bloc `recette:` (rendement, grammage, temps_actif, temps_total en minutes, materiel,
   ingredients par groupe avec `id`, `nom`, `qte`, `unite`, et phases/etapes).
   Dans une étape, `[[id]]` affiche la quantité recalculée de l'ingrédient. Mettre entre guillemets
   toute étape qui contient « : ». Les durées (« 15 min », « 1 h 30 ») deviennent des boutons minuteur.
4. Lien vers une autre fiche : `[texte](fiche:id)`.
5. Ranger la fiche dans `contenu/sommaire.yaml` (partie → chapitre → liste d'ids). Règle de rangement :
   le geste va dans Techniques (II), le produit dans Produits (III), la règle d'hygiène dans Le métier (I),
   la recette de conservation dans Charcuterie (VI). Une fiche ne vit qu'à un endroit ; ailleurs, un lien.
6. Ajouter une entrée en haut de `contenu/nouveautes.yaml`.
7. Lancer `python3 outils/construire.py` : il vérifie tout et régénère `data/` et `sw.js`. Ne jamais
   modifier `data/` ni `sw.js` à la main.

Règles de la charte : infinitif, ton de livre de référence, vocabulaire pro, poids bruts, rendement adapté
à la recette + grammage par personne, températures systématiques, encadré Hygiène si risque,
adaptations (végétarien, sans gluten ou lactose, halal), sources si vérifié en ligne, recettes de chefs
« fidèle » ou « dans l'esprit de », jamais recopiées. Chaque fiche est vérifiée deux fois avant publication.

## Publier

```
python3 outils/construire.py
git add -A && git commit -m "…" && git -c push.negotiate=true push origin main
```
L'appli de Lucas se met à jour toute seule (bouton « Mettre à jour » + écran des nouveautés).
