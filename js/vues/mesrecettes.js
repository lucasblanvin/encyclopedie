// L'Encyclopédie — module vues/mesrecettes.js (étape 2.7, 17/12/2026).
// Le livre « Mes recettes » (décision 2-61) : les recettes perso du carnet, affichées comme des fiches
// (quantités recalculables, mode cuisine, fiche technique). « Faire ma version » (décision 2-62) : copie
// modifiable d'une recette du manuel, dans le carnet ; l'originale reste intacte.
// Ces recettes vivent dans le téléphone (IndexedDB du carnet), jamais dans le dépôt.
import { $, esc, principal, toast } from "../noyau/base.js";
import { onglet, titre } from "../noyau/navigation.js";
import { ENC } from "../noyau/enc.js";
import { quantite } from "../noyau/quantites.js";
import { rendreFiche } from "./fiche.js";

// Unités du carnet (texte libre) → unités du manuel
const UNITES = { g: "g", gr: "g", gramme: "g", grammes: "g", kg: "kg", ml: "mL", cl: "cL", dl: "dL", l: "L", litre: "L", litres: "L", "pièce": "", "pièces": "", piece: "", pieces: "", pc: "" };
const unite = (u) => { const k = (u || "").trim().toLowerCase(); return k in UNITES ? UNITES[k] : (u || "").trim(); };
const nombreDe = (q) => { const v = parseFloat(String(q || "").replace(",", ".")); return Number.isFinite(v) ? v : null; };

// Une entrée du carnet → une fiche du manuel (même forme que data/fiches/<id>.json)
function ficheDepuisEntree(e) {
  const couverts = /(\d+)\s*(couverts?|personnes?|parts?|portions?)/i.exec(e.rendement || "");
  const etapes = (e.etapes || "").split("\n").map((x) => x.trim()).filter(Boolean);
  return {
    id: "ma-" + e.id, type: "recette", titre: e.titre || "Ma recette", perso: true, carnetId: e.id,
    resume: e.rendement ? "Pour " + e.rendement : "", intro: "",
    sections: [e.astuces && { titre: "Mes astuces", classe: "astuce", md: e.astuces }, e.resultat && { titre: "Résultat", classe: "", md: e.resultat }].filter(Boolean),
    recette: {
      rendement: couverts ? { valeur: +couverts[1], unite: "couverts" } : null,
      ingredients: [{ groupe: "Ingrédients", items: e.ingredients.filter((x) => x.nom).map((x, i) => ({ id: "i" + i, nom: x.nom, qte: nombreDe(x.qte), unite: unite(x.unite) })) }],
      phases: [{ titre: "Réalisation", etapes: etapes.length ? etapes : ["Étapes à écrire dans le carnet."] }],
      materiel: [],
    },
  };
}

// Une recette du manuel → une entrée « recette perso » du carnet (« Faire ma version »)
async function faireMaVersion(f) {
  const r = f.recette;
  const items = r.ingredients.flatMap((g) => g.items);
  const parId = Object.fromEntries(items.filter((i) => i.id).map((i) => [i.id, i]));
  const sansMd = (t) => t.replace(/\[\[([a-z0-9-]+)\]\]/g, (m, id) => (parId[id] ? quantite(parId[id], 1) : "")).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*?/g, "");
  const id = await ENC.nouvelleEntreeCarnet({
    titre: "Ma version · " + f.titre, type: "recette", ficheId: f.id,
    rendement: r.rendement ? `${r.rendement.valeur} ${r.rendement.unite}` : "",
    ingredients: items.map((it) => ({ qte: it.qte != null ? String(it.qte).replace(".", ",") : "", unite: it.unite || "", nom: it.nom })),
    etapes: r.phases.flatMap((ph) => ph.etapes.map(sansMd)).join("\n"),
    astuces: "",
  });
  if (id) { toast("Ta version est dans le carnet : modifie-la librement, l'originale ne change pas"); location.hash = "#/carnet-entree/" + id; }
}
ENC.faireMaVersion = faireMaVersion;

async function vueMesRecettes() {
  titre("Mes recettes"); onglet("");
  const liste = (await ENC.recettesPerso()).sort((a, b) => (a.titre || "").localeCompare(b.titre || ""));
  principal.innerHTML = `
    <header class="partie-tete"><span class="sur-titre">Livre perso</span><h2 class="grand-titre">Mes recettes</h2>
      <p class="discret">${liste.length ? liste.length + (liste.length > 1 ? " recettes" : " recette") : ""}</p></header>
    ${liste.length ? `<div class="grille-fiches">${liste.map((e) => `<a class="carte-fiche" href="#/ma-recette/${e.id}">
        <span class="cf-type">Recette perso${e.ficheId ? " · ma version" : ""}</span><span class="cf-titre">${esc(e.titre || "Sans titre")}</span>
        ${e.rendement ? `<span class="cf-resume">Pour ${esc(e.rendement)}</span>` : ""}</a>`).join("")}</div>`
      : `<div class="vide"><p>Aucune recette perso pour l'instant.</p><p class="discret">Trois façons d'en ajouter : une nouvelle entrée « Recette perso » dans le carnet ; « En faire une recette perso » sur un essai réussi ; « Faire ma version » dans le menu d'une recette du manuel.</p></div>`}
    <div class="actions"><a class="btn" href="#/carnet-entree/nouveau?type=recette">Nouvelle recette perso</a>
      ${liste.length ? `<button class="btn" id="mr-pdf">PDF de mes recettes</button>` : ""}</div>`;
  const b = $("#mr-pdf");
  if (b) b.onclick = () => ENC.pdfMesRecettes(liste, ficheDepuisEntree);
}

async function vueMaRecette(id) {
  const e = await ENC.entreeCarnet(id);
  if (!e) { principal.innerHTML = `<div class="vide"><p>Recette introuvable.</p></div>`; return; }
  const f = ficheDepuisEntree(e);
  titre(f.titre); onglet("");
  rendreFiche(f, principal, {});
  const tete = $(".fiche-tete", principal);
  if (tete) tete.insertAdjacentHTML("afterbegin", `<p class="perso-bandeau">Recette perso · <a href="#/carnet-entree/${e.id}">modifier dans le carnet</a>${e.ficheId ? ` · <a href="#/fiche/${e.ficheId}">voir l'originale</a>` : ""}</p>`);
}

ENC.routes["mes-recettes"] = vueMesRecettes;
ENC.routes["ma-recette"] = vueMaRecette;

export { ficheDepuisEntree, faireMaVersion };
