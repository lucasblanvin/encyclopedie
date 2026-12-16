// Les styles de L'Encyclopédie et leurs variantes (décisions du 16/12/2026).
// Livre et Carnet : variantes de couleur. Bistrot, Brigade, Grimoire, Japonais : chaque variante est une
// mise en page complète (les « pistes » choisies sur les maquettes), avec sa police de titre.
// Chaque style a son fichier css/styles/<id>.css, en clair et en sombre ; la première variante est celle par défaut.
// Les deux couleurs de chaque variante servent seulement à l'aperçu dans les réglages.
export const STYLES = [
  { id: "livre", fond: "#f4eee2", nom: "Livre illustré", desc: "Gravures, lettrines, table des matières",
    variantes: [{ id: "bordeaux", nom: "Bordeaux et or", c: ["#7b2d26", "#9b7438"] }, { id: "sapin", nom: "Vert sapin et or", c: ["#2f4f3e", "#a8863f"] }, { id: "encre", nom: "Bleu encre et or", c: ["#23395b", "#a8863f"] }] },
  { id: "carnet", fond: "#e4d5b8", nom: "Carnet de chef", desc: "Kraft, fiches scotchées, notes manuscrites",
    variantes: [{ id: "terre", nom: "Terre cuite", c: ["#a8644a", "#3e6a49"] }, { id: "sapin", nom: "Vert sapin", c: ["#2f4a3a", "#b14f2b"] }, { id: "encre", nom: "Encre noire", c: ["#2b2724", "#b14f2b"] }] },
  { id: "bistrot", fond: "#262b28", nom: "Bistrot parisien", desc: "L'ardoise du jour, la vitrine dorée ou le zinc",
    variantes: [{ id: "ardoise", nom: "L'ardoise du jour", desc: "Craie sur tableau noir, cadre en chêne", c: ["#2b302d", "#e9c56a"] },
      { id: "vitrine", nom: "La vitrine dorée", desc: "Vert bouteille, lettres dorées, moleskine", c: ["#123a2e", "#d3a443"] },
      { id: "zinc", nom: "Zinc et mosaïque", desc: "Carrelage noir et blanc, plaques émaillées", c: ["#1d3f8f", "#b51d27"] }] },
  { id: "brigade", fond: "#c3c8cc", nom: "Brigade", desc: "L'inox, la passe ou le code couleur HACCP",
    variantes: [{ id: "inox", nom: "Inox brossé", desc: "Plaques rivetées, ruban d'étiqueteuse", c: ["#1d2125", "#e0531f"] },
      { id: "passe", nom: "La passe", desc: "Les fiches comme des bons sur le rail", c: ["#22262a", "#ff6a33"] },
      { id: "haccp", nom: "Code couleur HACCP", desc: "Couleurs des planches, bandes de sécurité", c: ["#c62828", "#f5c400"] }] },
  { id: "grimoire", fond: "#f1e9d4", nom: "Grimoire 1900", desc: "Le Guide de 1903, la reliure ou l'herbier",
    variantes: [{ id: "guide", nom: "Page du Guide 1903", desc: "Recettes numérotées, rubriques rouges, lettrines", c: ["#a3241c", "#2a1f14"] },
      { id: "reliure", nom: "Reliure cuir et dorure", desc: "Cuir, filets dorés, dos de livres", c: ["#4a2216", "#c9a24a"] },
      { id: "herbier", nom: "L'herbier", desc: "Étiquettes, scotch et sceaux de cire", c: ["#3f5a33", "#8d1f17"] }] },
  { id: "japonais", fond: "#f5f0e4", nom: "Japonais", desc: "Le washi, le noren ou l'izakaya",
    variantes: [{ id: "washi", nom: "Washi et encre", desc: "Titre vertical, cercle à l'encre, sceau rouge", c: ["#1c1b19", "#c23a2b"] },
      { id: "noren", nom: "Noren indigo", desc: "Rideau indigo, vagues seigaiha", c: ["#1f2f57", "#e2a93b"] },
      { id: "izakaya", nom: "Izakaya", desc: "Lanterne rouge, lattes de bois, laque", c: ["#16100d", "#d8432a"] }] },
];

// Anciens réglages (avant le 16/12/2026) → style et variante d'aujourd'hui.
export function migrerReglages(r) {
  if (!STYLES.some((s) => s.id === r.style)) r.style = "livre";
  const st = STYLES.find((s) => s.id === r.style);
  if (!r.variante || !st.variantes.some((v) => v.id === r.variante)) {
    let v = null;
    if (r.style === "livre" && r.teinte) v = { sapin: "sapin", encre: "encre" }[r.teinte];
    if (r.style === "carnet" && r.palette) v = { trio: "sapin", sobre: "encre" }[r.palette];
    if (r.style === "japonais" && r.variante === "indigo") v = "noren";
    r.variante = v || st.variantes[0].id;
  }
  return r;
}
