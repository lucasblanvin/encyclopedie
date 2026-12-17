// L'Encyclopédie — module noyau/etat.js (découpé de l'ancien app.js le 16/12/2026).
import { toast } from "./base.js";

// ───────────── Stockage local (tout reste dans le téléphone) ─────────────
const CLE = "encyclopedie.v1";
const DEFAUT = {
  reglages: { style: "livre", mode: "auto", taille: 100, niveau: "chef", couverts: null, animations: true },
  favoris: [], historique: [], notes: {}, prix: {}, cases: {},
  signalements: [], minuteurs: [], versionVue: null, courses: [], menus: [], couvertures: {}, notesEtapes: {}, cuisine: null, listes: [],
};
const S = charger();
// Remplacer tout le contenu (restauration d'une sauvegarde) sans changer l'objet partagé par les modules.
function remplacerS(n) {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, n);
}
function charger() {
  try {
    const s = JSON.parse(localStorage.getItem(CLE)) || {};
    return Object.assign(structuredClone(DEFAUT), s, { reglages: Object.assign({}, DEFAUT.reglages, s.reglages) });
  } catch (e) { return structuredClone(DEFAUT); }
}
function sauver() {
  try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { toast("Mémoire du téléphone pleine : sauvegarde impossible"); }
}

export { CLE, DEFAUT, S, charger, remplacerS, sauver };
