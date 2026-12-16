// Les styles de L'Encyclopédie et leurs variantes de couleur (décision du 16/12/2026).
// Chaque style a son fichier css/styles/<id>.css, en clair et en sombre ; la première variante est celle par défaut.
// Les deux couleurs de chaque variante servent seulement à l'aperçu dans les réglages.
export const STYLES = [
  { id: "livre", fond: "#f4eee2", nom: "Livre illustré", desc: "Gravures, lettrines, table des matières",
    variantes: [{ id: "bordeaux", nom: "Bordeaux et or", c: ["#7b2d26", "#9b7438"] }, { id: "sapin", nom: "Vert sapin et or", c: ["#2f4f3e", "#a8863f"] }, { id: "encre", nom: "Bleu encre et or", c: ["#23395b", "#a8863f"] }] },
  { id: "carnet", fond: "#e4d5b8", nom: "Carnet de chef", desc: "Kraft, fiches scotchées, notes manuscrites",
    variantes: [{ id: "terre", nom: "Terre cuite", c: ["#a8644a", "#3e6a49"] }, { id: "sapin", nom: "Vert sapin", c: ["#2f4a3a", "#b14f2b"] }, { id: "encre", nom: "Encre noire", c: ["#2b2724", "#b14f2b"] }] },
  { id: "bistrot", fond: "#1e2723", nom: "Bistrot parisien", desc: "Ardoise, craie, vert bouteille et laiton",
    variantes: [{ id: "bouteille", nom: "Vert bouteille", c: ["#1f4a3b", "#b8924a"] }, { id: "bordeaux", nom: "Bordeaux", c: ["#6e1f2a", "#b8924a"] }] },
  { id: "brigade", fond: "#eceff1", nom: "Brigade inox", desc: "Net et contrasté, lisible de loin en plein service",
    variantes: [{ id: "signal", nom: "Orange signal", c: ["#e0531f", "#1d2125"] }, { id: "acier", nom: "Bleu acier", c: ["#1f6fb2", "#1d2125"] }] },
  { id: "grimoire", fond: "#ece0c6", nom: "Grimoire 1900", desc: "Typographie ancienne, sépia, filets et rubriques",
    variantes: [{ id: "rubrique", nom: "Rouge de rubrique", c: ["#9e2a1c", "#3b2a1a"] }, { id: "sepia", nom: "Sépia", c: ["#6b4a2b", "#3b2a1a"] }] },
  { id: "japonais", fond: "#f6f3ec", nom: "Japonais épuré", desc: "Papier washi, encre noire, beaucoup d'espace",
    variantes: [{ id: "vermillon", nom: "Vermillon", c: ["#c23b22", "#1b1b1b"] }, { id: "indigo", nom: "Indigo", c: ["#264a73", "#1b1b1b"] }, { id: "matcha", nom: "Matcha", c: ["#5a7a3a", "#1b1b1b"] }] },
];

// Anciens réglages (avant le 16/12/2026) → style et variante d'aujourd'hui.
export function migrerReglages(r) {
  if (!STYLES.some((s) => s.id === r.style)) r.style = "livre";
  const st = STYLES.find((s) => s.id === r.style);
  if (!r.variante || !st.variantes.some((v) => v.id === r.variante)) {
    let v = null;
    if (r.style === "livre" && r.teinte) v = { sapin: "sapin", encre: "encre" }[r.teinte];
    if (r.style === "carnet" && r.palette) v = { trio: "sapin", sobre: "encre" }[r.palette];
    r.variante = v || st.variantes[0].id;
  }
  return r;
}
