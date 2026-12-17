// L'Encyclopédie — module main.js (découpé de l'ancien app.js le 16/12/2026).
import { S, sauver } from "./noyau/etat.js";
import { ALLERGENES, ORDRE_SAISONS, SAISONS, TYPES } from "./noyau/libelles.js";
import { $, $$, esc, fiche, index, json, nombre, normaliser, principal, sommaire, toast } from "./noyau/base.js";
import { quantite, quantiteFT } from "./noyau/quantites.js";
import { dessinerMinuteurs, minuteurLibre } from "./noyau/minuteurs.js";
import { appliquerApparence } from "./noyau/apparence.js";
import { carteFiche, onglet, route, titre } from "./noyau/navigation.js";
import { verifierNouveautes } from "./noyau/maj.js";
import { ENC } from "./noyau/enc.js";
// Les pages : chaque module s'enregistre auprès de l'aiguillage en se chargeant.
import "./vues/sommaire.js";
import "./vues/fiche.js";
import "./vues/recherche.js";
import "./vues/reglages.js";
import "./vues/outils.js";
import "./vues/carnet.js";
import "./vues/mesrecettes.js";
import "./vues/imprimer.js";

// ───────────── Démarrage ─────────────
// Les modules (outils, carnet) s'enregistrent dans ENC avant le démarrage.
Object.assign(ENC, {
  $, $$, esc, md, toast, json, index, fiche, sommaire, quantite, quantiteFT, normaliser, nombre,
  titre, onglet, principal, sauver, carteFiche, minuteurLibre, TYPES, SAISONS, ORDRE_SAISONS, ALLERGENES,
});
Object.defineProperty(ENC, "S", { get: () => S });
appliquerApparence();
function ecranOuverture() {
  if (sessionStorage.getItem("ouvert")) return;
  sessionStorage.setItem("ouvert", "1");
  const o = document.createElement("div");
  o.className = "ouverture";
  o.setAttribute("aria-hidden", "true");
  o.innerHTML = `<div class="ouv-carte"><div class="ouv-gravure">${ILLU.gravure()}</div><span class="ouv-logo">E</span>
    <span class="ouv-titre">L'Encyclopédie</span><span class="ouv-sous">Manuel de cuisine</span><span class="ouv-orn">${ILLU.ornement()}</span></div>`;
  document.body.appendChild(o);
  setTimeout(() => o.classList.add("fin"), S.reglages.animations ? 1300 : 300);
  setTimeout(() => o.remove(), S.reglages.animations ? 1900 : 700);
}
function demarrer() {
  ecranOuverture();
  dessinerMinuteurs();
  route();
  verifierNouveautes();
}
// Les modules s'exécutent juste avant la fin du chargement de la page ; démarrer dès que le HTML est prêt.
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
else demarrer();
