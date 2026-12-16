// L'Encyclopédie — module noyau/apparence.js (découpé de l'ancien app.js le 16/12/2026).
import { S } from "./etat.js";
import { $, $$ } from "./base.js";
import { STYLES, migrerReglages } from "./styles.js";

// ───────────── Apparence ─────────────
function appliquerApparence() {
  const r = migrerReglages(S.reglages);
  const h = document.documentElement;
  h.dataset.theme = r.style;
  h.dataset.style = r.style;
  h.dataset.variante = r.variante;
  h.dataset.anim = r.animations ? "oui" : "non";
  h.dataset.mode = r.mode === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "sombre" : "clair") : r.mode;
  h.dataset.niveau = r.niveau;
  h.dataset.cuisineTaille = r.tailleCuisine || "normal";
  requestAnimationFrame(() => {
    const c = getComputedStyle(h).getPropertyValue("--barre").trim() || getComputedStyle(document.body).backgroundColor;
    $$('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", c));
  });
  h.style.fontSize = r.taille + "%";
  const couleur = getComputedStyle(h).getPropertyValue("--barre").trim();
  if (couleur) $('meta[name="theme-color"]').setAttribute("content", couleur);
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", appliquerApparence);

export { STYLES, appliquerApparence };
