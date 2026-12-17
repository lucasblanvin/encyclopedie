# L'Encyclopédie — sommaire cible

Décidé le 16 décembre 2026, à partir des deux questionnaires de reprise (198 réponses).
C'est la colonne vertébrale du manuel : livres → parties → chapitres → fiches.
Le fichier `contenu/sommaire.yaml` sera réécrit sur ce modèle pendant la refonte technique ;
les 418 fiches actuelles y seront rangées, puis complétées lot par lot.

## 1. Analyse : pourquoi changer, et seulement où c'est mieux

Le découpage en 7 livres + annexes était logique. Il a été gardé partout où il tient encore ;
il change seulement là où les décisions de la reprise le font craquer.

| Constat | Conséquence |
| --- | --- |
| La pâtisserie devient complète (bases, entremets modernes, chocolat et sucre artistiques, glaces, desserts à l'assiette) et la boulangerie aussi (pains, viennoiseries, levain). Plusieurs centaines de fiches, soit autant que tout l'ancien livre « Les savoir-faire ». Les écoles séparent d'ailleurs cuisine et pâtisserie. | **Nouveau livre « La pâtisserie et la boulangerie ».** |
| La France aura environ 30 provinces culinaires avec 15 à 20 recettes minimum chacune, et les cuisines du monde une quarantaine de pays avec au moins 20 recettes chacun. Un seul livre « Les cuisines » mêlerait plus de 1 400 recettes. | **Deux livres : « La cuisine française » et « Les cuisines du monde ».** |
| Les provinces culinaires sont trop nombreuses pour une seule partie (30 chapitres). | Provinces regroupées en **6 parties géographiques** (Nord et Est, Ouest, Centre, Sud-Ouest, Sud-Est et Corse, Outre-mer). |
| Les grands pays ont des cuisines régionales (Chine, Inde, Italie…). Le sommaire n'a que 3 niveaux sous le livre. | Chapitres « Pays — Région » : l'appli affiche déjà un intertitre par pays quand un chapitre s'écrit « Groupe — Titre ». |
| Une partie « Histoire de la cuisine » est demandée, les portraits de chefs se multiplient (un par chef cité), le MOF a sa partie. Histoire, chefs, concours et guides racontent la même chose : qui a fait la cuisine. | **Livre « Histoire et grands chefs »** (remplace « Les chefs »). Les concours et distinctions y passent (ils étaient dans Le métier). |
| « Courants transversaux » mélangeait végétal, santé, fusion, street food et traiteur. La cuisine végétale et les régimes deviennent des parties développées. | Végétal, santé et régimes, traiteur et anti-gaspillage rejoignent **Les savoir-faire**. La fusion va dans la cuisine moderne, la street food dans le panorama des cuisines du monde. |
| Les plats de la cuisine française étaient rangés par « style » (bourgeoise, bistrot, gastronomique…). On cherche un plat par sa nature (une entrée, un poisson, une viande), comme chez Escoffier ou dans le Larousse. | **Répertoire national rangé par type de plat**, puis par saison dans chaque chapitre (décision 2-60). Les styles deviennent des fiches de présentation, et des filtres. |
| Les recettes de base (fonds, sauces, pâtes, crèmes) : faut-il un livre « Les bases » ? Non : en cuisine, le fond et la sauce *sont* la technique (le CAP les classe ainsi), et les bases sucrées vivent mieux en tête de la pâtisserie. | **Inchangé** : fonds et sauces dans Les techniques, bases sucrées en tête de La pâtisserie. |
| Les potages n'avaient pas de place claire. | Chapitre « Potages » (classification et techniques) dans Les techniques, partie « Fonds, sauces et potages » ; les recettes de potages vont dans le répertoire. |
| Le métier se fait en dernier, mais il reste le premier livre pour le lecteur (on ouvre un manuel par le métier). | **Livre I inchangé de place**, rédigé en dernier. |
| Les produits du monde (soja, miso, nuoc-mâm…) | Dans le garde-manger de chaque fiche pays (décision 2-21) ; pas de partie dans Les produits. |
| Tes recettes perso | Un livre « Mes recettes » ajouté par l'appli à la fin du sommaire, à partir de tes données (jamais dans le dépôt). |

**Trois chemins vers une recette.** On cherche par la recherche, par la cuisine ou par la technique (décision 2-1).
Une fiche ne vit qu'à un endroit, mais elle est **reliée** aux autres : chaque technique liste ses recettes d'application,
chaque produit liste ses recettes, chaque pays et chaque province liste ses plats.

**Où va une recette ?**
- Un plat → sa cuisine (France, province ou pays).
- Une préparation de base salée (fond, sauce, farce, pâte fraîche) → Les techniques.
- Tout ce qui est sucré (y compris un dessert de cuisine) → La pâtisserie. Exception : une spécialité régionale ou étrangère se range selon la pertinence (décisions 2-33 et 2-39), avec un lien de l'autre côté.
- Une recette de conservation ou de transformation (salaison, terrine, conserve, fermentation, fromage maison) → Les savoir-faire.
- Une boisson → La cave et les boissons.

## 2. Le sommaire cible

### Livre I — Le métier *(rédigé en dernier)*
1. **Mode d'emploi** : Lire le manuel
2. **Le cuisinier** : Le métier de cuisinier · Les métiers voisins (boucher, poissonnier, fromager, sommelier, maître d'hôtel, pâtissier, boulanger) · La brigade · Vocabulaire professionnel · L'examen du CAP
3. **Hygiène et réglementation** : Dangers et HACCP · Locaux, marche en avant, nettoyage · Hygiène du personnel · Températures, conservation, liaisons · Réception, traçabilité, étiquetage · Les allergènes (réglementation) · Réglementation et contrôles
4. **Santé et sécurité au travail** : Risques en cuisine (coupures, brûlures, chutes) · Gestes et postures · Produits et appareils dangereux
5. **Le poste de travail** : Le matériel (couteaux · ustensiles · petit matériel · gros matériel) · Organisation et mise en place · Sciences appliquées
6. **Gestion et management** : Coûts, prix de vente, stocks · La carte et le menu · Diriger une brigade · Ouvrir et faire vivre un restaurant

### Livre II — Les produits
1. **Les légumes** : Les familles de légumes · Racines et tubercules · La pomme de terre · Bulbes et alliacées · Feuilles, tiges et salades · Choux · Légumes-fruits · Courges · Légumineuses fraîches · Algues et végétaux marins
2. **Les fruits** : Les familles de fruits · Agrumes · Fruits à pépins · Fruits à noyau · Fruits rouges · Fruits exotiques · Fruits secs et oléagineux
3. **Champignons, truffes et cueillette** : Champignons cultivés · Champignons sauvages · Truffes · Plantes sauvages et fleurs comestibles
4. **Céréales, féculents et légumineuses** : Céréales et farines · Riz · Pâtes sèches · Semoules et graines · Légumineuses sèches
5. **Les poissons** : Poissons de mer ronds · Poissons plats · Poissons gras (bleus) · Poissons d'eau douce et migrateurs · Poissons salés, séchés, fumés · Œufs de poisson
6. **Crustacés, coquillages et céphalopodes** : Crustacés · Coquillages · Gastéropodes · Céphalopodes
7. **Les viandes de boucherie** : Races, labels et maturation · Bœuf · Veau · Agneau et mouton · Porc · Abats
8. **Volailles et gibier** : Volailles · Foie gras · Gibier à plume · Gibier à poil
9. **Œufs et produits laitiers** : Les œufs · Laits et crèmes · Beurres · Laits fermentés et yaourts
10. **Les fromages** : Fabrication, affinage, service · Pâtes molles à croûte fleurie · Pâtes molles à croûte lavée · Pâtes pressées non cuites · Pâtes pressées cuites · Pâtes persillées · Fromages de chèvre · Fromages frais, fondus et de lactosérum · Fromages du monde (Italie · Espagne et Portugal · Suisse · Îles Britanniques · Pays-Bas et Belgique · Grèce et Balkans · Autres pays)
11. **Herbes, épices et aromates** : Herbes fraîches · Épices d'Asie occidentale et du Moyen-Orient · Épices d'Asie du Sud et de l'Est · Épices de Méditerranée et d'Europe · Épices d'Afrique · Épices des Amériques · Les piments · Mélanges d'épices
12. **L'épicerie** : Sels · Sucres et produits sucrants · Huiles et matières grasses végétales · Vinaigres · Moutardes et condiments · Cacao et chocolat · Conserves et produits d'épicerie

### Livre III — Les techniques
1. **Les gestes de base** : Taillages et découpes · Ciseler, hacher, émincer · Préparer les légumes et les fruits · Tourner
2. **Poissons et fruits de mer** : Habiller et vider · Lever et détailler · Coquillages · Crustacés · Céphalopodes
3. **Viandes, volailles et gibier** : Parer, dénerver, détailler · Ficeler, barder, larder · Brider et découper une volaille · Désosser · Préparer les abats
4. **Les cuissons** : Principes · À l'eau et à la vapeur · Sauter et poêler · Rôtir et griller · Braiser et ragoûts · Frire · Cuisine au feu · Sous vide et basse température · Cuissons des œufs · Cuissons des légumes · Riz, pâtes, céréales et pommes de terre
5. **Fonds, sauces et potages** : Fonds, fumets, bouillons · Glaces, jus et réductions · Liaisons · Sauces mères et dérivées · Sauces émulsionnées · Beurres composés · Sauces froides et vinaigrettes · Sauces modernes · Sauces du monde · Les potages
6. **Farces, appareils et pâtes salées** : Farces · Appareils · Pâtes à frire et panures · Pâtes fraîches, gnocchis, quenelles · Pâtes salées (à pâté, à foncer, levées)

### Livre IV — La pâtisserie et la boulangerie *(nouveau)*
1. **Les bases** : Pâtes · Biscuits · Crèmes · Meringues · Sucre cuit et caramel · Appareils, glaçages et nappages
2. **Le chocolat** : Le travail du chocolat (tempérage) · Ganaches · Bonbons et confiserie de chocolat · Décors · Pièces artistiques
3. **Sucre et confiserie** : Confiserie (caramels, nougats, pâtes de fruits, guimauves, pralinés) · Sucre artistique (tiré, soufflé, coulé, pastillage)
4. **Glaces et desserts glacés** : Équilibrer une glace · Crèmes glacées · Sorbets · Desserts glacés
5. **Entremets** : Techniques de montage et de finition · Entremets classiques · Entremets de pâtissiers
6. **Tartes, choux et gâteaux** : Tartes · Choux et éclairs · Gâteaux de voyage · Petits fours et mignardises · Gâteaux de ménage
7. **Desserts** : Desserts de cuisine (crèmes, soufflés, crêpes, beignets, fruits) · Desserts à l'assiette
8. **Boulangerie** : Comprendre le pain (farines, levures, levain, pétrissage, cuisson au four de maison) · Pains français · Pains spéciaux · Pains du monde
9. **Viennoiserie** : Pâtes levées feuilletées · Brioches et pâtes levées

### Livre V — Les savoir-faire
1. **Charcuterie** : Sel, nitrite et sécurité · Salaisons sèches · Pâtés, terrines, rillettes · Pâtés en croûte, galantines, ballottines · Saucisses et boudins · Confits · Fumage
2. **Conserves** : Stériliser et pasteuriser en bocaux · Confitures, gelées, marmelades · Pickles et chutneys
3. **La fermentation** : Principes et sécurité · Légumes lacto-fermentés · Koji, miso, shoyu, garums · Vinaigres · Boissons fermentées (kombucha, kéfir, kvas) · Bière, cidre, hydromel · Crèmerie et fromagerie maison
4. **La cuisine moderne** : Texturants · Techniques modernistes (sphérification, siphon, déshydratation…) · Appareils modernes · Dressage et création d'un plat · Courants modernes (fusion, néo-nordique, naturalité)
5. **La cuisine végétale** : Principes et protéines végétales · Techniques végétales · Grandes recettes végétales de chefs
6. **Cuisine, santé et régimes** : Nutrition et équilibre · Les allergènes en cuisine (une fiche par allergène) · Régimes (sans gluten, sans lactose, végétarien, végane, halal, casher, textures modifiées) · Cuisine santé et minceur
7. **Traiteur et réception** : Buffets et cocktails · Canapés, verrines, bouchées · Pièces froides
8. **Rien ne se perd** : Valoriser les parures et épluchures · Cuisiner les restes · Gérer les pertes

### Livre VI — La cuisine française *(nouveau, issu de « Les cuisines »)*
1. **Le répertoire national** : Les styles de la cuisine française · Garnitures et appellations classiques · Hors-d'œuvre et entrées · Potages · Œufs · Poissons · Crustacés et coquillages · Viandes · Volailles et gibier · Abats · Légumes et accompagnements · Plats populaires, bistrot et brasserie
2. **Le Nord et l'Est** : Flandre, Artois et Picardie · Champagne et Ardennes · Lorraine · Alsace · Franche-Comté
3. **L'Ouest** : Normandie · Bretagne · Pays nantais et Vendée · Val de Loire (Anjou, Touraine, Orléanais) · Poitou et Charentes
4. **Le Centre** : Île-de-France · Berry et Sologne · Bourgogne · Lyonnais, Bresse et Dombes · Auvergne · Limousin
5. **Le Sud-Ouest** : Bordelais · Périgord et Quercy · Gascogne et Landes · Pays basque et Béarn · Pays toulousain et Lauragais · Rouergue et Aveyron
6. **Le Sud-Est et la Corse** : Provence · Comté de Nice · Languedoc et Roussillon · Dauphiné · Savoie · Corse
7. **L'Outre-mer** : Antilles et Guyane · La Réunion et l'océan Indien · Le Pacifique

Chaque province : une fiche de présentation + 15 à 20 recettes minimum (tous les incontournables).

### Livre VII — Les cuisines du monde *(nouveau, issu de « Les cuisines »)*
1. **Panorama** : Les grandes familles culinaires du monde · La street food
2. **L'Europe** : Italie (— Nord · — Centre · — Sud et îles) · Espagne (— régions) · Portugal · Grèce · Îles Britanniques · Allemagne et Autriche · Belgique et Pays-Bas · Suisse · Pays nordiques · Europe centrale et orientale
3. **Le Moyen-Orient et le Caucase** : Turquie · Liban et Levant · Israël · Iran · Caucase (Géorgie, Arménie)
4. **L'Afrique** : Maroc · Algérie · Tunisie · Égypte · Afrique de l'Ouest · Éthiopie · Afrique centrale et australe
5. **L'Asie** : Japon (— régions) · Chine (— Sichuan · — Canton · — Shandong et Pékin · — Jiangsu et Shanghai · — Hunan · — Fujian) · Corée · Taïwan · Vietnam · Thaïlande · Laos et Cambodge · Malaisie et Singapour · Indonésie · Philippines · Inde (— Nord · — Sud · — Est · — Ouest) · Sri Lanka
6. **Les Amériques** : États-Unis (— régions) · Canada et Québec · Mexique (— régions) · Caraïbes · Pérou · Brésil · Argentine et Uruguay · Colombie et Venezuela
7. **L'Océanie** : Australie et Nouvelle-Zélande

Chaque pays : une fiche pays, des fiches régions pour les grands pays, au moins 20 recettes.
Environ 42 cuisines. L'ordre de rédaction à l'intérieur de chaque continent reste à fixer au début de ce livre.

### Livre VIII — Histoire et grands chefs *(remplace « Les chefs »)*
1. **Histoire de la cuisine** : De l'Antiquité au Moyen Âge · Renaissance et Grand Siècle · Le XVIIIe siècle et la naissance du restaurant · Le XIXe siècle, Carême et la grande cuisine · Escoffier et la cuisine classique · Fernand Point et la nouvelle cuisine · De la bistronomie à aujourd'hui
2. **Les chefs français** : Les fondateurs · L'âge classique · La nouvelle cuisine · Les contemporains · La nouvelle génération
3. **Les chefs du monde** : Europe · Moyen-Orient et Afrique · Asie · Amériques · Océanie
4. **Pâtissiers, boulangers et chocolatiers** : Les fondateurs · Les contemporains
5. **Concours, guides et distinctions** : Le concours des Meilleurs Ouvriers de France · Les grands MOF · Le Bocuse d'Or et les autres concours · Les guides (Michelin, Gault&Millau, 50 Best)

Classement principal : par spécialité, puis par époque. Les vues par pays et par spécialité sont dans l'annexe « Index des chefs et des recettes ».

### Livre IX — La cave et les boissons
1. **Le vin** : Vinification · Dégustation · Service du vin · Les grands cépages blancs · Les grands cépages rouges
2. **Les vins de France** : Alsace · Beaujolais · Bordeaux · Bourgogne · Champagne · Jura et Savoie · Languedoc et Roussillon · Loire · Provence et Corse · Rhône · Sud-Ouest
3. **Les vins du monde** : Europe · Amériques · Afrique du Sud · Océanie
4. **Les accords** : Principes · Mets et vins · Autres boissons
5. **Bières, cidres et autres fermentés** : Bières · Cidres et poirés · Saké et boissons fermentées du monde
6. **Spiritueux et liqueurs** : Eaux-de-vie de vin et de fruits · Whiskys · Rhums · Gins, vodkas et autres · Liqueurs et apéritifs · Cuisiner avec les alcools
7. **Les cocktails** : Techniques du bar · Cocktails classiques · Créations de grands bartenders
8. **Boissons chaudes** : Café · Thé · Chocolat chaud · Infusions et tisanes
9. **Sans alcool** : Jus, sirops et limonades · Cocktails sans alcool · Eaux

### Annexes
Dictionnaire (A à Z, illustré, avec l'anglais) · Températures et tables · Calendrier des saisons · Chronologie · Index des signes de qualité · Index des chefs et des recettes · Index par ingrédient · Bibliographie

L'outil « Index de A à Z » est fusionné avec le Dictionnaire, l'outil « Saisons » avec le Calendrier des saisons.

### Livre « Mes recettes »
Créé par l'appli à partir de tes données (tes recettes, « ma version » d'une recette du manuel). Jamais dans le dépôt.

## 3. Ce que deviennent les parties actuelles

| Aujourd'hui | Demain |
| --- | --- |
| Le métier → Le métier de chef → Concours et distinctions | Histoire et grands chefs → Concours, guides et distinctions |
| Le métier → Nutrition ; Anti-gaspi | Savoir-faire → Cuisine, santé et régimes ; Rien ne se perd |
| Le métier → Histoire de la cuisine | Histoire et grands chefs → Histoire de la cuisine |
| Produits → Plantes sauvages et fleurs (dans Épices) | Produits → Champignons, truffes et cueillette |
| Techniques → Pâtes fraîches et gnocchis (dans Cuissons) | Techniques → Farces, appareils et pâtes salées |
| Savoir-faire → La pâtisserie ; Boulangerie et viennoiserie | Livre IV — La pâtisserie et la boulangerie |
| Savoir-faire → Charcuterie et garde-manger | Savoir-faire → Charcuterie ; Conserves ; Traiteur et réception |
| Les cuisines → La France (nationale par style, 13 régions) | Livre VI — La cuisine française (par type de plat, ~30 provinces) |
| Les cuisines → Europe, Asie, Afrique et Moyen-Orient, Amériques | Livre VII — Les cuisines du monde (~42 cuisines) |
| Les cuisines → Courants transversaux | Végétal, santé, traiteur → Savoir-faire ; fusion → Cuisine moderne ; street food → Panorama du monde |
| Les chefs | Livre VIII — Histoire et grands chefs |
| Annexes (4 chapitres) | Annexes (8 chapitres) |
