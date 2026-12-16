// L'Encyclopédie — module vues/sommaire.js (découpé de l'ancien app.js le 16/12/2026).
import { S } from "../noyau/etat.js";
import { ORDRE_SAISONS, SAISONS, TYPES } from "../noyau/libelles.js";
import { $, esc, fiche, index, principal, sommaire } from "../noyau/base.js";
import { carteFiche, onglet, saisonActuelle, titre } from "../noyau/navigation.js";
import { ENC } from "../noyau/enc.js";

// ───────────── Accueil ─────────────
// Une seule structure ; chaque style (livre, magazine, carnet) la met en page à sa façon.
async function vueAccueil() {
  titre("L'Encyclopédie"); onglet("accueil");
  const [som, idx] = await Promise.all([sommaire(), index()]);
  const parId = Object.fromEntries(idx.map((f) => [f.id, f]));
  const recents = S.historique.map((id) => parId[id]).filter(Boolean).slice(0, 3);
  const candidates = idx.filter((f) => !f.id.startsWith("dictionnaire-"));
  const jour = candidates.length ? candidates[Math.floor(Date.now() / 864e5) % candidates.length] : null;
  const saison = saisonActuelle();
  const deSaison = idx.filter((f) => (f.saisons || []).includes(saison)).slice(0, 6);
  const mois = new Date().toLocaleDateString("fr-FR", { month: "long" });
  const numPartie = (f) => { const p = som.parties.find((x) => x.titre === f.partie); return p ? p.numero : 0; };
  const semaine = Math.ceil(((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / 864e5 + 1) / 7);
  principal.innerHTML = `
    <section class="accueil-tete">
      <div class="gravure">${ILLU.gravure()}</div>
      <span class="numero" aria-hidden="true">N° ${semaine}</span>
      <span class="elastique" aria-hidden="true"></span>
      <div class="etiquette">
      <p class="sur-titre">Manuel de cuisine</p>
      <h2 class="grand-titre">L'Encyclopédie</h2>
      <div class="ornement">${ILLU.ornement()}</div>
      <p class="accroche">${mois.charAt(0).toUpperCase() + mois.slice(1)} · ${SAISONS[saison]}</p>
      </div>
      <form class="recherche-grande" id="form-recherche">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <input type="search" name="q" placeholder="Une recette, un produit, un geste…" autocomplete="off" aria-label="Rechercher">
      </form>
    </section>
    ${jour ? `<section class="bloc bloc-jour"><h3 class="bloc-titre">Fiche du jour</h3>
      <a class="carte-jour v2" href="#/fiche/${jour.id}" style="--c:${ILLU.couleur(numPartie(jour))}">
        <span class="cj-planche">${ILLU.fiche(jour.id, jour.type)}</span>
        <span class="lettrine" aria-hidden="true">${esc(jour.titre.replace(/^(L'|Le |La |Les )/, "").charAt(0))}</span>
        <span class="cj-corps"><span class="cf-type">${TYPES[jour.type] || ""}${jour.niveau ? " · " + jour.niveau : ""}</span>
        <span class="cf-titre">${esc(jour.titre)}</span>${jour.resume ? `<span class="cf-resume">${esc(jour.resume)}</span>` : ""}</span>
        <span class="cj-illu">${ILLU.type(jour.type)}</span></a></section>` : ""}
    ${recents.length ? `<section class="bloc"><h3 class="bloc-titre">Reprendre la lecture</h3><div class="rangee">${recents.map(carteFiche).join("")}</div></section>` : ""}
    ${deSaison.length ? `<section class="bloc"><h3 class="bloc-titre">De saison · ${SAISONS[saison]}</h3><div class="grille-fiches">${deSaison.map(carteFiche).join("")}</div></section>` : ""}
    <section class="bloc"><h3 class="bloc-titre">Table des matières</h3>
      <ol class="sommaire sommaire-livres">${som.livres.map((l, i) => {
        const ps = l.parties.map((id) => som.parties.find((p) => p.id === id));
        const n = ps.reduce((a, p) => a + p.chapitres.reduce((b, c) => b + c.fiches.length, 0), 0);
        return `<li style="--c:${ILLU.couleur(l.numero)};--i:${i}"><a href="#/livre/${l.id}">
          <span class="s-icone">${ILLU.partie(ICONES_LIVRES[l.id] || "annexes")}</span>
          <span class="s-num">${l.id !== "annexes" ? ILLU.romain(l.numero) : "✦"}</span>
          <span class="s-texte"><span class="s-titre">${esc(l.titre)}</span><span class="s-apercu">${ps.map((p) => esc(p.titre)).join(" · ")}</span></span><span class="s-points" aria-hidden="true"></span>
          <span class="s-nb">${n ? n + (n > 1 ? " fiches" : " fiche") : ps.length + (ps.length > 1 ? " parties" : " partie")}</span></a></li>`;
      }).join("")}</ol>
    </section>`;
  $("#form-recherche").onsubmit = (e) => { e.preventDefault(); location.hash = "#/recherche?q=" + encodeURIComponent(e.target.q.value); };
}

// ───────────── Partie ─────────────
const ICONES_LIVRES = { "le-metier": "metier", "les-produits": "produits", "les-techniques": "techniques", "la-patisserie": "patisserie", "les-savoir-faire": "charcuterie", "la-cuisine-francaise": "france", "les-cuisines-du-monde": "monde", "histoire-et-chefs": "chefs", "la-cave": "boissons", annexes: "annexes" };
const nomLivre = (l) => (l.id !== "annexes" ? "Livre " + ILLU.romain(l.numero) : "Annexes");

async function vueLivre(id) {
  const som = await sommaire();
  const l = som.livres.find((x) => x.id === id);
  if (!l) throw new Error("livre");
  titre(l.titre); onglet("accueil");
  const ps = l.parties.map((pid) => som.parties.find((p) => p.id === pid));
  principal.innerHTML = `
    <header class="partie-tete livre-tete" style="--c:${ILLU.couleur(l.numero)}">
      <span class="pt-icone">${ILLU.partie(ICONES_LIVRES[l.id] || "annexes")}</span>
      <span class="pt-num" aria-hidden="true">${l.id !== "annexes" ? ILLU.romain(l.numero) : "✦"}</span>
      <span class="sur-titre">${nomLivre(l)}</span><h2 class="grand-titre">${esc(l.titre)}</h2>
      <div class="ornement">${ILLU.ornement()}</div>
      ${l.description ? `<p class="discret">${esc(l.description)}</p>` : ""}</header>
    <ol class="sommaire">${ps.map((p, i) => {
      const n = p.chapitres.reduce((a, c) => a + c.fiches.length, 0);
      return `<li style="--c:${ILLU.couleur(p.numero)};--i:${i}"><a href="#/partie/${p.id}">
        <span class="s-icone">${ILLU.partie(p.icone || p.id)}</span>
        <span class="s-num">${p.numero}</span>
        <span class="s-texte"><span class="s-titre">${esc(p.titre)}</span><span class="s-apercu">${p.chapitres.slice(0, 4).map((c) => esc(c.titre.replace(/^.+? — /, ""))).join(" · ")}${p.chapitres.length > 4 ? " …" : ""}</span></span><span class="s-points" aria-hidden="true"></span>
        <span class="s-nb">${n ? n + (n > 1 ? " fiches" : " fiche") : p.chapitres.length + " ch."}</span></a></li>`;
    }).join("")}</ol>`;
}

async function vuePartie(id) {
  const som = await sommaire();
  const p = som.parties.find((x) => x.id === id);
  if (!p) throw new Error("partie");
  titre(p.titre); onglet("accueil");
  principal.innerHTML = `
    <header class="partie-tete" style="--c:${ILLU.couleur(p.numero)}">
      <span class="pt-icone">${ILLU.partie(p.icone || p.id)}</span>
      <span class="pt-num" aria-hidden="true">${p.numero}</span>
      <span class="sur-titre">${p.livre ? `<a href="#/livre/${p.livre.id}">${nomLivre(p.livre)}</a> · ` : ""}Partie ${p.numero}</span><h2 class="grand-titre">${esc(p.titre)}</h2>
      <div class="ornement">${ILLU.ornement()}</div>
      ${p.description ? `<p class="discret">${esc(p.description)}</p>` : ""}</header>
    ${(() => {
      // Les chapitres « Groupe — Titre » (National, Région, Asie…) sont réunis sous un intertitre.
      let groupe = null, html = "", n = 0;
      p.chapitres.forEach((c) => {
        const m = c.titre.match(/^(.+?) — (.+)$/);
        const g = m ? m[1] : null, t = m ? m[2] : c.titre;
        if (g !== groupe) {
          if (groupe !== null || g) html += g ? `<h3 class="ch-groupe"><span>${esc(g)}</span></h3>` : "";
          groupe = g;
        }
        n++;
        const nb = c.fiches.length;
        let corps = "";
        if (nb) {
          const groupes = {};
          c.fiches.forEach((f) => { const s = (f.saisons || ["toute-annee"])[0]; (groupes[s] = groupes[s] || []).push(f); });
          const cles = ORDRE_SAISONS.filter((s) => groupes[s]);
          corps = cles.length > 1
            ? cles.map((s) => `<h5 class="saison">${SAISONS[s]}</h5><div class="grille-fiches">${groupes[s].map(carteFiche).join("")}</div>`).join("")
            : `<div class="grille-fiches">${c.fiches.map(carteFiche).join("")}</div>`;
        }
        html += `<section class="chapitre ${nb ? "plein" : "vide"}">
          <header class="ch-tete"><span class="ch-num">${n}</span><h4>${esc(t)}</h4><span class="ch-nb">${nb ? nb + (nb > 1 ? " fiches" : " fiche") : "à venir"}</span></header>${corps}</section>`;
      });
      return `<div class="chapitres" style="--c:${ILLU.couleur(p.numero)}">${html}</div>`;
    })()}`;
}

// Pages enregistrées auprès de l'aiguillage (noyau/navigation.js)
ENC.routes[""] = vueAccueil;
ENC.routes.livre = vueLivre;
ENC.routes.partie = vuePartie;

export { ICONES_LIVRES, nomLivre, vueAccueil, vueLivre, vuePartie };
