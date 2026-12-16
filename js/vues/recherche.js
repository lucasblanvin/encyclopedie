// L'Encyclopédie — module vues/recherche.js (découpé de l'ancien app.js le 16/12/2026).
import { S } from "../noyau/etat.js";
import { ORDRE_SAISONS, SAISONS, TYPES } from "../noyau/libelles.js";
import { $, $$, esc, fiche, index, normaliser, principal } from "../noyau/base.js";
import { carteFiche, onglet, titre } from "../noyau/navigation.js";
import { ENC } from "../noyau/enc.js";

// ───────────── Recherche ─────────────
async function vueRecherche(q) {
  titre("Recherche"); onglet("recherche");
  const idx = await index();
  let filtreType = "", filtreSaison = "", filtreNiveau = "";
  principal.innerHTML = `
    <form class="recherche-grande" id="form-r"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
      <input type="search" name="q" value="${esc(q)}" placeholder="Une recette, un produit, un ingrédient…" autocomplete="off"></form>
    <div class="filtres" data-f="type">${["", ...new Set(idx.map((f) => f.type))].map((t) => `<button class="chip-btn ${t === "" ? "actif" : ""}" data-v="${t}">${t ? TYPES[t] : "Tous types"}</button>`).join("")}</div>
    <div class="filtres" data-f="saison">${["", ...ORDRE_SAISONS].map((t) => `<button class="chip-btn ${t === "" ? "actif" : ""}" data-v="${t}">${t ? SAISONS[t] : "Toutes saisons"}</button>`).join("")}</div>
    <div class="filtres" data-f="niveau">${["", "CAP", "BP", "Chef"].map((t) => `<button class="chip-btn ${t === "" ? "actif" : ""}" data-v="${t}">${t || "Tous niveaux"}</button>`).join("")}</div>
    <div id="resultats"></div>`;
  const champ = $("#form-r input");
  function chercher() {
    const mots = normaliser(champ.value).split(" ").filter(Boolean);
    const notesDe = (id) => normaliser(S.notes[id] || "");
    let res = idx.filter((f) => (!filtreType || f.type === filtreType)
      && (!filtreSaison || (f.saisons || []).includes(filtreSaison)) && (!filtreNiveau || f.niveau === filtreNiveau));
    if (mots.length) {
      res = res.map((f) => {
        const tt = normaliser(f.titre);
        const tout = f.t + " " + notesDe(f.id);
        if (!mots.every((m) => tout.includes(m))) return null;
        return { f, score: mots.reduce((a, m) => a + (tt.includes(m) ? 10 : 0) + (tt.startsWith(m) ? 5 : 0), 0) };
      }).filter(Boolean).sort((a, b) => b.score - a.score).map((x) => x.f);
    }
    $("#resultats").innerHTML = res.length
      ? `<p class="discret">${res.length} fiche${res.length > 1 ? "s" : ""}</p><div class="grille-fiches">${res.map(carteFiche).join("")}</div>`
      : `<div class="vide"><p>Aucune fiche ne correspond.</p><p class="discret">Le manuel grandit au fil des chapitres.</p></div>`;
  }
  champ.addEventListener("input", chercher);
  $("#form-r").onsubmit = (e) => { e.preventDefault(); champ.blur(); };
  $$(".filtres button").forEach((b) => b.onclick = () => {
    const g = b.parentNode.dataset.f;
    if (g === "type") filtreType = b.dataset.v; else if (g === "saison") filtreSaison = b.dataset.v; else filtreNiveau = b.dataset.v;
    $$("button", b.parentNode).forEach((x) => x.classList.toggle("actif", x === b)); chercher();
  });
  chercher();
  if (!q) champ.focus();
}

// ───────────── Favoris ─────────────
async function vueFavoris() {
  titre("Favoris"); onglet("favoris");
  const idx = await index();
  const parId = Object.fromEntries(idx.map((f) => [f.id, f]));
  const favs = S.favoris.map((id) => parId[id]).filter(Boolean);
  const hist = S.historique.map((id) => parId[id]).filter(Boolean).slice(0, 12);
  principal.innerHTML = `
    <section class="bloc"><h3 class="bloc-titre">Mes favoris</h3>
      ${favs.length ? `<div class="grille-fiches">${favs.map(carteFiche).join("")}</div>` : `<p class="discret">Touche « ☆ Favori » sur une fiche pour la retrouver ici.</p>`}</section>
    <section class="bloc"><h3 class="bloc-titre">Historique</h3>
      ${hist.length ? `<div class="grille-fiches">${hist.map(carteFiche).join("")}</div>` : `<p class="discret">Les fiches que tu ouvres s'afficheront ici.</p>`}</section>`;
}

// Pages enregistrées auprès de l'aiguillage (noyau/navigation.js)
ENC.routes.recherche = (id, qs) => vueRecherche(new URLSearchParams(qs || "").get("q") || "");
ENC.routes.favoris = vueFavoris;

export { vueFavoris, vueRecherche };
