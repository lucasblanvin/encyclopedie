// L'Encyclopédie — module noyau/base.js (découpé de l'ancien app.js le 16/12/2026).

// ───────────── Raccourcis ─────────────
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = window.echapper;
const principal = $("#principal");
const cote = $("#cote");
const largeEcran = matchMedia("(min-width: 720px)");

function normaliser(t) {
  return (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/\s+/g, " ").trim();
}
function nombre(v, dec = 2) {
  const r = Math.round(v * 10 ** dec) / 10 ** dec;
  return r.toLocaleString("fr-FR", { maximumFractionDigits: dec });
}
function toast(msg, action) {
  const t = $("#toast");
  t.innerHTML = esc(msg) + (action ? ` <button>${esc(action.label)}</button>` : "");
  t.hidden = false;
  if (action) $("button", t).onclick = action.fn;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.hidden = true), action ? 12000 : 3000);
}

// ───────────── Données ─────────────
const cache = {};
async function json(url) {
  if (cache[url]) return cache[url];
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return (cache[url] = await r.json());
}
const sommaire = () => json("data/sommaire.json");
const index = () => json("data/recherche.json");
const fiche = (id) => json("data/fiches/" + id + ".json");

export { $, $$, cache, cote, esc, fiche, index, json, largeEcran, nombre, normaliser, principal, sommaire, toast };
