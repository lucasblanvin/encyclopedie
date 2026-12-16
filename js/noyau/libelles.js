// L'Encyclopédie — module noyau/libelles.js (découpé de l'ancien app.js le 16/12/2026).

// ───────────── Libellés ─────────────
const TYPES = {
  recette: "Recette", technique: "Technique", produit: "Produit", epice: "Épice", pays: "Pays",
  chef: "Portrait de chef", region: "Région", histoire: "Histoire", style: "Style de cuisine", fromage: "Fromage",
  vin: "Vin", dictionnaire: "Dictionnaire", article: "Article", carnet: "Carnet",
};
const SAISONS = { printemps: "Printemps", ete: "Été", automne: "Automne", hiver: "Hiver", "toute-annee": "Toute l'année" };
const ORDRE_SAISONS = ["printemps", "ete", "automne", "hiver", "toute-annee"];
const ALLERGENES = {
  gluten: "Gluten", crustaces: "Crustacés", oeufs: "Œufs", poissons: "Poissons", arachides: "Arachides",
  soja: "Soja", lait: "Lait", "fruits-a-coque": "Fruits à coque", celeri: "Céleri", moutarde: "Moutarde",
  sesame: "Sésame", sulfites: "Sulfites", lupin: "Lupin", mollusques: "Mollusques",
};
const SECTIONS = {
  science: "Pourquoi ça marche", hygiene: "Hygiène", histoire: "Histoire", critique: "Points critiques",
  astuce: "Astuce de chef", bp: "Palier BP", chef: "Palier Chef", temperatures: "Températures",
  adaptations: "Adaptations", sources: "Sources", examen: "À savoir pour l'examen", retenir: "À retenir",
  erreurs: "Erreurs fréquentes", criteres: "Critères de réussite", jury: "Questions du jury", dressage: "Dressage",
  variantes: "Variantes", versions: "Les versions", conservation: "Conservation", accords: "Accord",
  antigaspi: "Rien ne se perd", application: "Recettes d'application", videos: "Vidéos de référence",
  voir: "Voir aussi", durabilite: "Pêche responsable",
};
const META = {
  produit: [["famille", "Famille"]],
  epice: [["nom_botanique", "Nom botanique"], ["autres_noms", "Autres noms"], ["origine", "Origine"], ["famille_aromatique", "Famille aromatique"]],
  pays: [["continent", "Continent"]],
  chef: [["dates", "Dates"], ["pays", "Pays"], ["restaurants", "Restaurants"]],
  technique: [["usages", "Usages"]],
};

export { ALLERGENES, META, ORDRE_SAISONS, SAISONS, SECTIONS, TYPES };
