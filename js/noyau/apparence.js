// L'Encyclopédie — module noyau/apparence.js (découpé de l'ancien app.js le 16/12/2026).
import { S } from "./etat.js";
import { $, $$ } from "./base.js";

// ───────────── Apparence ─────────────
const PALETTES_UI = [["douce", "Tons doux"], ["trio", "Trois couleurs"], ["sobre", "Noir et une couleur"], ["nature", "Tons nature"], ["vives", "Couleurs vives"]];
const TEINTES_UI = [["bordeaux", "Bordeaux et or", "#7b2d26", "#9b7438"], ["sapin", "Vert sapin et or", "#2f4f3e", "#a8863f"], ["encre", "Bleu encre et or", "#23395b", "#a8863f"], ["noir", "Noir et or", "#222", "#a8863f"]];
function appliquerApparence() {
  const r = S.reglages;
  const h = document.documentElement;
  h.dataset.theme = { livre: "livre", magazine: "magazine", carnet: "carnet" }[r.style] || "livre";
  h.dataset.style = r.style;
  h.dataset.anim = r.animations ? "oui" : "non";
  h.dataset.mode = r.mode === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "sombre" : "clair") : r.mode;
  h.dataset.niveau = r.niveau;
  h.dataset.palette = r.palette || "douce";
  h.dataset.cuisineTaille = r.tailleCuisine || "normal";
  h.dataset.teinte = r.teinte || "bordeaux";
  requestAnimationFrame(() => {
    const c = getComputedStyle(h).getPropertyValue("--barre").trim() || getComputedStyle(document.body).backgroundColor;
    $$('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", c));
  });
  h.style.fontSize = r.taille + "%";
  const couleur = getComputedStyle(h).getPropertyValue("--barre").trim();
  if (couleur) $('meta[name="theme-color"]').setAttribute("content", couleur);
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", appliquerApparence);

export { PALETTES_UI, TEINTES_UI, appliquerApparence };
