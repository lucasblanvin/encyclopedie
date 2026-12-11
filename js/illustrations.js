// Illustrations de L'Encyclopédie : dessins au trait en SVG, qui prennent la couleur du texte
// (currentColor) et l'accent de l'ambiance (var(--accent2)). Aucune image externe : tout marche hors ligne.
(function () {
  const svg = (vb, corps, label) =>
    `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${corps}</svg>`;

  // Une icône par partie du manuel (24×24)
  const PARTIES = {
    "mode-emploi": '<path d="M4 5.5C7 4 10 4.5 12 6c2-1.5 5-2 8-.5V19c-3-1.5-6-1-8 .5-2-1.5-5-2-8-.5z"/><path d="M12 6v13.5"/>',
    metier: '<path d="M7 11c-2.5 0-3.5-1.8-3.5-3.3C3.5 5.6 5.3 4 7.3 4.4 8 3 9.8 2.5 12 2.5s4 .5 4.7 1.9c2-.4 3.8 1.2 3.8 3.3 0 1.5-1 3.3-3.5 3.3"/><path d="M7 11v8.5h10V11"/><path d="M7 16h10"/>',
    techniques: '<path d="M14.5 3.5c3 3 3 8.5-.5 12-1.6 1.6-3.4 2-4.6 1.6M14.5 3.5c-3 0-6.5 3-7.5 6.5-.6 2 .4 3.8 2.4 4.1"/><path d="M9.4 17.1L4 22.5"/>',
    produits: '<path d="M13 8.5c3 1.5 4 5 2.2 8.8-1.5 3.1-4 4.7-6.4 4.7-1.3 0-2-.7-2-2 0-2.4 1.6-4.9 4.7-6.4"/><path d="M13 8.5c-1-2.5 0-5 3-6M13 8.5c2.4-.8 5-.2 6.5 2.5M13.5 8.8c1.2-1.9 3.2-2.8 5.4-2.3"/>',
    epices: '<path d="M12 21c-.5-6 1-11 6-15-6 0-10.5 4-11 9.5"/><path d="M12 21c-3.5-1-6-3.3-6.8-6"/><path d="M9 13c1.5 0 3 .5 4.5 2"/>',
    fromages: '<path d="M3 16.5L14.5 6 21 11.5v5.5H3z"/><path d="M3 16.5h18"/><circle cx="9" cy="13.8" r="1.1"/><circle cx="15.5" cy="13" r="1.4"/><circle cx="17" cy="16.9" r=".01"/>',
    charcuterie: '<path d="M5 18.5c-2-2-2-6 1-9.5 3.5-4 8.5-6 12-4 2.4 1.4 2 5-.6 8.4-3.3 4.4-9 7-12.4 5.1z"/><path d="M18 5l2.5-2.5"/><circle cx="10" cy="12" r=".9"/><circle cx="13.5" cy="10" r=".9"/><circle cx="12" cy="14.5" r=".9"/>',
    fermentation: '<path d="M7 3.5h10M8 3.5v3l-2 3V20a1.5 1.5 0 001.5 1.5h9A1.5 1.5 0 0018 20V9.5l-2-3v-3"/><path d="M6 13h12"/><circle cx="10" cy="16.5" r="1"/><circle cx="13.5" cy="15.5" r=".7"/><circle cx="12.5" cy="18.5" r=".6"/>',
    patisserie: '<path d="M4 20h16M5 20v-7.5h14V20"/><path d="M5 15.5c1.5 1 2.5 1 3.5 0s2.5-1 3.5 0 2.5 1 3.5 0 2.5-1 3.5 0"/><path d="M12 12.5V8.5M12 8.5c-1 0-1.6-.9-1.3-1.9L12 3l1.3 3.6c.3 1-.3 1.9-1.3 1.9z"/>',
    france: '<path d="M4 11.5h16"/><path d="M5 11.5c0 5 3 8 7 8s7-3 7-8"/><path d="M3 10c0-1 .8-1.5 2-1.5h14c1.2 0 2 .5 2 1.5"/><path d="M10.5 8.5c0-1.2.7-2 1.5-2s1.5.8 1.5 2"/><path d="M9 5c-.8-1.2.6-1.8-.2-3M12.5 4.6c-.8-1.2.6-1.8-.2-3M16 5c-.8-1.2.6-1.8-.2-3"/>',
    monde: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-2.6 2.6-2.6 14.4 0 17M12 3.5c2.6 2.6 2.6 14.4 0 17"/>',
    moderne: '<path d="M9.5 3.5h5M10.5 3.5v5.5L5 19a1.6 1.6 0 001.4 2.5h11.2A1.6 1.6 0 0019 19l-5.5-10V3.5"/><path d="M7.5 15h9"/><circle cx="10.5" cy="17.8" r=".8"/><circle cx="13.5" cy="17" r=".6"/>',
    chefs: '<path d="M7 12.5c-2.5 0-3.5-1.8-3.5-3.3C3.5 7.1 5.3 5.5 7.3 5.9 8 4.5 9.8 4 12 4s4 .5 4.7 1.9c2-.4 3.8 1.2 3.8 3.3 0 1.5-1 3.3-3.5 3.3"/><path d="M7 12.5v7h10v-7"/><path d="M12 14.5l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2L9.1 16.6l2-.3z" stroke-width="1.1"/>',
    "metier-chef": '<path d="M8 4.5H6.5A1.5 1.5 0 005 6v14a1.5 1.5 0 001.5 1.5h11A1.5 1.5 0 0019 20V6a1.5 1.5 0 00-1.5-1.5H16"/><path d="M8.5 3h7v3h-7z"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
    boissons: '<path d="M7 3h10c.5 4.5-.5 8.5-5 9.5C7.5 11.5 6.5 7.5 7 3z"/><path d="M12 12.5v8M8.5 21h7"/><path d="M7.2 7h9.6"/>',
    styles: '<path d="M12 3.5c-5 0-8.5 3.4-8.5 7.8 0 3.3 2.4 5.2 4.9 5.2 1.4 0 1.9 1 1.6 2.2-.4 1.7.7 2.8 2.4 2.8 4.6 0 8.1-3.8 8.1-8.8 0-5.2-3.8-9.2-8.5-9.2z"/><circle cx="8" cy="10.5" r="1.2"/><circle cx="11.5" cy="7.5" r="1.2"/><circle cx="15.5" cy="9" r="1.2"/>',
    annexes: '<path d="M5 4.5h11.5L19 7v12.5H5z"/><path d="M16.5 4.5V7H19"/><path d="M8 10h8M8 13h8M8 16h5"/>',
  };

  // Une grande illustration par type de fiche (120×90)
  const TYPES = {
    article: '<rect x="34" y="14" width="52" height="68" rx="4"/><rect x="48" y="9" width="24" height="10" rx="3"/><path d="M44 34l4 4 7-8M44 50l4 4 7-8M44 66l4 4 7-8" stroke-width="1.6"/><path d="M62 35h16M62 51h16M62 67h12" stroke-width="1.4"/><path d="M92 74c4-6 10-6 14 0" stroke-width="1"/><path d="M99 52v-14M94 43l5-5 5 5" stroke-width="1.2"/>',

    recette: '<ellipse cx="60" cy="56" rx="52" ry="17"/><ellipse cx="60" cy="53" rx="39" ry="11.5" stroke-width="1"/><circle cx="47" cy="51" r="5"/><circle cx="60" cy="49" r="5.5"/><circle cx="72" cy="52" r="4.5"/><circle cx="54" cy="56" r="2.6" stroke="var(--accent2)"/><circle cx="67" cy="57" r="2.6" stroke="var(--accent2)"/><path d="M42 46c1.2-1.6 3-1.6 4 0M74 47c1.2-1.6 3-1.6 4 0" stroke="var(--accent2)"/><path d="M56 30c-3-4 2-6-1-10M65 29c-3-4 2-6-1-10" stroke="var(--accent2)" stroke-width="1.1"/><path d="M8 82h104" stroke-width="1"/>',
    technique: '<path d="M74 10c12 12 12 30-2 42-6 6-13 8-18 6M74 10c-12 0-26 12-30 26-2 8 2 15 10 16"/><path d="M62 22c6 6 6 16-1 22M56 18c-6 4-10 11-10 18" stroke-width="1"/><path d="M54 58L28 84"/><path d="M84 66c6 2 10 6 12 12M90 60c3 0 6 1 8 3" stroke="var(--accent2)"/>',
    produit: '<path d="M22 46h76l-8 32H30z"/><path d="M30 46c0-16 13-28 30-28s30 12 30 28"/><path d="M38 60h44M36 70h48" stroke-width="1"/><circle cx="45" cy="38" r="7" stroke="var(--accent2)"/><path d="M62 40c4-10 14-12 20-8-4 8-12 11-20 8z" stroke="var(--accent2)"/>',
    epice: '<path d="M60 84c-2-26 4-46 26-62-26 0-44 18-46 40"/><path d="M60 84c-14-4-24-14-28-26"/><path d="M48 52c6 0 12 2 18 8M44 64c5 0 9 1 13 4" stroke-width="1"/><path d="M84 66l6-4 6 4-2 7h-8z M90 62v-4" stroke="var(--accent2)"/>',
    pays: '<circle cx="60" cy="46" r="34"/><path d="M26 46h68M60 12c-11 10-11 58 0 68M60 12c11 10 11 58 0 68M31 30h58M31 62h58" stroke-width="1"/><path d="M92 18l6-6M96 22l6-2" stroke="var(--accent2)"/>',
    chef: '<path d="M38 46c-10 0-14-7-14-13 0-8 7-14 15-12.5 3-5.5 10-7.5 21-7.5s18 2 21 7.5c8-1.5 15 4.5 15 12.5 0 6-4 13-14 13"/><path d="M38 46v32h44V46"/><path d="M38 64h44" stroke-width="1"/><path d="M60 52l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z" stroke="var(--accent2)"/>',
    fromage: '<path d="M14 64L68 22l38 30v18H14z"/><path d="M14 64h92" stroke-width="1"/><circle cx="44" cy="54" r="4"/><circle cx="72" cy="48" r="5.5"/><circle cx="86" cy="62" r="3.5"/>',
    vin: '<path d="M42 10h36c2 20-2 36-18 40-16-4-20-20-18-40z"/><path d="M60 50v26M46 80h28"/><path d="M43 26h34" stroke="var(--accent2)"/>',
    region: '<path d="M36 18l22-6 26 10 6 22-10 28-30 8-20-16 4-24z"/><circle cx="62" cy="44" r="3" stroke="var(--accent2)"/>',
    style: '<path d="M60 14c-24 0-40 16-40 36 0 15 11 24 23 24 7 0 9 5 8 10"/><circle cx="40" cy="44" r="5"/><circle cx="56" cy="30" r="5"/><circle cx="76" cy="36" r="5" stroke="var(--accent2)"/>',
  };

  // Dessins propres à certaines fiches (160×110). Une fiche sans dessin prend celui de son type.
  const FICHES = {
    "blanquette-de-veau": '<path d="M30 58h100M36 58c0 20 16 32 44 32s44-12 44-32"/><path d="M42 66c4 10 16 16 38 16" stroke-width=".8"/><path d="M24 54c0-5 5-7 10-7h92c5 0 10 2 10 7"/><path d="M72 47c0-5 4-8 8-8s8 3 8 8"/><path d="M18 60c-7 0-9-5-3-7M142 60c7 0 9-5 3-7"/><path d="M64 32c-5-7 3-10-1-17M80 30c-5-8 4-11-1-19M96 32c-5-7 3-10-1-17" stroke="var(--accent2)" class="fumee"/><path d="M10 100h140" stroke-width=".8"/><path d="M118 96c6-10 14-12 20-11M126 90c2 0 5 1 6 4" stroke="var(--accent)"/>',
    "sauce-hollandaise": '<path d="M28 60h70v14c0 10-8 18-18 18H46c-10 0-18-8-18-18z"/><path d="M98 64h40"/><path d="M34 60c6-6 14-8 24-8s18 2 24 8" stroke-width=".8"/><path d="M106 18c10 10 10 26-2 36-5 5-11 6-15 5M106 18c-10 0-22 10-25 22-2 7 2 12 8 13" stroke="var(--accent2)"/><path d="M89 53L76 70" stroke="var(--accent2)"/><path d="M14 100h132" stroke-width=".8"/><path d="M50 74c4 3 10 3 14 0" stroke="var(--accent)" stroke-width="1"/>',
    oeuf: '<path d="M62 40c-14 0-22 18-22 30 0 12 10 20 22 20s22-8 22-20c0-12-8-30-22-30z"/><path d="M44 72h36l-4 18H48z"/><path d="M40 90h44" /><path d="M104 66c0-14 8-28 18-28s18 14 18 28-8 22-18 22-18-8-18-22z" stroke-width="1"/><path d="M104 64l6 4 5-6 6 6 5-5 6 5 6-4" stroke="var(--accent)"/><circle cx="122" cy="74" r="6" stroke="var(--accent2)"/><path d="M14 100h132" stroke-width=".8"/>',
    safran: '<path d="M80 100V60"/><path d="M80 60c-8-4-18-16-16-30 10 2 16 12 16 22M80 60c8-4 18-16 16-30-10 2-16 12-16 22M80 52c-4-8-4-20 0-30 4 10 4 22 0 30"/><path d="M80 60l-8-22M80 60l1-26M80 60l9-22" stroke="var(--accent)" stroke-width="1.6"/><path d="M80 80c-10-4-20-2-26 4M80 86c10-6 22-4 28 2" stroke-width="1"/><path d="M118 86c8 0 14 4 16 10H102c2-6 8-10 16-10z" stroke="var(--accent2)"/><path d="M112 90l3-4M118 89l1-5M124 90l-1-4" stroke="var(--accent)" stroke-width="1.1"/><path d="M14 100h132" stroke-width=".8"/>',
    japon: '<path d="M36 64h70c0 18-14 28-35 28S36 82 36 64z"/><path d="M40 64c6-8 18-12 31-12s25 4 31 12" stroke-width=".8"/><path d="M60 50c-4-5 2-8-1-13M74 48c-4-5 2-8-1-13" stroke="var(--accent2)"/><path d="M96 38l42 34M100 34l42 34" /><path d="M116 22h34M120 22v22M146 22v22M114 30h38" stroke="var(--accent)"/><path d="M14 100h132" stroke-width=".8"/><path d="M58 92h26" />',
    "auguste-escoffier": '<path d="M56 46c-9 0-13-6-13-12 0-8 7-13 14-11 3-5 10-7 23-7s20 2 23 7c7-2 14 3 14 11 0 6-4 12-13 12"/><path d="M56 46v10h48V46"/><path d="M58 60c0 14 10 24 22 24s22-10 22-24"/><path d="M66 74c4-3 9-3 14 0 5-3 10-3 14 0" stroke="var(--accent)"/><path d="M50 100c4-10 16-14 30-14s26 4 30 14"/><path d="M72 88l8 8 8-8" stroke="var(--accent2)"/><circle cx="72" cy="66" r="1.2"/><circle cx="88" cy="66" r="1.2"/>',
  };
  // Gravures ombrées par hachures (300×190), pour le grand en-tête des fiches.
  const hach = '<defs><pattern id="hf" patternUnits="userSpaceOnUse" width="3" height="3" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="3" stroke="currentColor" stroke-width=".65"/></pattern><pattern id="hf2" patternUnits="userSpaceOnUse" width="2.2" height="2.2" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="2.2" stroke="currentColor" stroke-width=".55"/></pattern></defs>';
  const GRAVURES = {
    "blanquette-de-veau": hach + '<ellipse cx="150" cy="168" rx="128" ry="12" fill="url(#hf2)" stroke="none" opacity=".5"/><ellipse cx="150" cy="110" rx="132" ry="46"/><ellipse cx="150" cy="104" rx="98" ry="30" stroke-width="1.1"/><path d="M248 110c-6 26-46 44-98 44 50 0 96-18 102-44z" fill="url(#hf)" stroke="none"/><path d="M58 106c14-14 50-22 92-22s78 8 92 22c-16 12-52 20-92 20s-76-8-92-20z" fill="var(--hero-fond, transparent)" stroke-width=".8"/><circle cx="116" cy="102" r="13" stroke-width="1.2"/><path d="M106 108c4 4 12 5 18 1" stroke-width=".8"/><circle cx="150" cy="96" r="14" stroke-width="1.2"/><circle cx="184" cy="104" r="12" stroke-width="1.2"/><path d="M140 102c6 6 16 6 22 0M176 110c4 3 10 3 14 0" stroke-width=".8"/><circle cx="132" cy="114" r="6" stroke="var(--accent2)" stroke-width="1.1"/><circle cx="168" cy="116" r="6" stroke="var(--accent2)" stroke-width="1.1"/><path d="M104 92c2-4 6-4 9 0M192 94c2-4 6-4 9 0M150 80l4-5" stroke="#3e6a49" stroke-width="1.1"/><path d="M140 60c-6-8 4-12-2-21M158 58c-6-9 5-13-1-23" stroke="var(--accent2)" stroke-width="1" class="fumee"/><path d="M262 150l24-30M268 152l24-30" stroke-width="1.2"/>',
  };

  const culDeLampe = svg("0 0 160 40", '<path d="M80 6c-6 0-10 6-18 6 8 0 12 6 18 6s10-6 18-6c-8 0-12-6-18-6z"/><path d="M20 12h36M104 12h36" stroke-width=".9"/><path d="M62 22c8 4 12 10 18 14 6-4 10-10 18-14" stroke-width="1"/><circle cx="80" cy="36" r="1.6" fill="currentColor"/><path d="M46 16c-6 4-14 4-20 0M114 16c6 4 14 4 20 0" stroke="var(--accent2)" stroke-width=".9"/>');

  const ornement = svg("0 0 120 14", '<path d="M0 7h46M74 7h46"/><path d="M60 2c-5 0-8 5-14 5 6 0 9 5 14 5s8-5 14-5c-6 0-9-5-14-5z"/>');

  const gravureAccueil = svg("0 0 210 118",
    '<path d="M48 70h114M54 70c0 22 18 34 51 34s51-12 51-34"/><path d="M60 78c4 12 18 19 45 19M66 86c6 6 16 9 30 10" stroke-width=".8"/>' +
    '<path d="M40 66c0-6 6-8 12-8h106c6 0 12 2 12 8"/><path d="M96 58c0-6 4-9 9-9s9 3 9 9"/><path d="M30 72c-8 0-10-6-4-8M180 72c8 0 10-6 4-8"/>' +
    '<path d="M88 40c-6-8 4-12-2-20M105 38c-6-9 5-13-1-22M122 40c-6-8 4-12-2-20" stroke="var(--accent2)" class="fumee"/>' +
    '<path d="M14 100c10-16 22-20 30-18M18 92c4 0 8 2 9 6M26 86c4 0 7 3 7 7" stroke="var(--accent)"/>' +
    '<path d="M196 100c-10-16-22-20-30-18M192 92c-4 0-8 2-9 6M184 86c-4 0-7 3-7 7" stroke="var(--accent)"/><path d="M20 108h170" stroke-width=".8"/>',
    "Gravure d'une cocotte fumante entourée d'herbes");

  const ROMAINS = [["M", 1000], ["CM", 900], ["D", 500], ["CD", 400], ["C", 100], ["XC", 90], ["L", 50], ["XL", 40], ["X", 10], ["IX", 9], ["V", 5], ["IV", 4], ["I", 1]];
  function romain(n) {
    if (!n) return "0";
    let r = "";
    for (const [s, v] of ROMAINS) while (n >= v) { r += s; n -= v; }
    return r;
  }

  // Une couleur par partie (magazine, onglets du carnet)
  const COULEURS = ["#7a6a58", "#c9603f", "#23395b", "#6e8b6b", "#d9a441", "#c7a24a", "#a8321f", "#5b7a99",
    "#d0748c", "#7b2d26", "#2e6e8e", "#6b4a7a", "#3c5a4b", "#8c6f34", "#7a3d5c", "#e04a2b", "#4a4038"];

  // Palettes au choix dans les réglages (couleurs des parties)
  const PALETTES = {
    douce: ["#8a7d6c", "#b8714f", "#5f7385", "#7f9473", "#c49a52", "#a9875c", "#9b5a4c", "#6f8a87", "#b07a86", "#8a4f45", "#4f7186", "#7d6588", "#5a6e5a", "#8f7a4f", "#86607a", "#c07a5a", "#6b6058"],
    trio: ["#2f4a3a", "#b0643f", "#b8955a"],
    sobre: ["#2b2724"],
    nature: ["#6b7a3a", "#c98f2a", "#8c2f4b", "#7a4a2b", "#a4552e", "#3f5a3a", "#9a7b3c", "#5b3a4a"],
    vives: COULEURS,
  };
  window.ILLU = {
    partie: (id) => svg("0 0 24 24", PARTIES[id] || PARTIES.annexes),
    type: (t) => svg("0 0 120 90", TYPES[t] || TYPES.recette),
    fiche: (id, t) => (GRAVURES[id] ? svg("0 0 300 190", GRAVURES[id], "Gravure") : FICHES[id] ? svg("0 0 160 110", FICHES[id]) : svg("0 0 120 90", TYPES[t] || TYPES.recette)),
    culDeLampe: () => culDeLampe,
    ornement: () => ornement,
    gravure: () => gravureAccueil,
    romain,
    couleur: (n) => { const l = PALETTES[document.documentElement.dataset.palette] || PALETTES.douce; return l[(n || 0) % l.length]; },
  };
})();
