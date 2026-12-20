// L'Encyclopédie — module noyau/navigation.js (découpé de l'ancien app.js le 16/12/2026).
import { S } from "./etat.js";
import { TYPES } from "./libelles.js";
import { $, $$, cote, esc, fiche, largeEcran, principal, toast } from "./base.js";
import { ecranAllume } from "./minuteurs.js";
import { ENC } from "./enc.js";

// ───────────── Navigation ─────────────
function titre(t) { $("#titre-page").textContent = t; document.title = t === "L'Encyclopédie" ? t : t + " — L'Encyclopédie"; }
function onglet(nom) { $$(".barre-bas a").forEach((a) => a.classList.toggle("actif", a.dataset.onglet === nom)); }
$("#btn-retour").onclick = () => (history.length > 1 ? history.back() : (location.hash = "#/"));
$("#btn-reglages").onclick = () => (location.hash = "#/reglages");

// ───────────── Retour à l'endroit où l'on était (demande de Lucas, 20/12/2026) ─────────────
// Chaque entrée de l'historique garde sa position de défilement (y) et l'état de sa page (recherche tapée,
// filtres…) dans history.state. Une page ouverte par un lien part du haut ; une page retrouvée avec le bouton
// retour (ou le geste retour du téléphone) revient à la même position.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
function etatHisto() { return (history.state && typeof history.state === "object") ? history.state : {}; }
function ecrireHisto(ajout) {
  try { history.replaceState({ ...etatHisto(), ...ajout }, ""); } catch (e) { /* trop d'appels : sans gravité */ }
}
let attenteDefil = 0;
function noterDefilement() { ecrireHisto({ y: Math.round(window.scrollY) }); }
window.addEventListener("scroll", () => { clearTimeout(attenteDefil); attenteDefil = setTimeout(noterDefilement, 150); }, { passive: true });
// Avant de quitter la page (toucher un lien, le bouton retour), la position est notée tout de suite.
document.addEventListener("pointerdown", () => { clearTimeout(attenteDefil); noterDefilement(); }, true);
// État propre à une page (ex. { q: "sole", type: "recette" }) : lu au retour, écrit à chaque changement.
function memoire() { return etatHisto().page || {}; }
function memoriser(etat) { ecrireHisto({ page: { ...memoire(), ...etat } }); }
function revenirOuHaut() {
  const y = etatHisto().y;
  if (!y) { window.scrollTo(0, 0); return; }
  // La page peut grandir un peu après l'affichage (images, polices) : quelques essais, puis on s'arrête.
  let essais = 0;
  const viser = () => {
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) > 2 && ++essais < 20) requestAnimationFrame(viser);
  };
  viser();
}

// Transitions entre pages : l'API View Transitions quand le navigateur la connaît.
function route() {
  const anim = S.reglages.animations && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (anim) {
    // Deux changements de page rapprochés interrompent l'animation : sans conséquence, on l'ignore.
    const t = document.startViewTransition(() => routeInterne());
    for (const p of [t.ready, t.finished, t.updateCallbackDone]) if (p) p.catch(() => {});
  }
  else routeInterne();
}
async function routeInterne() {
  fermerCote();
  const cu = $(".cuisine"); if (cu) { cu.remove(); document.body.classList.remove("en-cuisine"); }
  if (ENC.obsTete) { ENC.obsTete.disconnect(); ENC.obsTete = null; }
  $(".barre-haut").classList.remove("repliee");
  const [chemin, qs] = location.hash.replace(/^#\/?/, "").split("?");
  const [vue, id] = chemin.split("/");
  $("#btn-retour").style.visibility = vue ? "visible" : "hidden";
  document.documentElement.classList.toggle("sur-fiche", vue === "fiche");
  principal.classList.remove("mode-cuisine");
  ecranAllume(false);
  try {
    // Chaque page s'enregistre dans ENC.routes (vues/*.js) : accueil = "".
    await (ENC.routes[vue || ""] || ENC.routes[""])(id, qs);
  } catch (e) {
    console.error(e);
    (window.__erreurs || []).push("page #/" + (vue || "") + " : " + (e && e.message ? e.message : e));
    principal.innerHTML = `<div class="vide"><p>Cette page n'est pas disponible.</p><p><a href="#/">Retour à l'accueil</a></p></div>`;
  }
  revenirOuHaut();
  principal.classList.remove("entre"); void principal.offsetWidth; principal.classList.add("entre");
}
window.addEventListener("hashchange", route);

// Liens entre fiches : toujours en plein écran (le panneau « À côté » n'est plus ouvert automatiquement, 20/12/2026).
async function ouvrirCote(id) {
  let f;
  try { f = await fiche(id); } catch (e) { toast("Cette fiche n'est pas encore écrite"); return; }
  cote.hidden = false;
  $("#ecran").classList.add("deux");
  cote.innerHTML = `<div class="cote-tete"><span>À côté</span>
    <a class="btn-texte" href="#/fiche/${id}">Ouvrir en grand</a>
    <button class="btn-icone" id="fermer-cote" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  const c = document.createElement("div");
  cote.appendChild(c);
  ENC.rendreFiche(f, c, { cote: true });
  $("#fermer-cote").onclick = fermerCote;
  cote.scrollTop = 0;
}
function fermerCote() { cote.hidden = true; cote.innerHTML = ""; $("#ecran").classList.remove("deux"); }

// ───────────── Morceaux d'interface ─────────────
// Badges (charte, section 5) : Examen CAP, Recette de chef, Grand classique, BP / Chef (calculés par construire.py),
// Nouveau / Revu pendant 4 semaines après la publication ou la reprise.
const LIB_BADGES = { examen: "Examen CAP", chefrec: "Recette de chef", classique: "Grand classique", BP: "Niveau BP", Chef: "Niveau chef", nouveau: "Nouveau", revu: "Revu" };
const COURT_BADGES = { examen: "Examen", chefrec: "Chef", classique: "Classique", BP: "BP", Chef: "Chef", nouveau: "Nouveau", revu: "Revu" };
function recent(d) { return d && (Date.now() - new Date(d)) / 864e5 < 28; }
function badgesDe(f) {
  const b = [...(f.marques || [])];
  if (recent(f.revu)) b.unshift("revu"); else if (recent(f.publie)) b.unshift("nouveau");
  return b;
}
function badgesHTML(f, court) {
  return badgesDe(f).map((b) => `<span class="badge badge-${b}">${(court ? COURT_BADGES : LIB_BADGES)[b]}</span>`).join("");
}
function carteFiche(f) {
  const b = badgesDe(f)[0];
  return `<a class="carte-fiche" href="#/fiche/${f.id}" data-fiche="${f.id}" data-type="${f.type}" data-saisons="${(f.saisons || []).join(" ")}" data-marques="${(f.marques || []).join(" ")}" data-diff="${f.difficulte || ""}">
    <span class="cf-illu">${ILLU.type(f.type)}</span>
    <span class="cf-type">${TYPES[f.type] || ""}</span>
    <span class="cf-titre">${esc(f.titre)}</span>
    ${f.resume ? `<span class="cf-resume">${esc(f.resume)}</span>` : ""}
    ${b ? `<span class="badge badge-${b}">${COURT_BADGES[b]}</span>` : ""}
  </a>`;
}
function saisonActuelle() {
  const m = new Date().getMonth();
  return m < 2 || m === 11 ? "hiver" : m < 5 ? "printemps" : m < 8 ? "ete" : "automne";
}

export { badgesDe, badgesHTML, carteFiche, fermerCote, memoire, memoriser, onglet, ouvrirCote, route, routeInterne, saisonActuelle, titre };
