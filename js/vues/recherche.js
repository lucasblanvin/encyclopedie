// L'Encyclopédie — module vues/recherche.js (découpé de l'ancien app.js le 16/12/2026).
import { S, sauver } from "../noyau/etat.js";
import { ORDRE_SAISONS, SAISONS, TYPES } from "../noyau/libelles.js";
import { $, $$, esc, fiche, index, normaliser, principal, toast } from "../noyau/base.js";
import { carteFiche, memoire, memoriser, onglet, titre } from "../noyau/navigation.js";
import { ENC } from "../noyau/enc.js";

// ───────────── Recherche ─────────────
// Tolérante aux fautes : un mot introuvable tel quel est remplacé par les mots proches du vocabulaire du manuel
// (une lettre de différence jusqu'à 6 lettres, deux au-delà). Résultats groupés par type de fiche.
let vocabulaire = null;
function lesMots(idx) {
  if (!vocabulaire) {
    const v = new Set();
    for (const f of idx) for (const m of (normaliser(f.titre) + " " + f.t).split(/[^a-z0-9]+/)) if (m.length > 2) v.add(m);
    vocabulaire = [...v];
  }
  return vocabulaire;
}
function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prec = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cour = [i]; let mini = i;
    for (let j = 1; j <= b.length; j++) {
      cour[j] = Math.min(prec[j] + 1, cour[j - 1] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cour[j] = Math.min(cour[j], prec[j - 2] + 1);
      mini = Math.min(mini, cour[j]);
    }
    if (mini > max) return max + 1;
    prec = cour;
  }
  return prec[b.length];
}
function proches(mot, idx) {
  const max = mot.length <= 6 ? 1 : 2;
  return lesMots(idx).filter((v) => v[0] === mot[0] || mot.length > 6)
    .map((v) => [v, distance(mot, v, max)]).filter(([, d]) => d <= max).sort((a, b) => a[1] - b[1]).slice(0, 12).map(([v]) => v);
}

async function vueRecherche(q) {
  titre("Recherche"); onglet("recherche");
  const idx = await index();
  // Au retour sur la page, la recherche tapée et les filtres choisis sont remis (navigation.js, memoire).
  const m = memoire();
  if (typeof m.q === "string") q = m.q;
  let filtreType = m.type || "", filtreSaison = m.saison || "", filtreBadge = m.badge || "";
  principal.innerHTML = `
    <form class="recherche-grande" id="form-r"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
      <input type="search" name="q" value="${esc(q)}" placeholder="Une recette, un produit, un ingrédient…" autocomplete="off"></form>
    <div class="filtres" data-f="type">${["", ...new Set(idx.map((f) => f.type))].map((t) => `<button class="chip-btn ${t === "" ? "actif" : ""}" data-v="${t}">${t ? TYPES[t] : "Tous types"}</button>`).join("")}</div>
    <div class="filtres" data-f="saison">${["", ...ORDRE_SAISONS].map((t) => `<button class="chip-btn ${t === "" ? "actif" : ""}" data-v="${t}">${t ? SAISONS[t] : "Toutes saisons"}</button>`).join("")}</div>
    <div class="filtres" data-f="badge">${[["", "Tout"], ["examen", "Examen CAP"], ["chefrec", "Recette de chef"], ["classique", "Grand classique"], ["BP", "Niveau BP"], ["Chef", "Niveau chef"]].map(([v, l]) => `<button class="chip-btn ${v === "" ? "actif" : ""}" data-v="${v}">${l}</button>`).join("")}</div>
    <div id="resultats"></div>`;
  const champ = $("#form-r input");
  const choisis = { type: filtreType, saison: filtreSaison, badge: filtreBadge };
  $$(".filtres", principal).forEach((g) => $$("button", g).forEach((x) => x.classList.toggle("actif", x.dataset.v === choisis[g.dataset.f])));
  function chercher() {
    memoriser({ q: champ.value, type: filtreType, saison: filtreSaison, badge: filtreBadge });
    const mots = normaliser(champ.value).split(" ").filter(Boolean);
    const notesDe = (id) => normaliser(S.notes[id] || "");
    let res = idx.filter((f) => (!filtreType || f.type === filtreType)
      && (!filtreSaison || (f.saisons || []).includes(filtreSaison)) && (!filtreBadge || (f.marques || []).includes(filtreBadge)));
    const corriges = [];
    if (mots.length) {
      // Pour chaque mot : lui-même s'il existe dans le manuel, sinon les mots proches.
      const variantes = mots.map((m) => {
        if (m.length < 4 || idx.some((f) => f.t.includes(m) || normaliser(f.titre).includes(m))) return [m];
        const p = proches(m, idx);
        if (p.length) corriges.push([m, p[0]]);
        return p.length ? p : [m];
      });
      res = res.map((f) => {
        const tt = normaliser(f.titre);
        const tout = tt + " " + f.t + " " + notesDe(f.id);
        let score = 0;
        for (const vs of variantes) {
          const v = vs.find((x) => tout.includes(x));
          if (!v) return null;
          score += (tt.includes(v) ? 10 : 0) + (tt.startsWith(v) ? 5 : 0) + (vs[0] === v ? 1 : 0);
        }
        return { f, score };
      }).filter(Boolean).sort((a, b) => b.score - a.score).map((x) => x.f);
    }
    // Groupes par type, le groupe le plus pertinent d'abord (ordre d'apparition dans les résultats)
    const groupes = new Map();
    for (const f of res) { if (!groupes.has(f.type)) groupes.set(f.type, []); groupes.get(f.type).push(f); }
    $("#resultats").innerHTML = res.length
      ? `${corriges.length ? `<p class="corrige">Résultats pour ${corriges.map(([a, b]) => `« <b>${esc(b)}</b> » (au lieu de « ${esc(a)} »)`).join(", ")}</p>` : ""}
        <p class="discret">${res.length} fiche${res.length > 1 ? "s" : ""}</p>
        ${[...groupes].map(([t, l]) => `<section class="groupe-res"><h3 class="ch-groupe"><span>${TYPES[t] || t} · ${l.length}</span></h3><div class="grille-fiches">${l.map(carteFiche).join("")}</div></section>`).join("")}`
      : `<div class="vide"><p>Aucune fiche ne correspond.</p><p class="discret">Le manuel grandit au fil des chapitres.</p></div>`;
  }
  champ.addEventListener("input", () => { clearTimeout(chercher.t); chercher.t = setTimeout(chercher, 120); });
  $("#form-r").onsubmit = (e) => { e.preventDefault(); champ.blur(); chercher(); };
  $$(".filtres button").forEach((b) => b.onclick = () => {
    const g = b.parentNode.dataset.f;
    if (g === "type") filtreType = b.dataset.v; else if (g === "saison") filtreSaison = b.dataset.v; else filtreBadge = b.dataset.v;
    $$("button", b.parentNode).forEach((x) => x.classList.toggle("actif", x === b)); chercher();
  });
  chercher();
  if (!q) champ.focus();
}

// ───────────── Favoris et listes nommées (décision 80) ─────────────
// S.listes = [{ nom, ids }] : « À réviser », « À tester »… Une fiche peut être dans plusieurs listes.
function rangerListe(f) {
  S.listes = S.listes || [];
  const d = $("#dialogue");
  d.className = "";
  d.innerHTML = `<form method="dialog" class="dlg"><h3>Ranger dans une liste</h3><p class="discret">${esc(f.titre)}</p>
    ${S.listes.map((l, i) => `<label class="case"><input type="checkbox" name="l" value="${i}" ${l.ids.includes(f.id) ? "checked" : ""}><span>${esc(l.nom)} <small>(${l.ids.length})</small></span></label>`).join("")}
    <input name="nom" class="champ" placeholder="${S.listes.length ? "Ou une nouvelle liste" : "Nom de la liste (ex. À réviser)"}" style="width:100%;margin-top:8px">
    <div class="dlg-actions"><button value="non" class="btn btn-discret">Annuler</button><button value="oui" class="btn btn-plein">Enregistrer</button></div></form>`;
  d.showModal();
  d.addEventListener("close", () => {
    if (d.returnValue !== "oui") return;
    const form = $("form", d);
    const coches = $$('input[name="l"]', form).map((c) => [+c.value, c.checked]);
    for (const [k, on] of coches) {
      const l = S.listes[k]; const pos = l.ids.indexOf(f.id);
      if (on && pos < 0) l.ids.unshift(f.id); else if (!on && pos >= 0) l.ids.splice(pos, 1);
    }
    const nom = form.nom.value.trim();
    if (nom) S.listes.push({ nom, ids: [f.id] });
    if (!S.favoris.includes(f.id) && (nom || coches.some(([, on]) => on))) S.favoris.unshift(f.id);
    sauver(); toast("Listes enregistrées");
    if (location.hash.startsWith("#/favoris")) vueFavoris();
  }, { once: true });
}
ENC.rangerListe = rangerListe;

async function vueFavoris() {
  titre("Favoris"); onglet("favoris");
  const idx = await index();
  const parId = Object.fromEntries(idx.map((f) => [f.id, f]));
  const favs = S.favoris.map((id) => parId[id]).filter(Boolean);
  const hist = S.historique.map((id) => parId[id]).filter(Boolean).slice(0, 12);
  const listes = S.listes || [];
  principal.innerHTML = `
    ${listes.length ? `<nav class="filtres" aria-label="Mes listes">${listes.map((l, i) => `<a class="chip-btn" href="#/favoris" data-aller="${i}">${esc(l.nom)} · ${l.ids.length}</a>`).join("")}</nav>` : ""}
    <section class="bloc"><h3 class="bloc-titre">Mes favoris</h3>
      ${favs.length ? `<div class="grille-fiches">${favs.map(carteFiche).join("")}</div>` : `<p class="discret">Touche le marque-page sur une fiche pour la retrouver ici ; tu peux aussi la ranger dans des listes (« À réviser », « À tester »…).</p>`}</section>
    ${listes.map((l, i) => `<section class="bloc" id="liste-${i}"><h3 class="bloc-titre">${esc(l.nom)}
        <span class="actions-liste"><button class="btn-texte" data-renommer="${i}">Renommer</button><button class="btn-texte" data-supprimer="${i}">Supprimer</button></span></h3>
      ${l.ids.length ? `<div class="grille-fiches">${l.ids.map((id) => parId[id]).filter(Boolean).map(carteFiche).join("")}</div>` : `<p class="discret">Liste vide.</p>`}</section>`).join("")}
    <section class="bloc"><h3 class="bloc-titre">Historique</h3>
      ${hist.length ? `<div class="grille-fiches">${hist.map(carteFiche).join("")}</div>` : `<p class="discret">Les fiches que tu ouvres s'afficheront ici.</p>`}</section>`;
  $$("[data-aller]").forEach((a) => a.onclick = (e) => { e.preventDefault(); $("#liste-" + a.dataset.aller).scrollIntoView({ behavior: "smooth" }); });
  $$("[data-supprimer]").forEach((b) => b.onclick = () => {
    const l = listes[+b.dataset.supprimer];
    if (confirm(`Supprimer la liste « ${l.nom} » ? Les fiches restent dans le manuel.`)) { listes.splice(+b.dataset.supprimer, 1); sauver(); vueFavoris(); }
  });
  $$("[data-renommer]").forEach((b) => b.onclick = () => {
    const l = listes[+b.dataset.renommer];
    const n = prompt("Nouveau nom de la liste", l.nom);
    if (n && n.trim()) { l.nom = n.trim(); sauver(); vueFavoris(); }
  });
}

// Pages enregistrées auprès de l'aiguillage (noyau/navigation.js)
ENC.routes.recherche = (id, qs) => vueRecherche(new URLSearchParams(qs || "").get("q") || "");
ENC.routes.favoris = vueFavoris;

export { rangerListe, vueFavoris, vueRecherche };
