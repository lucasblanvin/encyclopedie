// L'Encyclopédie — module noyau/quantites.js (découpé de l'ancien app.js le 16/12/2026).
import { $, nombre } from "./base.js";

// ───────────── Quantités ─────────────
const MASSE = { g: 1, kg: 1000 };
const VOLUME = { mL: 1, cL: 10, dL: 100, L: 1000 };

function fraction(v) {
  const n = Math.max(0.5, Math.round(v * 2) / 2);
  const ent = Math.floor(n);
  return n % 1 ? (ent ? ent + " ½" : "½") : String(ent);
}
// Arrondis de cuisine (décision 72) : des grammes ronds, des œufs entiers.
function arrondiG(g) {
  const pas = g < 10 ? 0.5 : g < 50 ? 1 : g < 200 ? 5 : g < 1000 ? 10 : 25;
  return Math.max(pas, Math.round(g / pas) * pas);
}
function arrondiML(ml) {
  const pas = ml < 10 ? 1 : ml < 100 ? 5 : ml < 1000 ? 10 : 50;
  return Math.max(pas, Math.round(ml / pas) * pas);
}
const estOeuf = (it) => /\b(œufs?|oeufs?|jaunes?|blancs?)\b/i.test(it.nom || "");
// Quantité lisible : « 2 kg », « 3 dL », « 4 », « 1 gousse », « PM ».
function quantite(it, f) {
  if (it.qte == null) return it.unite || "";
  const v = it.qte * f;
  const u = it.unite || "";
  const exact = f === 1;
  if (u in MASSE) {
    const g = exact ? v * MASSE[u] : arrondiG(v * MASSE[u]);
    if (g >= 1000) return nombre(g / 1000, 2) + " kg";
    return nombre(g, g < 10 ? 1 : 0) + " g";
  }
  if (u in VOLUME) {
    const ml = exact ? v * VOLUME[u] : arrondiML(v * VOLUME[u]);
    if (ml >= 1000) return nombre(ml / 1000, 2) + " L";
    if (ml >= 100) return nombre(ml / 100, 1) + " dL";
    if (ml >= 10) return nombre(ml / 10, 1) + " cL";
    return nombre(ml, 0) + " mL";
  }
  if (u === "pièce" || u === "pièces" || u === "") return estOeuf(it) && !exact ? String(Math.max(1, Math.round(v))) : fraction(v);
  // Pluriel sur le premier mot : « 2 cuillères à soupe », « 3 gousses », « 2 pincées »
  const [mot, ...reste] = u.split(" ");
  const pl = v >= 2 && !/[sx]$/.test(mot) ? mot + "s" : mot;
  return fraction(v) + " " + [pl, ...reste].join(" ");
}
// Nom recalculé : « Œufs entiers (environ 4) » suit les quantités (nombre entier, au moins 1).
function nomAjuste(it, f) {
  return (it.nom || "").replace(/\(environ (\d+(?:[,.]\d+)?)\)/, (m, n) => `(environ ${Math.max(1, Math.round(parseFloat(n.replace(",", ".")) * f))})`);
}
// Pour la fiche technique : tout en kg, L ou pièces.
function quantiteFT(it, f) {
  if (it.qte == null) return { u: "", q: it.unite || "PM", n: 0 };
  const v = it.qte * f;
  if (it.unite in MASSE) { const n = v * MASSE[it.unite] / 1000; return { u: "kg", q: nombre(n, 3), n }; }
  if (it.unite in VOLUME) { const n = v * VOLUME[it.unite] / 1000; return { u: "L", q: nombre(n, 3), n }; }
  return { u: it.unite || "pièce", q: nombre(v, 2), n: v };
}
// Durées citées dans une étape : « 15 min », « 1 h 30 ».
function durees(texte) {
  const re = /(\d+)\s*h(?:\s*(\d{1,2}))?(?![a-z])|(\d+)\s*min/gi;
  const out = [];
  let m;
  while ((m = re.exec(texte))) {
    const sec = m[3] ? +m[3] * 60 : (+m[1] * 60 + (+m[2] || 0)) * 60;
    out.push({ sec, label: m[0].replace(/\s+/g, " ") });
  }
  return out;
}

export { MASSE, VOLUME, durees, fraction, nomAjuste, quantite, quantiteFT };
