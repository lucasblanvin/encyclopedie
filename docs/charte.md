# L'Encyclopédie — Charte

Version du 16 décembre 2026, issue des deux questionnaires de reprise (198 réponses).
Elle remplace la charte du 11 décembre 2026. Même contenu ici et dans le document
« Manuel de cuisine — Charte » sur claude.ai : toute modification est faite aux deux endroits.
Claude la relit au début de chaque session de travail.

## 1. L'ambition

- **Un manuel de cuisine ultra complet, pour toute une vie de cuisinier**, bien plus complet et précis
  qu'un manuel de CAP. Et, parce que Lucas est en CAP (examen en juin 2027), chaque fiche **apprend**
  aussi ce qu'il faut savoir pour l'examen. Les deux en même temps, dans chaque fiche.
- Niveau visé : un livre de référence. Jamais de fiche bâclée en quelques lignes.
- Une fiche ne vit qu'à un endroit du sommaire ; ailleurs, un lien. Le sommaire cible est dans
  `docs/sommaire-cible.md`.

## 2. Règles d'écriture

- **Ton impersonnel de livre de référence, toujours.** Jamais « je », « nous », « tu » ni « vous », y compris
  dans les encadrés pédagogiques. Les citations entre guillemets d'un chef font exception.
- Consignes à l'**infinitif** : « Monter la sauce au fouet. » Une action par phrase dans les étapes.
- **Rien de copié mot pour mot.** Tout est réécrit avec nos mots, y compris la recette d'un chef.
- **Vocabulaire professionnel** employé tel quel, avec un lien vers le dictionnaire à sa **première apparition**
  dans la fiche : `[ciseler](dico:ciseler)`.
- Unités : g, kg, mL, cL, dL, L, pièces ; températures en °C ; temps en min et h.
  Une recette étrangère en onces, tasses ou °F est **convertie** ; l'original est indiqué dans les Sources.
- **Quantités répétées dans les étapes** (`[[id]]`), **poids bruts** comme dans les fiches techniques du CAP.
- **Températures systématiques** : cuisson, à cœur, huile, four, sucre, service, refroidissement.
- **Noms d'origine** à côté du nom français : « Bouillon japonais (dashi, だし) ».
- Rien sur le restaurant de stage de Lucas.

## 3. Les sources

**Rien de non vérifié.** Une information qu'on ne peut pas sourcer est retirée, ou clairement marquée
« repère du manuel » quand c'est une valeur de pratique courante (et jamais pour une recette de chef).

| Autorisées | Interdites |
| --- | --- |
| Livres des chefs ; sites officiels des chefs et des maisons ; émissions où le chef cuisine lui-même | **Wikipédia** (remonter aux sources qu'elle cite) |
| Escoffier, *Le Guide culinaire* ; *Larousse gastronomique* | Blogs, sites de recettes grand public (Marmiton, 750g, CuisineAZ…) |
| Écoles : Ferrandi, Institut Paul Bocuse, Le Cordon Bleu | Recettes d'offices de tourisme |
| Textes officiels : Légifrance, EUR-Lex, Anses (et table Ciqual), INAO, DGCCRF, DGAL, Santé publique France ; référentiel du CAP | Recettes d'interprofessions |
| Presse culinaire et générale sérieuse ; Guide Michelin, Gault&Millau | Tout auteur anonyme |
| **Interprofessions pour les faits seulement** (calendriers, chiffres, définitions officielles), toujours croisées avec une autre source | |

- **Citer** un livre : auteur, *titre*, année. Un site : nom du site, titre de la page, lien.
- **Deux bonnes sources se contredisent** : garder la plus fiable, citer l'autre dans les Sources avec l'écart.
- **Auteur qui n'est pas chef** (journaliste, auteur de livres, chercheur) : l'indiquer.
- Toute fiche, même un classique, a sa section Sources.

## 4. Les recettes

### Quelles recettes
- Priorité aux **recettes des grands chefs** (classiques français, chefs français d'aujourd'hui, grands chefs du monde,
  grands pâtissiers et boulangers) et aux **grands livres réputés**, puis aux **classiques qui n'appartiennent à personne**.
- **Classique sans auteur** : la fiche de référence croise **Escoffier ou le Larousse**, **une école** et **un grand chef** ;
  elle donne la version retenue et signale les écarts.
- **Toutes les versions intéressantes** : chaque version de chef qui diffère vraiment a sa propre fiche,
  liée depuis la section « Les versions » de la fiche de référence.
- Plus aucune recette à « proportions repères » sans source : elles sont remplacées par une vraie recette sourcée,
  ou la fiche dit clairement qu'aucune source n'a été trouvée.

### Les mentions de fidélité (champ `fidelite`)
| Mention | Quand |
| --- | --- |
| **Recette fidèle de [chef]** | Ingrédients, proportions, gestes, temps et températures du chef, vérifiés à une source précise |
| **Recette de référence** | Classique croisé Escoffier ou Larousse + école + chef |
| **Recette traditionnelle** | Plat populaire ou régional sans auteur, à partir de sources sérieuses |
| **Dans l'esprit de [chef]** | Dernier recours, quand aucune recette publiée complète n'existe ; on cherche d'abord la vraie recette d'un autre chef |

- Recette de chef publiée mais **incomplète** : on la publie, les trous sont comblés par des repères du manuel
  marqués « (repère du manuel) » et expliqués dans une section « Compléments du manuel ».
- Chaque chef dont le manuel publie une recette a son **portrait**.

### Écrire une recette
- **Rendement : celui de la source**, avec le **grammage par personne** ; l'appli recalcule (arrondis de cuisine).
- **Œufs en grammes + nombre** : « 200 g d'œufs entiers (environ 4) ».
- **Temps détaillés** : actif, cuisson, repos, total ; repère clair « **à commencer la veille** » quand il le faut.
- **Progression** pour toutes les recettes : l'ordre des tâches et le timing, comme au CAP (onglet à part).
  Dans l'en-tête, `progression:` = une liste de tâches `{debut: 0, duree: 15, tache: "…"}`, en minutes depuis
  le début du travail (négatif = la veille ou avant). L'appli affiche l'heure de chaque tâche selon l'heure de début choisie.
- Étapes par **phases**, numérotées dans chaque phase. Les durées (« 15 min », « 1 h 30 ») deviennent des minuteurs.
- **Ingrédient introuvable en France** : la recette reste fidèle ; on indique le substitut possible et où trouver l'original.
- Pain et viennoiserie : recettes pensées pour le **four de maison**.
- Nutrition par portion calculée automatiquement (table Ciqual de l'Anses), recalculée avec les quantités.
- Coût : jamais de prix pré-remplis ; ce sont les prix saisis par Lucas qui servent.

## 5. Niveaux, badges et difficulté

- **Niveau** de la fiche : CAP, BP ou Chef. Dans une fiche, le corps est écrit pour tout le monde ;
  des encadrés **« Niveau BP »** `{.bp}` et **« Niveau chef »** `{.chef}` approfondissent. Le réglage de l'appli peut les masquer.
- **Badges** affichés sur les fiches :

| Badge | Règle |
| --- | --- |
| **Examen CAP** | Technique ou recette du **référentiel officiel** du CAP Cuisine (et des sujets d'examen connus). La section « À savoir pour l'examen » dit à quel point du référentiel elle répond. |
| **Grand classique** | Incontournable de la cuisine française ou de son pays |
| **Recette de chef** | Automatique pour une recette fidèle d'un chef |
| **BP** / **Chef** | Automatique selon le niveau de la fiche |
| **Nouveau** / **Revu** | Automatique quelques semaines après publication ou reprise (la date n'est pas affichée) |

- **Difficulté de 1 à 5** :
  1. sans technique particulière ;
  2. gestes de base du CAP ;
  3. technique exigeante du CAP (émulsion, liaison, levée de filets, pâte feuilletée) ;
  4. niveau BP, plusieurs techniques délicates menées ensemble ;
  5. haute cuisine, haute pâtisserie, niveau concours.

## 6. Apprendre : les encadrés pédagogiques

| Section | Classe | Format |
| --- | --- | --- |
| À savoir pour l'examen | `{.examen}` | Ce que le référentiel et le jury attendent ; le point du référentiel concerné |
| Questions possibles du jury | `{.jury}` | Liste **question puis réponse visible** |
| Erreurs fréquentes | `{.erreurs}` | **Tableau** : Erreur \| Cause \| Comment l'éviter \| Comment rattraper |
| Pourquoi ça marche | `{.science}` | Explication simple pour tous ; le détail scientifique (molécules, températures) dans un encadré `{.chef}` |
| Critères de réussite | `{.criteres}` | Ce qu'un jury ou un chef regarde (régularité, couleur, texture…) |
| À retenir | `{.retenir}` | **Tableau** en fin de fiche, dans **toutes** les fiches |

Pas d'outils de révision (pas de quiz ni de fiches flash).

## 7. Visuels

- **Dessins au trait** en tête de fiche : plus variés qu'aujourd'hui ; un **dessin propre pour chaque grand plat** et
  les produits importants (champ `illustration`), un dessin générique sinon. Les photos de Lucas peuvent le remplacer.
- **Schémas dessinés** pour les **gestes clés** (position des mains, coupes, levées), les **découpes de viande**
  (l'animal et ses morceaux), le **dressage des grands plats**, et le dictionnaire illustré : `![Légende](schema:id)`.
- **Vidéos** : liens vers des vidéos de sources sérieuses (écoles, chefs), section « Vidéos de référence » `{.videos}`.
- Aucune photo prise sur internet dans les fiches ; le bouton « Voir des photos sur internet » reste.

## 8. Liens et numéros

- **Liens dans le texte** + section **« Voir aussi »** `{.voir}` en fin de fiche. **Aucune fiche orpheline** :
  chaque fiche reçoit au moins un lien d'une autre fiche.
- Chaque technique liste ses **recettes d'application** `{.application}` ; chaque produit, chaque pays et chaque
  province liste ses recettes.
- **Numéros fixes** (planche, folio) : attribués une fois pour toutes, une fiche garde son numéro.

## 9. Les gabarits

O = obligatoire, P = si pertinent. L'ordre est celui de la fiche. Toutes les fiches se terminent par
**Voir aussi (O) · À retenir (O) · Sources (O)**.

### 9.1 Recette
En-tête : titre, nom d'origine, mention de fidélité et chef, niveau, badges, difficulté 1-5, rendement et grammage,
temps (actif, cuisson, repos, veille), saisons, allergènes, matériel, ingrédients, phases et étapes, progression.

1. Présentation et source principale (O)
2. Histoire `{.histoire}` (O)
3. Pourquoi ça marche `{.science}` (O)
4. Points critiques d'hygiène `{.hygiene}` (O) — chiffrés : cuisson à cœur, refroidissement, maintien, avec la règle et sa source
5. Erreurs fréquentes `{.erreurs}` (O)
6. Critères de réussite `{.criteres}` (P)
7. Dressage `{.dressage}` (O) — avec schéma pour les grands plats
8. Variantes `{.variantes}` (P) · Les versions `{.versions}` (P : autres chefs)
9. Conservation `{.conservation}` (O) — au frais, durée, congélation, remise en température
10. Accord `{.accords}` (P)
11. Adaptations `{.adaptations}` (O) — végétarien, sans gluten, sans lactose, halal ou sans porc
12. Rien ne se perd `{.antigaspi}` (O)
13. À savoir pour l'examen `{.examen}` et Questions du jury `{.jury}` (O si badge Examen CAP)
14. Niveau BP `{.bp}` · Niveau chef `{.chef}` (P)
15. Compléments du manuel (P : recette de chef incomplète)

### 9.2 Technique (une famille de gestes, chaque geste détaillé)
1. Définition et usages (O)
2. Principe — Pourquoi ça marche `{.science}` (O)
3. Matériel (O)
4. Les gestes pas à pas (O) — un sous-titre par geste, schéma pour les gestes clés
5. Critères de réussite `{.criteres}` (O)
6. Erreurs fréquentes `{.erreurs}` (O)
7. Hygiène `{.hygiene}` (P)
8. Variantes et dérivés (P)
9. Recettes d'application `{.application}` (O)
10. Vidéos de référence `{.videos}` (P)
11. Histoire `{.histoire}` (P)
12. Examen et jury (O si badge) · Niveau BP et chef (P)
13. Vocabulaire (O)

### 9.3 Produit (un produit, une espèce, un morceau)
1. Présentation (O)
2. Identité : botanique, zoologie ou élevage, origine (O)
3. Histoire `{.histoire}` (O) — développée
4. Variétés, races ou catégories : **tableau détaillé** (O)
5. Signes de qualité et étiquetage (O si le produit en a)
6. Saisons (O)
7. Choisir : fraîcheur, calibres, catégories commerciales (O)
8. Conserver (O)
9. Préparer : habillage, découpe (schéma), **pertes et rendement net chiffrés** (O)
10. Cuisiner : modes de cuisson, temps et températures, accords (O)
11. Pourquoi ça marche `{.science}` (P)
12. Nutrition : valeurs Ciqual (O)
13. Prix indicatif : ordre de grandeur, daté (P)
14. Hygiène et allergènes `{.hygiene}` (O)
15. Pêche ou production responsable `{.durabilite}` (O pour poissons et fruits de mer : saisons de reproduction, tailles minimales, espèces à éviter, sources officielles)
16. Rien ne se perd `{.antigaspi}` (O)
17. Erreurs fréquentes `{.erreurs}` (P) · Examen et jury (O si badge)
18. Vocabulaire (O)
19. Recettes du manuel (O)

**Fiche famille** (ex. « Les légumes racines ») : présentation de la famille, classification, tableau de tous ses
membres avec liens, règles communes, calendrier des saisons, puis les sections de fin.
**Morceau de viande** : catégorie, schéma de l'animal avec le morceau, caractéristiques, appellations régionales,
poids et rendement, cuissons adaptées, recettes.

### 9.4 Herbe, épice, aromate
Présentation · nom botanique et autres noms · description et production · goût et arômes (molécules) ·
qualités, classements, fraudes · formes · usages (quand, combien, comment extraire) · plats emblématiques ·
accords aromatiques · mélanges · conservation · histoire · erreurs à éviter · vocabulaire.

### 9.5 Fromage
Identité (lait, pâte, signe de qualité, aire) · histoire · fabrication et affinage · saison idéale · dégustation ·
achat, conservation, service et découpe · accords · en cuisine · recettes · vocabulaire.

### 9.6 Vin et boissons
- **Région viticole** : climat et sols · histoire · cépages · styles · **tableau de toutes les appellations** ·
  grandes appellations · dégustation · service · accords · en cuisine.
- **Pays viticole** : même plan à l'échelle du pays.
- **Cépage** : origine · arômes · régions · styles de vins · accords.
- **Spiritueux, bière, café, thé** : culture générale du cuisinier et usage en cuisine.
- **Cocktail** : gabarit recette (quantités en cL), classiques IBA et créations de grands bartenders.

### 9.7 Pays
Philosophie et histoire · saveurs et principes · **garde-manger** (dont les produits du monde : soja, miso, nuoc-mâm…) ·
ustensiles · techniques propres · **régions** (liens vers les fiches régions) · **plats incontournables (au moins 20 recettes)** ·
repas, service et manières de table · saisons et fêtes · conseils pour bien réussir · erreurs à éviter ·
vocabulaire (écriture d'origine) · où trouver les produits en France · boissons · chefs marquants · pour aller plus loin.

**Région d'un pays** et **province française** : identité culinaire · histoire · terroirs · produits et signes de qualité ·
plats emblématiques (liens, 15 à 20 recettes minimum pour une province française) · pâtisseries et spécialités sucrées ·
vins, fromages, charcuteries (liens) · chefs · saisons et fêtes.

### 9.8 Portrait de chef
Parcours (tableau) · philosophie · ce qu'il a changé · techniques signatures · plats signatures (liens) ·
citations vérifiées · livres · filiation · distinctions (MOF, étoiles) · controverses (P : faits vérifiés, brièvement,
neutres, sourcés) · ce qu'un élève de CAP peut en retenir · vocabulaire.
Portrait développé pour les très grands, plus court pour les autres, mais toujours complet.

### 9.9 Histoire (une période)
Contexte · cuisiniers et livres · techniques et goûts · service et table · ce qui en reste aujourd'hui · chronologie.

### 9.10 Article (métier, santé, régimes, styles, panoramas)
Présentation · sections du sujet · examen et jury (O si badge) · erreurs (P) · vocabulaire (P).

### 9.11 Dictionnaire
Généré automatiquement (voir `CLAUDE.md`). Format d'une entrée de Vocabulaire :
`- **Terme** (en : *english term*) : définition.` — l'anglais est demandé pour tous les termes.

## 10. Le contrôle qualité (bloquant)

Le script de construction **refuse de publier** une fiche qui :
1. a un en-tête invalide (champ obligatoire absent, valeur inconnue : type, niveau, difficulté 1-5, badge, saison, allergène) ;
2. n'a pas toutes les sections obligatoires de son gabarit, ou en a une vide ;
3. n'a pas de source, ou cite une source interdite ;
4. contient un lien cassé (`fiche:`, `dico:`, `schema:`) ;
5. est une recette incomplète : ingrédient sans quantité ni « PM », `[[id]]` inconnu, rendement, temps, progression ou mention de fidélité absents, chef sans portrait ;
6. emploie « je », « tu », « nous » ou « vous » hors citation ;
7. porte le badge Examen CAP sans les sections examen et jury ;
8. n'est citée par aucune autre fiche (orpheline) ;
9. contient « à vérifier », « TODO » ou « non vérifié ».

Il **avertit** (sans bloquer) pour une fiche nettement plus courte que les repères de son type.

## 11. Ce qu'il ne faut jamais faire

- Rien de non vérifié.
- Pas de recette d'office de tourisme, d'interprofession ou de blog ; pas de Wikipédia.
- Rien de copié mot pour mot.
- Ni « je » ni « tu » (ni « nous », ni « vous »).
- Rien sur le restaurant de stage.
- Pas de fiche bâclée.
- Le livre « Le métier » est rédigé en dernier.
- Ne jamais toucher aux données personnelles de Lucas (favoris, notes, carnet, photos, recettes) : elles restent dans son téléphone.

## 12. Organisation du travail

1. **Ordre du chantier** : charte et sommaire (fait le 16/12/2026) → refonte technique et styles → **fiches modèles**
   (de vraies fiches du manuel, une par type, validées par Lucas) → reprise du contenu **par lots**.
2. **Un lot = une partie entière**, dans l'ordre du sommaire, Le métier en dernier. Chaque fiche est repassée :
   les bonnes changent peu, les faibles sont réécrites.
3. Pour chaque lot : recherches → rédaction → double vérification → contrôle qualité → tests de l'appli dans
   **Firefox** (plié, déplié, clair, sombre, chaque style) → publication → **compte rendu court**.
4. Quand Claude bloque (source introuvable, choix à faire), il continue le reste et **regroupe les questions** à la fin du lot.
5. L'avancement est suivi dans le document « Manuel de cuisine — Plans ».
