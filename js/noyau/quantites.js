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
// Quantité lisible : « 2 kg », « 3 dL », « 4 », « 1 gousse », « PM ».
function quantite(it, f) {
  if (it.qte == null) return it.unite || "";
  const v = it.qte * f;
  const u = it.unite || "";
  if (u in MASSE) {
    const g = v * MASSE[u];
    if (g >= 1000) return nombre(g / 1000, 2) + " kg";
    return nombre(g, g < 10 ? 1 : 0) + " g";
  }
  if (u in VOLUME) {
    const ml = v * VOLUME[u];
    if (ml >= 1000) return nombre(ml / 1000, 2) + " L";
    if (ml >= 100) return nombre(ml / 100, 1) + " dL";
    if (ml >= 10) return nombre(ml / 10, 1) + " cL";
    return nombre(ml, 0) + " mL";
  }
  if (u === "pièce" || u === "pièces" || u === "") return fraction(v);
  // Pluriel sur le premier mot : « 2 cuillères à soupe », « 3 gousses », « 2 pincées »
  const [mot, ...reste] = u.split(" ");
  const pl = v >= 2 && !/[sx]$/.test(mot) ? mot + "s" : mot;
  return fraction(v) + " " + [pl, ...reste].join(" ");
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
  return out.slice(0, 1);
}

export { MASSE, VOLUME, durees, fraction, quantite, quantiteFT };
