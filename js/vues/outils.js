// Outils de L'Encyclopédie : liste de courses, menus, convertisseur, index A-Z, calendrier des saisons.
import { ENC as E } from "../noyau/enc.js";
import { $, $$, esc, fiche, index, toast } from "../noyau/base.js";
import { titre } from "../noyau/navigation.js";

// ───────────── Rayons, pour ranger la liste de courses ─────────────
const RAYONS = [
  ["Boucherie, volaille", /veau|boeuf|bœuf|agneau|porc|volaille|poulet|canard|magret|lard|jambon|viande|tendron|epaule|ris |rognon|foie/],
  ["Poissonnerie", /poisson|bar |sole|turbot|saumon|cabillaud|moule|huitre|crevette|langoustine|homard|saint-jacques|lotte|seiche|poulpe/],
  ["Fruits et légumes", /carotte|oignon|echalote|ail|poireau|celeri|champignon|tomate|pomme|citron|orange|herbe|persil|cerfeuil|estragon|salade|courgette|aubergine|poivron|chou|navet|panais|salsifis|legume|fruit|gingembre|bouquet garni/],
  ["Crèmerie", /beurre|creme|lait|oeuf|jaune|blanc d|fromage|yaourt/],
  ["Épicerie", /farine|sucre|sel|poivre|muscade|epice|huile|vinaigre|fecule|riz|pate|semoule|miel|chocolat|safran|girofle|moutarde|sauce soja|miso/],
  ["Boissons, cave", /vin|biere|cidre|alcool|cognac|armagnac|porto|sake/],
];
function rayon(nom) {
  const n = E.normaliser(nom);
  for (const [r, re] of RAYONS) if (re.test(n)) return r;
  return "Divers";
}
const BASE = { g: ["g", 1], kg: ["g", 1000], mL: ["mL", 1], cL: ["mL", 10], dL: ["mL", 100], L: ["mL", 1000] };

// Ajoute les ingrédients d'une recette à la liste, en fusionnant les doublons.
E.ajouterCourses = function (f, facteur) {
  const S = E.S;
  let n = 0;
  for (const g of f.recette.ingredients) for (const it of g.items) {
    if (/^(eau|fond de cuisson)/i.test(it.nom)) continue;
    const nom = it.nom.replace(/\s*\((oignons|champignons|roux)\)\s*/i, "").trim();
    const [u, mult] = BASE[it.unite] || [it.unite || "pièce", 1];
    const qte = it.qte == null ? null : it.qte * mult * facteur;
    const cle = E.normaliser(nom) + "|" + u;
    const exist = S.courses.find((c) => c.cle === cle && !c.fait);
    if (exist) { if (qte != null) exist.qte = (exist.qte || 0) + qte; if (!exist.pour.includes(f.titre)) exist.pour.push(f.titre); }
    else S.courses.push({ cle, nom, qte, unite: u, rayon: rayon(nom), pour: [f.titre], fait: false });
    n++;
  }
  E.sauver();
  toast(`${n} ingrédients ajoutés à la liste de courses`, { label: "Voir", fn: () => (location.hash = "#/courses") });
};

function fmt(c) {
  if (c.qte == null) return "";
  return E.quantite({ qte: c.qte, unite: c.unite === "pièce" ? "" : c.unite }, 1);
}

// ───────────── Hub des outils ─────────────
E.routes.outils = async function () {
  E.titre("Outils"); E.onglet("outils");
  const S = E.S;
  const reste = S.courses.filter((c) => !c.fait).length;
  const outils = [
    ["courses", "Liste de courses", reste ? `${reste} article${reste > 1 ? "s" : ""} à acheter` : "Vide pour l'instant", '<path d="M4 5h2l2 11h10l2-8H7"/><circle cx="9.5" cy="19.5" r="1.2"/><circle cx="16.5" cy="19.5" r="1.2"/>'],
    ["menus", "Menus", S.menus.length ? `${S.menus.length} menu${S.menus.length > 1 ? "s" : ""}` : "Composer un repas, un entraînement CAP", '<path d="M6 3.5h12v17H6z"/><path d="M9 8h6M9 11.5h6M9 15h4"/>'],
    ["convertisseur", "Convertisseur", "Volumes, poids, fours, moules", '<path d="M4 8h13l-3-3M20 16H7l3 3"/>'],
    ["avec", "Que cuisiner avec…", "Les recettes faisables avec ce que tu as", '<path d="M5 11h14l-1.5 8.5h-11z"/><path d="M9 11V7a3 3 0 016 0v4"/>'],
    ["prix", "Coût et prix de vente", "Coefficient, TVA, marge, ratio matière", '<path d="M5 19V5M5 19h14"/><path d="M8 15l3-4 3 2 4-6"/>'],
    ["coeur", "Température à cœur", "Les repères au thermomètre, en un coup d'œil", '<path d="M10 4v10.5a3.5 3.5 0 103 0V4a1.5 1.5 0 00-3 0z"/>'],
    ["salaison", "Salaison", "Sel, sucre, sel nitrité, perte au séchage", '<path d="M7 9l1-4h8l1 4M6 9h12l-1 11H7z"/>'],
    ["index", "Index et dictionnaire", "Toutes les fiches et tous les mots, de A à Z", '<path d="M5 19l4-14 4 14M6.2 15h5.6M15 6h5l-5 8h5"/>'],
    ["saisons", "Calendrier des saisons", "Ce qui est bon, mois par mois", '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4"/>'],
    ["minuteur", "Minuteur libre", S.minuteurs.length ? `${S.minuteurs.length} en cours` : "Sans recette, de 1 min à 48 h", '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'],
    ["favoris", "Favoris et historique", `${S.favoris.length} favori${S.favoris.length > 1 ? "s" : ""}`, '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>'],
  ];
  E.principal.innerHTML = `<header class="partie-tete"><span class="sur-titre">La boîte à outils</span><h2 class="grand-titre">Outils</h2></header>
    <div class="grille-outils">${outils.map(([id, t, d, ic], i) => `<a class="carte-outil" href="#/${id}" style="--i:${i}">
      <span class="co-icone"><svg viewBox="0 0 24 24">${ic}</svg></span><span class="co-titre">${t}</span><span class="co-desc">${esc(d)}</span></a>`).join("")}</div>`;
};

// Minuteur libre : la carte ouvre le dialogue, sans changer de page.
document.addEventListener("click", (e) => {
  const a = e.target.closest('a.carte-outil[href="#/minuteur"]');
  if (!a) return;
  e.preventDefault();
  E.minuteurLibre();
});
E.routes.minuteur = async function () { location.replace("#/outils"); E.minuteurLibre(); };

// ───────────── Liste de courses ─────────────
E.routes.courses = async function () {
  E.titre("Liste de courses"); E.onglet("outils");
  const S = E.S;
  const parRayon = {};
  S.courses.forEach((c, i) => (parRayon[c.rayon] = parRayon[c.rayon] || []).push([c, i]));
  const ordre = [...RAYONS.map((r) => r[0]), "Divers"].filter((r) => parRayon[r]);
  E.principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Liste de courses</h2></header>
    <form class="ajout-ligne" id="ajout-course"><input name="t" class="champ" placeholder="Ajouter un article…" aria-label="Ajouter un article" autocomplete="off"><button class="btn btn-plein">Ajouter</button></form>
    ${S.courses.length ? ordre.map((r) => `<section class="bloc rayon"><h3 class="bloc-titre">${r}</h3><ul class="liste-courses">
      ${parRayon[r].map(([c, i]) => `<li class="${c.fait ? "fait" : ""}"><label class="case"><input type="checkbox" data-i="${i}" ${c.fait ? "checked" : ""}>
        <span class="q">${fmt(c)}</span><span class="n">${esc(c.nom)}${c.pour.length ? `<small>${esc(c.pour.join(", "))}</small>` : ""}</span></label></li>`).join("")}
    </ul></section>`).join("") : `<div class="vide"><p>La liste est vide.</p><p class="discret">Sur une recette, touche « Liste de courses » pour y ajouter ses ingrédients, aux quantités choisies.</p></div>`}
    ${S.courses.length ? `<div class="actions"><button class="btn" id="partager">Partager</button><button class="btn" id="vider-faits">Retirer les articles cochés</button><button class="btn btn-discret" id="tout-vider">Tout effacer</button></div>` : ""}`;
  $("#ajout-course").onsubmit = (e) => {
    e.preventDefault();
    const t = e.target.t.value.trim();
    if (!t) return;
    S.courses.push({ cle: E.normaliser(t) + "|", nom: t, qte: null, unite: "", rayon: rayon(t), pour: [], fait: false });
    E.sauver(); E.routes.courses();
  };
  $$(".liste-courses input").forEach((c) => c.onchange = () => { S.courses[+c.dataset.i].fait = c.checked; c.closest("li").classList.toggle("fait", c.checked); E.sauver(); });
  const p = $("#partager");
  if (p) p.onclick = async () => {
    const texte = "Liste de courses\n" + ordre.map((r) => "\n" + r + "\n" + parRayon[r].filter(([c]) => !c.fait).map(([c]) => `- ${fmt(c)} ${c.nom}`.replace("-  ", "- ")).join("\n")).join("\n");
    try { if (navigator.share) await navigator.share({ title: "Liste de courses", text: texte }); else { await navigator.clipboard.writeText(texte); toast("Liste copiée"); } } catch (e) {}
  };
  const v = $("#vider-faits"); if (v) v.onclick = () => { S.courses = S.courses.filter((c) => !c.fait); E.sauver(); E.routes.courses(); };
  const tv = $("#tout-vider"); if (tv) tv.onclick = () => { S.courses = []; E.sauver(); E.routes.courses(); };
};

// ───────────── Menus ─────────────
E.ajouterMenu = function (f) {
  const S = E.S;
  const d = $("#dialogue");
  d.innerHTML = `<form method="dialog" class="dlg"><h3>Ajouter à un menu</h3><p class="discret">${esc(f.titre)}</p>
    ${S.menus.length ? `<div class="choix-menus">${S.menus.map((m, i) => `<label class="case"><input type="radio" name="m" value="${i}" ${i === 0 ? "checked" : ""}><span>${esc(m.nom)} <small>(${m.fiches.length})</small></span></label>`).join("")}</div>` : ""}
    <label class="case"><input type="radio" name="m" value="nouveau" ${S.menus.length ? "" : "checked"}><span>Nouveau menu</span></label>
    <input name="nom" class="champ" placeholder="Nom du menu (ex. Entraînement CAP n° 1)" style="width:100%;margin-top:8px">
    <div class="dlg-actions"><button value="non" class="btn btn-discret">Annuler</button><button value="oui" class="btn btn-plein">Ajouter</button></div></form>`;
  d.showModal();
  d.onclose = () => {
    if (d.returnValue !== "oui") return;
    const form = $("form", d);
    const choix = form.m.value;
    let m;
    if (choix === "nouveau") { m = { nom: form.nom.value.trim() || "Menu " + (S.menus.length + 1), type: "maison", fiches: [] }; S.menus.push(m); }
    else m = S.menus[+choix];
    if (!m.fiches.includes(f.id)) m.fiches.push(f.id);
    E.sauver(); toast(`Ajouté à « ${m.nom} »`, { label: "Voir", fn: () => (location.hash = "#/menus") });
  };
};

// Rétroplanning (décision 2-69) : de l'heure de service à l'heure de début de chaque tâche.
// Chaque recette finit à l'heure de service ; ses tâches suivent sa progression, ou un bloc unique (temps total).
function retroplanning(fiches, service) {
  const [hh, mm] = service.split(":").map(Number);
  const fin = hh * 60 + mm;
  const lignes = [];
  for (const f of fiches) {
    const r = f.recette;
    const prog = r.progression && r.progression.length ? r.progression : null;
    if (prog) {
      const fr = Math.max(...prog.map((t) => t.debut + t.duree));
      for (const t of prog) lignes.push({ id: f.id, recette: f.titre, tache: t.tache, min: fin - fr + t.debut, d: t.duree });
    } else {
      const d = r.temps_total || r.temps_actif || 60;
      lignes.push({ id: f.id, recette: f.titre, tache: "Toute la recette", min: fin - d, d, approx: true });
    }
  }
  const h = (v) => { const j = Math.floor(v / 1440); const x = ((v % 1440) + 1440) % 1440; return `${Math.floor(x / 60)} h ${String(x % 60).padStart(2, "0")}${j === -1 ? " (veille)" : j < -1 ? ` (J${j})` : ""}`; };
  const du = (m) => (m >= 2880 ? `${Math.round(m / 1440)} j` : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}` : `${m} min`);
  return lignes.sort((a, b) => a.min - b.min).map((x) => ({ ...x, heure: h(x.min), duree: du(x.d) }));
}
E.retroplanning = retroplanning;

E.routes.menus = async function () {
  E.titre("Menus"); E.onglet("outils");
  const S = E.S;
  const idx = await E.index();
  const parId = Object.fromEntries(idx.map((f) => [f.id, f]));
  const couts = {};
  for (const m of S.menus) {
    let total = 0, complet = true;
    for (const id of m.fiches) {
      try {
        const f = await E.fiche(id);
        if (!f.recette) continue;
        for (const g of f.recette.ingredients) for (const it of g.items) {
          const q = E.quantiteFT(it, 1);
          if (!q.n) continue;
          const p = S.prix[E.normaliser(it.nom) + "|" + q.u];
          if (p == null) complet = false; else total += p * q.n;
        }
      } catch (e) {}
    }
    couts[m.nom] = { total, complet };
  }
  E.principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Menus</h2></header>
    ${S.menus.length ? S.menus.map((m, i) => `<section class="bloc carte-menu"><h3 class="bloc-titre">${esc(m.nom)}
        <button class="btn-texte" data-suppr="${i}">Supprimer</button></h3>
      ${m.fiches.length ? `<ol class="menu-plats">${m.fiches.map((id, j) => `<li><a href="#/fiche/${id}">${esc(parId[id] ? parId[id].titre : id)}</a>
        <button class="btn-texte" data-retirer="${i}:${j}" aria-label="Retirer">retirer</button></li>`).join("")}</ol>` : `<p class="discret">Aucun plat.</p>`}
      <p class="discret">Coût matière : ${couts[m.nom].total ? E.nombre(couts[m.nom].total, 2) + " €" + (couts[m.nom].complet ? "" : " (prix incomplets)") : "saisis des prix dans les fiches techniques"}</p>
      ${m.fiches.length ? `<details class="retro" data-retro="${i}"><summary>Rétroplanning et cuisson du menu</summary>
        <label class="prog-debut">Heure de service <input type="time" data-service="${i}" value="${esc(m.service || "12:00")}"></label>
        <div class="retro-liste" id="retro-${i}"></div></details>` : ""}
      <div class="actions"><button class="btn" data-courses="${i}">Tout mettre en liste de courses</button>
        ${m.fiches.length ? `<button class="btn btn-plein" data-cuisiner="${i}">Cuisiner ce menu</button><button class="btn" data-pdf="${i}">PDF du menu</button>` : ""}</div></section>`).join("")
      : `<div class="vide"><p>Aucun menu.</p><p class="discret">Sur une recette, touche « Ajouter à un menu » : repas maison, entraînement à l'épreuve du CAP ou menu dégustation.</p></div>`}`;
  $$("[data-suppr]").forEach((b) => b.onclick = () => { S.menus.splice(+b.dataset.suppr, 1); E.sauver(); E.routes.menus(); });
  $$("[data-retirer]").forEach((b) => b.onclick = () => { const [i, j] = b.dataset.retirer.split(":").map(Number); S.menus[i].fiches.splice(j, 1); E.sauver(); E.routes.menus(); });
  const dessinerRetro = async (i) => {
    const m = S.menus[i];
    const fs = (await Promise.all(m.fiches.map((id) => E.fiche(id).catch(() => null)))).filter((f) => f && f.recette);
    const t = retroplanning(fs, m.service || "12:00");
    $("#retro-" + i).innerHTML = t.length ? `<ol class="prog-liste">${t.map((x) => `<li><span class="prog-h">${x.heure}</span><span class="prog-d">${x.duree}</span>
      <span class="prog-t"><b>${esc(x.recette)}</b> · ${mdEnLigne(x.tache)}</span></li>`).join("")}</ol>
      ${t.some((x) => x.approx) ? `<p class="discret">Les recettes sans progression sont placées d'un seul bloc, d'après leur temps total.</p>` : ""}` : `<p class="discret">Aucune recette dans ce menu.</p>`;
  };
  $$("[data-retro]").forEach((d) => d.addEventListener("toggle", () => { if (d.open) dessinerRetro(+d.dataset.retro); }));
  $$("[data-service]").forEach((c) => c.onchange = () => { S.menus[+c.dataset.service].service = c.value || "12:00"; E.sauver(); dessinerRetro(+c.dataset.service); });
  $$("[data-pdf]").forEach((b) => b.onclick = () => E.pdfMenu(S.menus[+b.dataset.pdf]));
  $$("[data-cuisiner]").forEach((b) => b.onclick = async () => {
    const m = S.menus[+b.dataset.cuisiner];
    const fs = (await Promise.all(m.fiches.map((id) => E.fiche(id).catch(() => null)))).filter((f) => f && f.recette);
    if (!fs.length) { toast("Ce menu n'a pas encore de recette"); return; }
    // Les recettes dans l'ordre où il faut les commencer
    const debut = Object.fromEntries(retroplanning(fs, m.service || "12:00").reverse().map((x) => [x.id, x.min]));
    fs.sort((a, b) => (debut[a.id] ?? 0) - (debut[b.id] ?? 0));
    E.modeCuisine(fs, { planning: retroplanning(fs, m.service || "12:00") });
  });
  $$("[data-courses]").forEach((b) => b.onclick = async () => {
    for (const id of S.menus[+b.dataset.courses].fiches) { const f = await E.fiche(id); if (f.recette) E.ajouterCourses(f, 1); }
  });
};

// ───────────── Convertisseur ─────────────
// Masses volumiques moyennes (g par mL), produit versé sans tasser. Valeurs indicatives : peser reste la règle.
const DENSITES = [
  ["Liquides", [["Eau", 1], ["Lait entier", 1.03], ["Crème liquide", 1], ["Huile", 0.92], ["Beurre fondu", 0.91], ["Vin", 0.99], ["Vinaigre", 1.01], ["Miel", 1.42], ["Sirop d'érable", 1.32], ["Sauce soja", 1.15]]],
  ["Poudres et sucres", [["Farine", 0.55], ["Fécule de maïs", 0.55], ["Sucre semoule", 0.85], ["Cassonade", 0.85], ["Sucre glace", 0.56], ["Sel fin", 1.2], ["Gros sel", 1], ["Cacao en poudre", 0.45], ["Poudre d'amande", 0.4], ["Levure chimique", 0.9]]],
  ["Grains", [["Riz cru", 0.85], ["Semoule fine", 0.7], ["Flocons d'avoine", 0.4], ["Lentilles", 0.8], ["Noix de coco râpée", 0.35]]],
];
const PRODUITS = DENSITES.flatMap(([, l]) => l);
const VOLUMES = [["mL", 1], ["cL", 10], ["dL", 100], ["L", 1000], ["cuillère à café", 5], ["cuillère à soupe", 15], ["verre (20 cL)", 200], ["cup US", 240], ["fl oz US", 29.57]];
const POIDS = [["g", 1], ["kg", 1000], ["oz", 28.35], ["lb", 453.6]];
const SUCRE = [["Nappé", "105 °C"], ["Petit filet", "106 à 110 °C"], ["Petit boulé", "112 à 116 °C"], ["Gros boulé", "120 à 125 °C"], ["Petit cassé", "130 à 135 °C"], ["Grand cassé", "145 à 150 °C"], ["Caramel clair", "155 à 165 °C"], ["Caramel brun", "170 à 180 °C"]];
const ONGLETS_CONV = [["poids", "Poids et volumes"], ["temp", "Températures"], ["recette", "Recette"], ["moule", "Moules"], ["equiv", "Équivalences"]];
let ongletConv = "poids";

E.routes.convertisseur = async function () {
  E.titre("Convertisseur"); E.onglet("outils");
  const opt = (l, sel) => l.map(([n], i) => `<option value="${i}" ${i === sel ? "selected" : ""}>${n}</option>`).join("");
  const produits = (sel) => DENSITES.map(([g, l]) => `<optgroup label="${g}">${l.map(([n]) => { const i = PRODUITS.findIndex((x) => x[0] === n); return `<option value="${i}" ${i === sel ? "selected" : ""}>${n}</option>`; }).join("")}</optgroup>`).join("");
  const num = (id, v, label, extra = "") => `<input id="${id}" class="champ" type="number" inputmode="decimal" value="${v}" aria-label="${label}" ${extra}>`;
  const PANNEAUX = {
    poids: `
      <section class="bloc conv"><h3 class="bloc-titre">Volume → poids</h3>
        <div class="conv-ligne">${num("v-q", 1, "Quantité")}<select id="v-u" class="champ" aria-label="Unité">${opt(VOLUMES, 5)}</select></div>
        <div class="conv-ligne"><span>de</span><select id="v-p" class="champ" aria-label="Produit">${produits(10)}</select></div>
        <p class="conv-resultat" id="v-r"></p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Poids → volume</h3>
        <div class="conv-ligne">${num("w-q", 100, "Poids")}<span>g de</span><select id="w-p" class="champ" aria-label="Produit">${produits(1)}</select></div>
        <p class="conv-resultat" id="w-r"></p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Recettes étrangères</h3>
        <div class="conv-ligne">${num("u-q", 1, "Quantité")}<select id="u-u" class="champ" aria-label="Unité">${opt(POIDS, 2)}</select></div>
        <p class="conv-resultat" id="u-r"></p></section>
      <p class="discret">Valeurs moyennes, produit versé sans tasser et cuillère rase. Pour une recette précise, toujours peser.</p>`,
    temp: `
      <section class="bloc conv"><h3 class="bloc-titre">Four</h3>
        <div class="conv-ligne">${num("t-c", 180, "Degrés Celsius")}<span>°C</span></div>
        <p class="conv-resultat" id="t-r"></p>
        <div class="conv-ligne"><span>Thermostat</span>${num("t-th", 6, "Thermostat", 'min="1" max="10" step="0.5"')}</div>
        <p class="conv-resultat" id="t-r2"></p>
        <div class="conv-ligne">${num("t-f", 350, "Degrés Fahrenheit")}<span>°F</span></div>
        <p class="conv-resultat" id="t-r3"></p>
        <p class="discret">Repère courant : thermostat × 30 °C. En chaleur tournante, baisser d'environ 20 °C. Chaque four est différent : vérifier avec un thermomètre de four.</p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Cuisson du sucre</h3>
        <ul class="conv-table">${SUCRE.map(([n, t]) => `<li><span>${n}</span><b>${t}</b></li>`).join("")}</ul>
        <p class="discret">Repères usuels, au thermomètre à sucre. Les manuels varient de quelques degrés.</p></section>`,
    recette: `
      <section class="bloc conv"><h3 class="bloc-titre">Coefficient</h3>
        <div class="segment" id="k-mode"><button data-k="couverts" class="actif">Par couverts</button><button data-k="ingr">Par un ingrédient</button></div>
        <div id="k-couverts"><div class="conv-ligne"><span>Recette pour</span>${num("k-a", 4, "Couverts de la recette")}<span>, j'en veux</span>${num("k-b", 10, "Couverts voulus")}</div></div>
        <div id="k-ingr" hidden><div class="conv-ligne"><span>La recette demande</span>${num("k-c", 250, "Quantité de la recette")}<span>, j'ai</span>${num("k-d", 400, "Quantité disponible")}</div></div>
        <p class="conv-resultat" id="k-r"></p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Recalculer une liste</h3>
        <textarea id="k-liste" class="champ" rows="6" placeholder="Colle ou écris tes ingrédients, un par ligne :&#10;250 g farine&#10;3 œufs&#10;12 cl lait"></textarea>
        <div id="k-sortie" class="conv-sortie"></div>
        <button class="btn" id="k-copier">Copier le résultat</button></section>
      <section class="bloc conv"><h3 class="bloc-titre">Pourcentage du boulanger</h3>
        <div class="conv-ligne"><span>Farine</span>${num("b-f", 1000, "Farine en grammes")}<span>g</span></div>
        <div class="conv-ligne"><span>Eau</span>${num("b-e", 65, "Hydratation en %")}<span>% · sel</span>${num("b-s", 2, "Sel en %")}<span>% · levure</span>${num("b-l", 2, "Levure en %")}<span>%</span></div>
        <p class="conv-resultat" id="b-r"></p>
        <p class="discret">En boulangerie, tout se calcule par rapport au poids de farine (100 %).</p></section>`,
    moule: `
      <section class="bloc conv"><h3 class="bloc-titre">Moule de la recette</h3>
        <div class="segment" id="m1-forme"><button data-f="rond" class="actif">Rond</button><button data-f="carre">Carré</button><button data-f="rect">Rectangle</button></div>
        <div class="conv-ligne">${num("m1-a", 22, "Dimension 1")}<span id="m1-x" hidden>×</span>${num("m1-b", 30, "Dimension 2", "hidden")}<span>cm</span></div></section>
      <section class="bloc conv"><h3 class="bloc-titre">Mon moule</h3>
        <div class="segment" id="m2-forme"><button data-f="rond" class="actif">Rond</button><button data-f="carre">Carré</button><button data-f="rect">Rectangle</button></div>
        <div class="conv-ligne">${num("m2-a", 26, "Dimension 1")}<span id="m2-x" hidden>×</span>${num("m2-b", 30, "Dimension 2", "hidden")}<span>cm</span></div>
        <p class="conv-resultat" id="m-r"></p>
        <p class="discret">Les quantités suivent la surface du moule, pour garder la même hauteur de pâte. Si l'épaisseur reste la même, le temps de cuisson change peu ; surveiller la fin de cuisson.</p></section>`,
    equiv: `
      <section class="bloc conv"><h3 class="bloc-titre">Gélatine</h3>
        <div class="conv-ligne">${num("g-f", 4, "Nombre de feuilles")}<span>feuilles de 2 g</span></div>
        <p class="conv-resultat" id="g-r"></p>
        <p class="discret">Gélatine en poudre et en feuilles : à poids égal, prise comparable (vérifier la force indiquée sur le paquet). Les feuilles pèsent en général 2 à 2,5 g.</p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Gélatine → agar-agar</h3>
        <div class="conv-ligne">${num("ag-g", 8, "Gélatine en grammes")}<span>g de gélatine</span></div>
        <p class="conv-resultat" id="ag-r"></p>
        <p class="discret">Point de départ seulement : environ 1 g d'agar pour 8 g de gélatine. L'agar doit bouillir, prend vers 32 à 45 °C et donne un gel plus ferme et cassant. Tester sur une assiette froide. Voir <a href="#/fiche/gelifiants">les gélifiants</a>.</p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Levure de boulanger</h3>
        <div class="conv-ligne">${num("l-f", 20, "Levure fraîche en grammes")}<span>g de levure fraîche</span></div>
        <p class="conv-resultat" id="l-r"></p>
        <p class="discret">Repère courant : levure sèche active ≈ moitié du poids de levure fraîche ; levure sèche instantanée ≈ un tiers. Le levain ne s'échange pas au gramme contre la levure : il change la recette (eau, farine, temps de pousse) ; suivre une recette au levain. Voir <a href="#/fiche/faire-son-levain">faire son levain</a>.</p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Œufs</h3>
        <div class="conv-ligne">${num("o-n", 4, "Nombre d'œufs")}<span>œufs moyens</span></div>
        <p class="conv-resultat" id="o-r"></p>
        <p class="discret">Œuf moyen (calibre M) sans coquille : environ 50 g, dont 30 g de blanc et 20 g de jaune. En pâtisserie, peser les œufs.</p></section>`,
  };
  E.principal.innerHTML = `
    <header class="partie-tete conv-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Convertisseur</h2></header>
    <div class="onglets conv-onglets" role="tablist">${ONGLETS_CONV.map(([v, l]) => `<button role="tab" data-conv="${v}" aria-selected="${v === ongletConv}">${l}</button>`).join("")}</div>
    <div id="conv-panneau"></div>`;
  const g = (id) => parseFloat(String(($("#" + id) || {}).value || "").replace(",", ".")) || 0;
  const nb = (x, d) => E.nombre(x, d == null ? (x < 10 ? 1 : 0) : d);
  let k = 1;
  const formes = { m1: "rond", m2: "rond" };
  const surface = (m) => { const a = g(m + "-a"), b = g(m + "-b"); return formes[m] === "rond" ? Math.PI * (a / 2) ** 2 : formes[m] === "carre" ? a * a : a * b; };
  function recalculerListe() {
    const t = $("#k-liste"); if (!t) return;
    const lignes = t.value.split("\n").filter((x) => x.trim());
    $("#k-sortie").innerHTML = lignes.length ? `<ul class="conv-table">${lignes.map((l) => {
      const m = /^\s*(\d+(?:[.,]\d+)?)(\s*)(.*)$/.exec(l);
      if (!m) return `<li><span>${esc(l)}</span><b>—</b></li>`;
      const v = parseFloat(m[1].replace(",", ".")) * k;
      return `<li><span>${esc(m[3])}</span><b>${nb(v, v < 10 ? 1 : 0)}</b></li>`;
    }).join("")}</ul>` : "";
  }
  function calc() {
    if (ongletConv === "poids") {
      const ml = g("v-q") * VOLUMES[+$("#v-u").value][1], [n, d] = PRODUITS[+$("#v-p").value];
      $("#v-r").innerHTML = `≈ <b>${nb(ml * d)} g</b> de ${n.toLowerCase()} <span class="discret">(${nb(ml, 1)} mL)</span>`;
      const [n2, d2] = PRODUITS[+$("#w-p").value], ml2 = g("w-q") / d2;
      $("#w-r").innerHTML = `≈ <b>${nb(ml2)} mL</b> · ${nb(ml2 / 15, 1)} cuillères à soupe · ${nb(ml2 / 5, 1)} cuillères à café <span class="discret">(${n2.toLowerCase()})</span>`;
      const gr = g("u-q") * POIDS[+$("#u-u").value][1];
      $("#u-r").innerHTML = `= <b>${nb(gr, gr < 10 ? 1 : 0)} g</b>`;
    } else if (ongletConv === "temp") {
      const c = g("t-c"); $("#t-r").innerHTML = `= <b>${Math.round(c * 9 / 5 + 32)} °F</b> · thermostat ≈ <b>${nb(c / 30, 1)}</b> · en chaleur tournante ≈ <b>${Math.round(c - 20)} °C</b>`;
      const t = g("t-th"); $("#t-r2").innerHTML = `≈ <b>${Math.round(t * 30)} °C</b> · chaleur tournante ≈ <b>${Math.round(t * 30 - 20)} °C</b>`;
      const f = g("t-f"); $("#t-r3").innerHTML = `= <b>${Math.round((f - 32) * 5 / 9)} °C</b>`;
    } else if (ongletConv === "recette") {
      const ingr = !$("#k-ingr").hidden;
      k = ingr ? g("k-d") / (g("k-c") || 1) : g("k-b") / (g("k-a") || 1);
      $("#k-r").innerHTML = `Multiplier toutes les quantités par <b>${nb(k, 2)}</b>`;
      recalculerListe();
      const fa = g("b-f");
      $("#b-r").innerHTML = `Eau <b>${nb(fa * g("b-e") / 100, 0)} g</b> · sel <b>${nb(fa * g("b-s") / 100, 1)} g</b> · levure <b>${nb(fa * g("b-l") / 100, 1)} g</b> · pâte ≈ <b>${nb(fa * (1 + (g("b-e") + g("b-s") + g("b-l")) / 100), 0)} g</b>`;
    } else if (ongletConv === "moule") {
      const r = surface("m2") / (surface("m1") || 1);
      $("#m-r").innerHTML = `Multiplier toutes les quantités par <b>${nb(r, 2)}</b> <span class="discret">(${nb(surface("m1"), 0)} → ${nb(surface("m2"), 0)} cm²)</span>`;
    } else {
      const fe = g("g-f"); $("#g-r").innerHTML = `= <b>${nb(fe * 2, 0)} g</b> de gélatine`;
      const ag = g("ag-g"); $("#ag-r").innerHTML = `≈ <b>${nb(ag / 8, 1)} g</b> d'agar-agar, à ajuster après un essai`;
      const lf = g("l-f"); $("#l-r").innerHTML = `Sèche active ≈ <b>${nb(lf / 2, 1)} g</b> · instantanée ≈ <b>${nb(lf / 3, 1)} g</b>`;
      const o = g("o-n"); $("#o-r").innerHTML = `≈ <b>${nb(o * 50, 0)} g</b> · blancs ${nb(o * 30, 0)} g · jaunes ${nb(o * 20, 0)} g`;
    }
  }
  function panneau() {
    $("#conv-panneau").innerHTML = PANNEAUX[ongletConv];
    $$("#conv-panneau input, #conv-panneau select, #conv-panneau textarea").forEach((c) => c.addEventListener("input", calc));
    $$("#k-mode [data-k]").forEach((b) => b.onclick = () => {
      $$("#k-mode [data-k]").forEach((x) => x.classList.toggle("actif", x === b));
      $("#k-couverts").hidden = b.dataset.k !== "couverts"; $("#k-ingr").hidden = b.dataset.k !== "ingr"; calc();
    });
    ["m1", "m2"].forEach((m) => $$(`#${m}-forme [data-f]`).forEach((b) => b.onclick = () => {
      formes[m] = b.dataset.f;
      $$(`#${m}-forme [data-f]`).forEach((x) => x.classList.toggle("actif", x === b));
      $(`#${m}-b`).hidden = $(`#${m}-x`).hidden = b.dataset.f !== "rect"; calc();
    }));
    const kc = $("#k-copier");
    if (kc) kc.onclick = async () => {
      const t = $$("#k-sortie li").map((li) => `${li.querySelector("b").textContent} ${li.querySelector("span").textContent}`).join("\n");
      try { await navigator.clipboard.writeText(t); toast("Liste copiée"); } catch (e) { toast("Copie impossible"); }
    };
    calc();
  }
  $$("[data-conv]").forEach((b) => b.onclick = () => { ongletConv = b.dataset.conv; $$("[data-conv]").forEach((x) => x.setAttribute("aria-selected", x === b)); panneau(); });
  panneau();
};

// ───────────── Coût et prix de vente (décisions 75 et 2-68) ─────────────
// Calculateur libre, ou à partir du coût par couvert de la fiche technique (#/prix?cout=…).
// Taux de TVA vérifiés le 17/12/2026 (economie.gouv.fr, fiche du 11/12/2025) ; voir la fiche couts-prix-de-vente.
const TVA = [["10", "Sur place, ou à emporter pour manger tout de suite (10 %)"], ["5.5", "À emporter, emballé pour être conservé (5,5 %)"], ["20", "Boissons alcoolisées (20 %)"]];
E.routes.prix = async function (id, qs) {
  E.titre("Coût et prix de vente"); E.onglet("outils");
  const S = E.S;
  const p = new URLSearchParams(qs || "");
  const g = (id) => parseFloat(String($("#" + id).value).replace(",", ".")) || 0;
  const nb = (x) => E.nombre(x, 2);
  S.calcPrix = S.calcPrix || { coef: 3.5, tva: "10" };
  E.principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Coût et prix de vente</h2></header>
    ${p.get("titre") ? `<p class="discret">D'après la fiche technique : <b>${esc(p.get("titre"))}</b></p>` : ""}
    <section class="bloc conv"><h3 class="bloc-titre">Du coût au prix</h3>
      <div class="conv-ligne"><span>Coût matière d'une portion</span><input id="px-c" class="champ" type="number" inputmode="decimal" value="${esc(p.get("cout") || "3.5")}" step="0.01"><span>€ HT</span></div>
      <div class="conv-ligne"><span>Coefficient (sur le HT)</span><input id="px-k" class="champ" type="number" inputmode="decimal" value="${S.calcPrix.coef}" step="0.1"></div>
      <div class="conv-ligne"><select id="px-t" class="champ" aria-label="Taux de TVA">${TVA.map(([v, l]) => `<option value="${v}" ${v === S.calcPrix.tva ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <ul class="conv-table" id="px-r"></ul></section>
    <section class="bloc conv"><h3 class="bloc-titre">Du prix visé au coefficient</h3>
      <div class="conv-ligne"><span>Prix de la carte</span><input id="px-v" class="champ" type="number" inputmode="decimal" value="14" step="0.5"><span>€ TTC</span></div>
      <ul class="conv-table" id="px-r2"></ul></section>
    <p class="discret">Le coefficient et le ratio visés dépendent de chaque établissement. Un coût matière autour de 25 à 35 % du prix de vente HT est un ordre de grandeur souvent cité. Les taux de TVA peuvent changer avec les lois de finances. Voir <a href="#/fiche/couts-prix-de-vente">coûts et prix de vente</a>.</p>`;
  function calc() {
    const c = g("px-c"), k = g("px-k"), t = parseFloat($("#px-t").value) / 100;
    S.calcPrix = { coef: k, tva: $("#px-t").value }; E.sauver();
    const ht = c * k, ttc = ht * (1 + t);
    $("#px-r").innerHTML = `<li><span>Prix de vente HT</span><b>${nb(ht)} €</b></li><li><span>TVA</span><b>${nb(ht * t)} €</b></li>
      <li><span>Prix de vente TTC</span><b>${nb(ttc)} €</b></li><li><span>Arrondi sur la carte (au 0,50 € supérieur)</span><b>${nb(Math.ceil(ttc * 2) / 2)} €</b></li>
      <li><span>Marge brute</span><b>${nb(ht - c)} €</b></li><li><span>Ratio matière</span><b>${ht ? E.nombre(c / ht * 100, 1) : "—"} %</b></li>`;
    const v = g("px-v"), vht = v / (1 + t);
    $("#px-r2").innerHTML = `<li><span>Prix HT</span><b>${nb(vht)} €</b></li><li><span>Coefficient sur le HT</span><b>${c ? E.nombre(vht / c, 2) : "—"}</b></li>
      <li><span>Coefficient sur le TTC</span><b>${c ? E.nombre(v / c, 2) : "—"}</b></li><li><span>Ratio matière</span><b>${vht ? E.nombre(c / vht * 100, 1) : "—"} %</b></li>`;
  }
  $$(".conv input, .conv select").forEach((x) => x.addEventListener("input", calc));
  calc();
};

// ───────────── Température à cœur express (décision 2-72) ─────────────
// Valeurs de la fiche temperatures-a-coeur (USDA, Santé Canada, repères de cuisiniers) : la fiche donne les sources.
const COEUR = [
  ["Bœuf, agneau · bleu", "45 à 50 °C", "goût"], ["Bœuf, agneau · saignant", "50 à 55 °C", "goût"], ["Bœuf, agneau · à point", "55 à 60 °C", "goût"], ["Bœuf, agneau · bien cuit", "65 °C et plus", "goût"],
  ["Porc rosé (filet, carré)", "60 à 65 °C", "goût"], ["Porc bien cuit", "70 °C et plus", "goût"], ["Veau", "58 à 65 °C", "goût"],
  ["Volaille · blanc", "68 à 70 °C", "goût"], ["Volaille entière · à la jointure de la cuisse", "72 à 75 °C", "goût"], ["Lapin", "66 à 68 °C", "goût"],
  ["Saumon", "40 °C mi-cuit · 48 °C rosé · 52 °C à point", "goût"], ["Thon", "42 °C mi-cuit · 48 °C · 52 °C", "goût"],
  ["Viandes hachées", "71 °C (USDA, Santé Canada)", "sécurité"], ["Volailles", "74 °C (USDA, Santé Canada)", "sécurité"],
  ["Pièces entières de bœuf, veau, agneau, porc", "63 °C puis 3 min de repos (USDA)", "sécurité"], ["Plats à base d'œufs", "71 °C (USDA) · 74 °C (Santé Canada)", "sécurité"],
  ["Restes réchauffés, plats mijotés", "74 °C (USDA, Santé Canada)", "sécurité"], ["Maintien au chaud", "+63 °C au moins", "sécurité"],
];
E.routes.coeur = async function () {
  E.titre("Température à cœur"); E.onglet("outils");
  E.principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Température à cœur</h2></header>
    <form class="recherche-grande" onsubmit="return false"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="c-q" placeholder="Bœuf, volaille, saumon…" autocomplete="off"></form>
    <div id="c-r"></div>
    <p class="discret">Sonde au centre de la partie la plus épaisse, loin de l'os et du gras. Pendant le repos, la température monte encore de quelques degrés. Repères de goût : les sources varient. Détails et sources : <a href="#/fiche/temperatures-a-coeur">températures à cœur</a>.</p>`;
  const montrer = () => {
    const q = E.normaliser($("#c-q").value);
    const l = COEUR.filter(([n]) => !q || E.normaliser(n).includes(q));
    $("#c-r").innerHTML = ["goût", "sécurité"].map((k) => {
      const x = l.filter((r) => r[2] === k);
      return x.length ? `<section class="bloc"><h3 class="bloc-titre">${k === "goût" ? "Degré de cuisson (goût)" : "Sécurité sanitaire"}</h3><ul class="conv-table coeur">${x.map(([n, t]) => `<li><span>${n}</span><b>${t}</b></li>`).join("")}</ul></section>` : "";
    }).join("") || `<p class="discret">Rien pour cette recherche.</p>`;
  };
  $("#c-q").addEventListener("input", montrer);
  montrer();
};

// ───────────── Salaison (décisions 75 et 2-70) ─────────────
// Doses en pourcentage du poids de viande, saisies par Lucas d'après sa recette ; contrôle du nitrite
// (sel nitrité à 0,6 % de nitrite ; 120 mg/kg au plus, Code des usages ; 150 mg/kg, réglementation européenne).
E.routes.salaison = async function () {
  E.titre("Salaison"); E.onglet("outils");
  const S = E.S;
  S.calcSal = S.calcSal || { poids: 1000, sel: 2.5, nitrite: 0, sucre: 0, poivre: 0, perte: 30 };
  const v = S.calcSal;
  const ch = (id, val, step = "0.1") => `<input id="${id}" class="champ" type="number" inputmode="decimal" value="${val}" step="${step}">`;
  E.principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Salaison</h2></header>
    <section class="bloc conv"><h3 class="bloc-titre">Les doses</h3>
      <div class="conv-ligne"><span>Poids de viande</span>${ch("sa-p", v.poids, "1")}<span>g</span></div>
      <div class="conv-ligne"><span>Sel total</span>${ch("sa-s", v.sel)}<span>% du poids</span></div>
      <div class="conv-ligne"><span>dont sel nitrité</span>${ch("sa-n", v.nitrite)}<span>% du poids</span></div>
      <div class="conv-ligne"><span>Sucre</span>${ch("sa-u", v.sucre)}<span>%</span></div>
      <div class="conv-ligne"><span>Poivre, épices</span>${ch("sa-e", v.poivre)}<span>%</span></div>
      <ul class="conv-table" id="sa-r"></ul><p id="sa-alerte" class="alerte-sal" hidden></p></section>
    <section class="bloc conv"><h3 class="bloc-titre">Le séchage</h3>
      <div class="conv-ligne"><span>Perte de poids visée</span>${ch("sa-pp", v.perte, "1")}<span>%</span></div>
      <p class="conv-resultat" id="sa-r2"></p>
      <button class="btn btn-plein" id="sa-suivi">Suivre le séchage dans mon carnet</button></section>
    <p class="discret">Les doses viennent de la recette suivie : l'outil calcule, il ne choisit pas. Le sel nitrité remplace une partie du sel, il ne s'ajoute pas. Repères du manuel : voir <a href="#/fiche/sel-nitrite">le sel nitrité</a>, <a href="#/fiche/saucisson-sec-etapes">le saucisson sec</a>, <a href="#/fiche/magret-seche">le magret séché</a>.</p>`;
  const g = (id) => parseFloat(String($("#" + id).value).replace(",", ".")) || 0;
  const gr = (x) => E.nombre(x, x < 10 ? 1 : 0) + " g";
  function calc() {
    Object.assign(v, { poids: g("sa-p"), sel: g("sa-s"), nitrite: Math.min(g("sa-n"), g("sa-s")), sucre: g("sa-u"), poivre: g("sa-e"), perte: g("sa-pp") });
    E.sauver();
    const P = v.poids;
    const nit = P * v.nitrite / 100, selFin = P * (v.sel - v.nitrite) / 100;
    const mgkg = v.nitrite * 10 * 0.006 * 1000; // g de sel nitrité par kg × 0,6 % → mg de nitrite par kg
    $("#sa-r").innerHTML = `<li><span>Sel (non nitrité)</span><b>${gr(selFin)}</b></li>${v.nitrite ? `<li><span>Sel nitrité</span><b>${gr(nit)}</b></li><li><span>Nitrite apporté</span><b>${E.nombre(mgkg, 0)} mg/kg</b></li>` : ""}
      ${v.sucre ? `<li><span>Sucre</span><b>${gr(P * v.sucre / 100)}</b></li>` : ""}${v.poivre ? `<li><span>Poivre, épices</span><b>${gr(P * v.poivre / 100)}</b></li>` : ""}`;
    const al = $("#sa-alerte");
    al.hidden = mgkg <= 120;
    al.textContent = mgkg > 150 ? "Au-dessus du plafond européen (150 mg/kg) : réduire le sel nitrité." : "Au-dessus de la limite française du Code des usages (120 mg/kg, soit 20 g de sel nitrité par kilo).";
    $("#sa-r2").innerHTML = `Poids à atteindre : <b>${gr(P * (1 - v.perte / 100))}</b> <span class="discret">(${gr(P * v.perte / 100)} d'eau à perdre)</span>`;
  }
  $$(".conv input").forEach((x) => x.addEventListener("input", calc));
  $("#sa-suivi").onclick = async () => {
    const id = await E.nouvelleEntreeCarnet({ titre: "Salaison · " + new Date().toLocaleDateString("fr-FR"), type: "essai", statut: "encours",
      objectif: `Séchage jusqu'à ${v.perte} % de perte (${gr(v.poids * (1 - v.perte / 100))})`, objectifPerte: String(v.perte),
      journal: [{ date: new Date().toISOString().slice(0, 10), poids: String(v.poids), temp: "", hr: "", obs: "Pesée de départ" }] });
    if (id) location.hash = "#/carnet-entree/" + id;
  };
  calc();
};

// ───────────── Index et dictionnaire (fusionnés, décision 74) ─────────────
const sansArticle = (t) => E.normaliser(t.replace(/^(L'|L’|Le |La |Les |Un |Une )/i, ""));
E.routes.index = async function (id, qs) {
  E.titre("Index"); E.onglet("outils");
  const vue = new URLSearchParams(qs || "").get("vue") === "mots" ? "mots" : "fiches";
  let elems;
  if (vue === "mots") {
    const dico = await E.json("data/dico.json");
    elems = Object.entries(dico).map(([cle, [fid, terme]]) => ({ t: terme, href: `#/dico/${cle}`, info: "" }));
  } else {
    elems = (await E.index()).filter((f) => !f.id.startsWith("dictionnaire-")).map((f) => ({ t: f.titre, href: `#/fiche/${f.id}`, info: E.TYPES[f.type] || "" }));
  }
  elems.sort((a, b) => sansArticle(a.t).localeCompare(sansArticle(b.t)));
  const groupes = {};
  elems.forEach((x) => { const l = sansArticle(x.t).charAt(0).toUpperCase(); (groupes[/[A-Z]/.test(l) ? l : "#"] = groupes[/[A-Z]/.test(l) ? l : "#"] || []).push(x); });
  const lettres = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("");
  E.principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Index et dictionnaire</h2><p class="discret">${elems.length} ${vue === "mots" ? "mots" : "fiches"}</p></header>
    <div class="vue-liste" role="group" aria-label="Afficher"><a class="${vue === "fiches" ? "actif" : ""}" href="#/index">Les fiches</a><a class="${vue === "mots" ? "actif" : ""}" href="#/index?vue=mots">Les mots</a></div>
    <nav class="alphabet" aria-label="Lettres">${lettres.map((l) => groupes[l] ? `<a href="#/index" data-l="${l}">${l}</a>` : `<span>${l}</span>`).join("")}</nav>
    ${lettres.filter((l) => groupes[l]).map((l) => `<section class="bloc" id="lettre-${l}"><h3 class="bloc-titre lettre">${l}</h3>
      <ul class="index-liste">${groupes[l].map((x) => `<li><a href="${x.href}">${esc(x.t)}</a>${x.info ? `<span class="discret">${x.info}</span>` : ""}</li>`).join("")}</ul></section>`).join("")}`;
  $$(".alphabet a").forEach((a) => a.onclick = (e) => { e.preventDefault(); $("#lettre-" + a.dataset.l.replace("#", "\\#")).scrollIntoView({ behavior: "smooth" }); });
};

// ───────────── Que cuisiner avec… (décision 67) ─────────────
// Les recettes classées par ce qui manque : produits de base supposés au placard si la case est cochée.
const BASES = ["sel", "poivre", "eau", "huile", "beurre", "farine", "sucre", "vinaigre"];
E.routes.avec = async function () {
  E.titre("Que cuisiner avec…"); E.onglet("outils");
  const S = E.S;
  const ingr = await E.json("data/ingredients.json");
  const idx = await E.index();
  const parId = Object.fromEntries(idx.map((f) => [f.id, f]));
  S.avec = S.avec || { mots: [], bases: true };
  const racine = (m) => E.normaliser(m).replace(/(x|s)$/, "");
  const nomCourt = (n) => E.normaliser(n.split(/[(,;]/)[0]);
  E.principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Que cuisiner avec…</h2></header>
    <form id="f-avec" class="recherche-grande"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><input name="m" placeholder="Un produit que tu as (ex. poireau)" autocomplete="off"></form>
    <div class="chips-avec" id="chips-avec"></div>
    <label class="case"><input type="checkbox" id="bases" ${S.avec.bases ? "checked" : ""}><span>J'ai les produits de base (sel, poivre, eau, huile, beurre, farine, sucre, vinaigre)</span></label>
    <div id="res-avec"></div>`;
  function calculer() {
    $("#chips-avec").innerHTML = S.avec.mots.map((m, i) => `<button class="chip-btn actif" data-x="${i}">${esc(m)} ✕</button>`).join("");
    $$("[data-x]").forEach((b) => b.onclick = () => { S.avec.mots.splice(+b.dataset.x, 1); E.sauver(); calculer(); });
    const mots = S.avec.mots.map(racine);
    if (!mots.length) { $("#res-avec").innerHTML = `<p class="discret">Ajoute un ou plusieurs produits : les recettes qui les utilisent s'affichent, celles où il manque le moins en premier.</p>`; return; }
    const res = [];
    for (const [fid, liste] of Object.entries(ingr)) {
      if (!parId[fid]) continue;
      const noms = liste.map(nomCourt);
      const utilises = mots.filter((m) => noms.some((n) => n.includes(m)));
      if (!utilises.length) continue;
      const manque = liste.filter((n, i) => !mots.some((m) => noms[i].includes(m)) && !(S.avec.bases && BASES.some((b) => noms[i].split(" ").slice(0, 2).some((w) => w.replace(/s$/, "") === b))));
      res.push({ f: parId[fid], utilises: utilises.length, manque });
    }
    res.sort((a, b) => b.utilises - a.utilises || a.manque.length - b.manque.length);
    $("#res-avec").innerHTML = res.length ? `<p class="discret">${res.length} recette${res.length > 1 ? "s" : ""}</p>` + res.slice(0, 60).map((x) => `
      <a class="ligne-avec" href="#/fiche/${x.f.id}"><b>${esc(x.f.titre)}</b>
        <span>${x.manque.length ? `Il manque ${x.manque.length} produit${x.manque.length > 1 ? "s" : ""} : ${esc(x.manque.slice(0, 5).map((n) => n.split(/[(,;]/)[0].trim().toLowerCase()).join(", "))}${x.manque.length > 5 ? "…" : ""}` : "Tu as tout"}</span></a>`).join("")
      : `<p class="discret">Aucune recette du manuel n'utilise ces produits pour l'instant.</p>`;
  }
  $("#f-avec").onsubmit = (e) => {
    e.preventDefault();
    const v = e.target.m.value.trim();
    if (v && !S.avec.mots.includes(v)) { S.avec.mots.push(v); E.sauver(); }
    e.target.m.value = ""; calculer();
  };
  $("#bases").onchange = (e) => { S.avec.bases = e.target.checked; E.sauver(); calculer(); };
  calculer();
};

// ───────────── Calendrier des saisons ─────────────
E.routes.saisons = async function () {
  E.titre("Saisons"); E.onglet("outils");
  const idx = await E.index();
  const mois = new Date().getMonth();
  const saisonDe = (m) => (m < 2 || m === 11 ? "hiver" : m < 5 ? "printemps" : m < 8 ? "ete" : "automne");
  const noms = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
  E.principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Calendrier des saisons</h2></header>
    <div class="mois">${noms.map((n, i) => `<button class="chip-btn ${i === mois ? "actif" : ""}" data-m="${i}">${n.slice(0, 4)}.</button>`).join("")}</div>
    <div id="saison-liste"></div>
    <div id="calendrier-fiche"></div>`;
  // Le calendrier détaillé (fiche de l'annexe) est affiché ici : un seul endroit pour les saisons (décision 74).
  E.fiche("calendrier-saisons").then((f) => {
    $("#calendrier-fiche").innerHTML = `<h3 class="bloc-titre">Le calendrier détaillé</h3>${f.intro ? E.md(f.intro) : ""}` +
      f.sections.map((x) => `<section class="sec"><h3>${esc(x.titre)}</h3>${E.md(x.md)}</section>`).join("");
  }).catch(() => {});
  const montrer = (m) => {
    const s = saisonDe(m);
    const l = idx.filter((f) => (f.saisons || []).includes(s) && f.id !== "calendrier-saisons");
    $("#saison-liste").innerHTML = `<h3 class="bloc-titre">${noms[m]} · ${E.SAISONS[s]}</h3>` +
      (l.length ? `<div class="grille-fiches">${l.map(E.carteFiche).join("")}</div>` : `<p class="discret">Pas encore de fiche de saison pour ce mois.</p>`);
  };
  $$(".mois button").forEach((b) => b.onclick = () => { $$(".mois button").forEach((x) => x.classList.toggle("actif", x === b)); montrer(+b.dataset.m); });
  montrer(mois);
};
