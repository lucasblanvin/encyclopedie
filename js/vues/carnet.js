// Le carnet perso : essais et créations, avec photos, note, résultat, journal pour les essais longs.
// Tout est enregistré dans le téléphone (IndexedDB), jamais en ligne. L'export des réglages l'inclut.
import { ENC as E } from "../noyau/enc.js";
import { $, $$, esc, toast } from "../noyau/base.js";
import { titre } from "../noyau/navigation.js";
import { importer } from "./reglages.js";

// ───────────── Base locale ─────────────
let base;
function db() {
  if (base) return base;
  base = new Promise((ok, ko) => {
    const r = indexedDB.open("encyclopedie-carnet", 2);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains("entrees")) d.createObjectStore("entrees", { keyPath: "id" });
      // Mes photos sur les fiches du manuel (une recette, une herbe, un produit…)
      if (!d.objectStoreNames.contains("photos")) d.createObjectStore("photos", { keyPath: "id" }).createIndex("fiche", "fiche");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  return base;
}
async function op(mode, fn, magasin = "entrees") {
  const d = await db();
  return new Promise((ok, ko) => {
    const t = d.transaction(magasin, mode);
    const res = fn(t.objectStore(magasin));
    t.oncomplete = () => ok(res && res.result);
    t.onerror = () => ko(t.error);
  });
}
const tout = () => op("readonly", (s) => s.getAll());
const lire = (id) => op("readonly", (s) => s.get(id));
const ecrire = (e) => op("readwrite", (s) => s.put(e));
const effacer = (id) => op("readwrite", (s) => s.delete(id));

// Créer une entrée depuis un autre module (outil Salaison, « Faire ma version »…) ; renvoie son id.
E.nouvelleEntreeCarnet = async (champs) => {
  try { const e = normaliserEntree(Object.assign({ id: "c" + Date.now() }, champs)); await ecrire(e); return e.id; }
  catch (x) { toast("Le carnet n'est pas disponible dans ce navigateur"); return null; }
};
E.recettesPerso = () => tout().then((l) => l.map(normaliserEntree).filter((e) => e.type === "recette")).catch(() => []);
E.entreeCarnet = (id) => lire(id).then((e) => (e ? normaliserEntree(e) : null)).catch(() => null);
E.exporterCarnet = () => tout().catch(() => []);
E.importerCarnet = async (liste) => { for (const e of liste || []) await ecrire(e); };

// ───────────── Mes photos sur les fiches ─────────────
E.photos = {
  deLaFiche: (fiche) => op("readonly", (s) => s.index("fiche").getAll(fiche), "photos").then((l) => (l || []).sort((a, b) => a.date - b.date)).catch(() => []),
  toutes: () => op("readonly", (s) => s.getAll(), "photos").catch(() => []),
  ajouter: async (fiche, fichier) => { const p = { id: "p" + Date.now() + Math.random().toString(36).slice(2, 6), fiche, data: await compresser(fichier), date: Date.now(), legende: "" }; await op("readwrite", (s) => s.put(p), "photos"); return p; },
  modifier: (p) => op("readwrite", (s) => s.put(p), "photos"),
  supprimer: (id) => op("readwrite", (s) => s.delete(id), "photos"),
  importer: async (liste) => { for (const p of liste || []) await op("readwrite", (s) => s.put(p), "photos"); },
};

// Photo réduite à 1280 px et compressée, pour ménager la mémoire du téléphone.
function compresser(fichier) {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = ko;
    img.src = URL.createObjectURL(fichier);
  });
}

const etoiles = (n) => [1, 2, 3, 4, 5].map((i) => `<i class="${i <= (n || 0) ? "on" : ""}">★</i>`).join("");
const dateFr = (d) => (d ? new Date(d + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");
const dateCourte = (d) => (d ? new Date(d + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "");
const aujourdhui = () => new Date().toISOString().slice(0, 10);

// ───────────── Les types d'entrées et leurs rubriques ─────────────
// Chaque type a son modèle : on ne voit que les rubriques utiles.
const TYPES = {
  essai: { nom: "Essai", desc: "Refaire une recette, tester une technique, une salaison…", rub: ["objectif", "fiche", "ingredients", "etapes", "journal", "resultat", "ameliorer"] },
  creation: { nom: "Création", desc: "Un plat à toi, de l'idée au dressage", rub: ["objectif", "ingredients", "etapes", "dressage", "accords", "resultat", "ameliorer"] },
  recette: { nom: "Recette perso", desc: "Une recette que tu gardes : famille, ami, stage…", rub: ["rendement", "ingredients", "etapes", "astuces", "fiche"] },
  cours: { nom: "Note de cours", desc: "Ce que tu apprends au CFA : techno, sciences, gestion", rub: ["matiere", "notes", "points"] },
  revision: { nom: "Révision", desc: "Questions et réponses pour l'examen", rub: ["matiere", "points", "qr", "fiche"] },
  idee: { nom: "Idée", desc: "À noter vite pour ne pas l'oublier", rub: ["notes"] },
  levain: { nom: "Levain", desc: "Rafraîchis, rappels, journal de ton levain", rub: ["notes", "rafraichis"] },
};
const STATUTS = [["", "—"], ["encours", "En cours"], ["reussi", "Réussi"], ["rate", "Raté"], ["refaire", "À refaire"]];
const MATIERES = ["Technologie culinaire", "Sciences appliquées", "Gestion", "Pratique", "Hygiène", "Prévention santé environnement", "Autre"];
const RUB = {
  objectif: "Objectif", fiche: "Fiche du manuel liée", ingredients: "Ingrédients", etapes: "Étapes", journal: "Journal de suivi",
  resultat: "Résultat", ameliorer: "À améliorer la prochaine fois", dressage: "Dressage", accords: "Accords", rendement: "Pour combien",
  astuces: "Astuces", matiere: "Matière", notes: "Notes", points: "Points clés à retenir", qr: "Questions et réponses", rafraichis: "Rafraîchis",
};
const AIDE = {
  objectif: "Ce que tu cherches à obtenir (ex. magret séché à 30 % de perte, sauce plus nappante)",
  etapes: "Une étape par ligne", resultat: "Texture, goût, sel, cuisson, aspect…", ameliorer: "Ce que tu changerais",
  dressage: "Assiette, éléments, hauteur, couleurs…", accords: "Vin, boisson, garniture…", astuces: "Les petits secrets de cette recette",
  notes: "Tes notes", points: "Un point par ligne", rendement: "Ex. 4 couverts, 1 terrine de 1 kg",
};

function normaliserEntree(e) {
  // Les anciennes entrées gardent tout : « recette » devient les étapes, « categorie » devient une étiquette.
  if (e.recette && !e.etapes) e.etapes = e.recette;
  if (e.categorie && !(e.tags || []).length) e.tags = [e.categorie];
  return Object.assign({ titre: "", type: "essai", date: aujourdhui(), note: 0, statut: "", epingle: false, tags: [], ficheId: "",
    objectif: "", ingredients: [], etapes: "", resultat: "", ameliorer: "", dressage: "", accords: "", astuces: "", rendement: "",
    matiere: "", notes: "", points: "", qr: [], photos: [], journal: [], objectifPerte: "", rappel: "" }, e);
}
function perte(e, j) {
  const p0 = e.journal[0] && parseFloat(e.journal[0].poids), p = parseFloat(j.poids);
  return p0 && p ? Math.round((1 - p / p0) * 1000) / 10 : null;
}
const derniere = (e) => (e.journal.length ? perte(e, e.journal[e.journal.length - 1]) : null);

// ───────────── Liste ─────────────
E.routes.carnet = async function () {
  E.titre("Mon carnet"); E.onglet("carnet");
  let liste = [];
  try { liste = (await tout()).map(normaliserEntree); } catch (e) { toast("Le carnet n'est pas disponible dans ce navigateur"); }
  const f = { q: "", type: "", statut: "", tri: "date" };
  const n = (t) => liste.filter((e) => e.type === t).length;
  E.principal.innerHTML = `
    <header class="partie-tete carnet-tete"><span class="sur-titre">Mes essais, créations et cours</span><h2 class="grand-titre">Mon carnet</h2>
      <p class="discret">${liste.length ? liste.length + (liste.length > 1 ? " entrées" : " entrée") : "Rien encore : commence par un essai ou une note de cours."}</p></header>
    <div class="cn-outils">
      <label class="cn-cherche"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input id="cn-q" type="search" placeholder="Chercher dans le carnet…" aria-label="Chercher"></label>
      <select id="cn-tri" class="champ" aria-label="Trier"><option value="date">Récents</option><option value="note">Notés</option><option value="titre">A → Z</option></select>
    </div>
    <div class="filtres" id="cn-types"><button class="chip-btn actif" data-type="">Tout</button>${Object.entries(TYPES).map(([k, t]) => n(k) ? `<button class="chip-btn" data-type="${k}">${t.nom} <small>${n(k)}</small></button>` : "").join("")}</div>
    <div class="filtres" id="cn-statuts">${STATUTS.slice(1).map(([k, l]) => liste.some((e) => e.statut === k) ? `<button class="chip-btn" data-statut="${k}">${l}</button>` : "").join("")}</div>
    <div id="cn-liste"></div>
    ${liste.length ? `<div class="actions"><button class="btn" id="cn-pdf-tout">PDF du carnet</button></div>` : ""}
    <button class="fab" id="cn-nouveau"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Nouvelle entrée</span></button>`;

  const carte = (e, i) => {
    const p = derniere(e);
    const aVerifier = e.rappel && e.rappel <= aujourdhui();
    return `<a class="carte-carnet ${e.epingle ? "epingle" : ""}" href="#/carnet-entree/${e.id}" style="--i:${i}">
      ${e.photos[0] ? `<img src="${e.photos[0]}" alt="">` : `<span class="cc-sans-photo cc-${e.type}">${ILLU.type(e.type === "cours" || e.type === "revision" ? "dictionnaire" : "recette")}</span>`}
      <span class="cc-corps">
        <span class="cc-haut"><span class="cc-type">${TYPES[e.type] ? TYPES[e.type].nom : "Entrée"}</span>${e.statut ? `<span class="cc-statut s-${e.statut}">${STATUTS.find((s) => s[0] === e.statut)[1]}</span>` : ""}</span>
        <span class="cf-titre">${esc(e.titre || "Sans titre")}</span>
        ${e.note ? `<span class="etoiles" aria-label="${e.note} sur 5">${etoiles(e.note)}</span>` : ""}
        ${p != null ? `<span class="cc-perte"><i style="width:${Math.min(100, (p / (parseFloat(e.objectifPerte) || 100)) * 100)}%"></i></span><span class="cf-resume">Perte ${E.nombre(p, 1)} %${e.objectifPerte ? " / objectif " + e.objectifPerte + " %" : ""}</span>` : ""}
        <span class="cf-resume">${dateFr(e.date)}${e.matiere ? " · " + esc(e.matiere) : ""}${e.tags.length ? " · " + e.tags.map(esc).join(", ") : ""}</span>
        ${aVerifier ? `<span class="cc-rappel">À vérifier aujourd'hui</span>` : ""}</span></a>`;
  };
  function dessiner() {
    const q = E.normaliser(f.q);
    let l = liste.filter((e) => (!f.type || e.type === f.type) && (!f.statut || e.statut === f.statut)
      && (!q || E.normaliser([e.titre, e.tags.join(" "), e.objectif, e.etapes, e.notes, e.points, e.resultat, e.ingredients.map((x) => x.nom).join(" "), e.qr.map((x) => x.q + " " + x.r).join(" ")].join(" ")).includes(q)));
    l.sort(f.tri === "note" ? (a, b) => b.note - a.note : f.tri === "titre" ? (a, b) => a.titre.localeCompare(b.titre) : (a, b) => (b.date || "").localeCompare(a.date || ""));
    const epingles = l.filter((e) => e.epingle), enCours = l.filter((e) => !e.epingle && e.statut === "encours"), reste = l.filter((e) => !e.epingle && e.statut !== "encours");
    const bloc = (t, x) => (x.length ? `<h3 class="bloc-titre">${t}</h3><div class="grille-carnet">${x.map(carte).join("")}</div>` : "");
    $("#cn-liste").innerHTML = l.length ? (f.q || f.type || f.statut ? `<div class="grille-carnet">${l.map(carte).join("")}</div>` : bloc("Épinglées", epingles) + bloc("En cours", enCours) + bloc(epingles.length || enCours.length ? "Toutes les autres" : "", reste))
      : `<div class="vide"><p>${liste.length ? "Aucune entrée ne correspond." : "Ton carnet est vide."}</p><p class="discret">Touche « Nouvelle entrée » : essai, création, recette perso, note de cours, révision ou idée.</p></div>`;
  }
  const pt = $("#cn-pdf-tout");
  if (pt) pt.onclick = () => E.pdfCarnet(liste.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "")), "Mon carnet");
  $("#cn-q").oninput = (ev) => { f.q = ev.target.value; dessiner(); };
  $("#cn-tri").onchange = (ev) => { f.tri = ev.target.value; dessiner(); };
  $$("[data-type]", $("#cn-types")).forEach((b) => b.onclick = () => { f.type = b.dataset.type; $$("[data-type]", $("#cn-types")).forEach((x) => x.classList.toggle("actif", x === b)); dessiner(); });
  $$("[data-statut]").forEach((b) => b.onclick = () => { f.statut = f.statut === b.dataset.statut ? "" : b.dataset.statut; $$("[data-statut]").forEach((x) => x.classList.toggle("actif", x.dataset.statut === f.statut)); dessiner(); });
  $("#cn-nouveau").onclick = () => {
    const d = $("#dialogue");
    d.className = "feuille";
    d.innerHTML = `<div class="feuille-poignee"></div><p class="feuille-titre">Nouvelle entrée</p>
      ${Object.entries(TYPES).map(([k, t]) => `<button data-nv="${k}"><span class="cn-pastille cc-${k}"></span><span><b>${t.nom}</b><small>${t.desc}</small></span></button>`).join("")}
      <button class="feuille-fermer" data-nv="">Annuler</button>`;
    d.showModal();
    d.onclick = (ev) => {
      const b = ev.target.closest("[data-nv]");
      if (ev.target === d || b) { d.close(); if (b && b.dataset.nv) location.hash = "#/carnet-entree/nouveau?type=" + b.dataset.nv; }
    };
    d.addEventListener("close", () => { d.className = ""; d.onclick = null; }, { once: true });
  };
  dessiner();
};

// ───────────── Une entrée : lecture, puis modification ─────────────
E.routes["carnet-entree"] = async function (id, qs) {
  E.onglet("carnet");
  const nouveau = id === "nouveau";
  const type = new URLSearchParams(qs || "").get("type") || "essai";
  let e = nouveau ? normaliserEntree({ id: "c" + Date.now(), type }) : await lire(id);
  if (!e) { E.principal.innerHTML = `<div class="vide"><p>Entrée introuvable.</p></div>`; return; }
  e = normaliserEntree(e);
  const idx = await E.index();
  let edition = nouveau, minuterie;
  const T = () => TYPES[e.type] || TYPES.essai;
  const a = (r) => T().rub.includes(r);

  async function enregistrer() { try { await ecrire(e); } catch (err) { toast("Enregistrement impossible : mémoire pleine ?"); } }
  const plusTard = () => { clearTimeout(minuterie); minuterie = setTimeout(enregistrer, 500); };

  function graphe() {
    const pts = e.journal.filter((j) => parseFloat(j.poids));
    if (pts.length < 2) return "";
    const W = 320, H = 120, p0 = parseFloat(pts[0].poids);
    const ys = pts.map((j) => parseFloat(j.poids)), min = Math.min(...ys, e.objectifPerte ? p0 * (1 - e.objectifPerte / 100) : Infinity) * 0.98, max = p0 * 1.02;
    const X = (i) => 10 + (i / (pts.length - 1)) * (W - 20), Y = (v) => 10 + (1 - (v - min) / (max - min)) * (H - 30);
    const cible = e.objectifPerte ? Y(p0 * (1 - e.objectifPerte / 100)) : null;
    return `<svg class="cn-graphe" viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe du poids">
      ${cible != null ? `<line x1="10" x2="${W - 10}" y1="${cible}" y2="${cible}" class="cible"/><text x="12" y="${cible - 5}">objectif ${e.objectifPerte} %</text>` : ""}
      <polyline points="${pts.map((j, i) => X(i) + "," + Y(parseFloat(j.poids))).join(" ")}"/>
      ${pts.map((j, i) => `<circle cx="${X(i)}" cy="${Y(parseFloat(j.poids))}" r="3.5"/>`).join("")}
      <text x="10" y="${H - 4}">${dateCourte(pts[0].date)}</text><text x="${W - 10}" y="${H - 4}" text-anchor="end">${dateCourte(pts[pts.length - 1].date)}</text></svg>`;
  }
  const lignes = (t) => (t || "").split("\n").map((x) => x.trim()).filter(Boolean);

  // ── Lecture : une vraie page, propre et lisible ──
  function lecture() {
    E.titre(e.titre || T().nom);
    const fiche = e.ficheId && idx.find((x) => x.id === e.ficheId);
    const sec = (r, html) => (html ? `<section class="cn-sec"><h3>${RUB[r]}</h3>${html}</section>` : "");
    E.principal.innerHTML = `
      <article class="cn-page">
        ${e.photos.length ? `<div class="cn-photos-lecture">${e.photos.map((p, i) => `<img src="${p}" alt="Photo ${i + 1}" data-agrandir="${i}">`).join("")}</div>` : ""}
        <header class="cn-entete">
          <p class="sur-titre">${T().nom}${e.matiere ? " · " + esc(e.matiere) : ""} · ${dateFr(e.date)}</p>
          <h2 class="grand-titre">${esc(e.titre || "Sans titre")}</h2>
          <div class="cn-meta">${e.statut ? `<span class="cc-statut s-${e.statut}">${STATUTS.find((s) => s[0] === e.statut)[1]}</span>` : ""}
            ${e.note ? `<span class="etoiles">${etoiles(e.note)}</span>` : ""}${e.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
          ${e.rappel ? `<p class="cn-rappel ${e.rappel <= aujourdhui() ? "du" : ""}">Prochaine vérification : ${dateFr(e.rappel)}</p>` : ""}
        </header>
        <div class="cn-actions">
          <button class="btn btn-plein" id="cn-modifier">Modifier</button>
          <button class="btn" id="cn-epingle">${e.epingle ? "Désépingler" : "Épingler"}</button>
          ${e.ingredients.length ? `<button class="btn" id="cn-courses">Ajouter aux courses</button>` : ""}
          ${e.type === "recette" && e.ingredients.length ? `<a class="btn btn-plein" href="#/ma-recette/${e.id}">Ouvrir comme une fiche</a>` : ""}
          ${e.type === "essai" || e.type === "creation" ? `<button class="btn" id="cn-en-recette">En faire une recette perso</button>` : ""}
          <button class="btn" id="cn-claude">Copier pour Claude</button>
          <button class="btn" id="cn-pdf">PDF</button>
        </div>
        ${a("objectif") ? sec("objectif", e.objectif && `<p>${esc(e.objectif)}</p>`) : ""}
        ${a("rendement") ? sec("rendement", e.rendement && `<p>${esc(e.rendement)}</p>`) : ""}
        ${a("fiche") && fiche ? sec("fiche", `<a class="lien-fiche" href="#/fiche/${fiche.id}">${esc(fiche.titre)} →</a>`) : ""}
        ${a("ingredients") ? sec("ingredients", e.ingredients.length && `<ul class="cn-ingr">${e.ingredients.map((x) => `<li><span>${esc(x.nom)}</span><b>${esc([x.qte, x.unite].filter(Boolean).join(" "))}</b></li>`).join("")}</ul>`) : ""}
        ${a("etapes") ? sec("etapes", lignes(e.etapes).length && `<ol class="cn-etapes">${lignes(e.etapes).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`) : ""}
        ${a("journal") && e.journal.length ? sec("journal", `${graphe()}<div class="tableau"><table class="cn-journal"><thead><tr><th>Date</th><th>Poids</th><th>Perte</th><th>Notes</th></tr></thead><tbody>
            ${e.journal.map((j) => `<tr><td>${dateCourte(j.date)}</td><td class="num">${j.poids ? esc(j.poids) + "\u00a0g" : "—"}</td><td class="num">${perte(e, j) != null ? E.nombre(perte(e, j), 1) + "\u00a0%" : "—"}</td><td>${esc([j.temp && j.temp + "\u00a0°C", j.hr && j.hr + "\u00a0% HR", j.obs].filter(Boolean).join(" · "))}</td></tr>`).join("")}</tbody></table></div>`) : ""}
        ${a("rafraichis") && e.journal.length ? sec("rafraichis", `<div class="tableau"><table class="cn-journal"><thead><tr><th>Date</th><th>Levain · farine · eau</th><th>Hydrat.</th><th>Notes</th></tr></thead><tbody>
            ${e.journal.slice().reverse().map((j) => `<tr><td>${dateCourte(j.date)}</td><td class="num">${[j.levain, j.farine, j.eau].map((x) => (x ? esc(x) : "—")).join(" · ")} g</td><td class="num">${parseFloat(j.farine) && parseFloat(j.eau) ? Math.round(parseFloat(j.eau) / parseFloat(j.farine) * 100) + "\u00a0%" : "—"}</td><td>${esc([j.temp && j.temp + "\u00a0°C", j.obs].filter(Boolean).join(" · "))}</td></tr>`).join("")}</tbody></table></div>`) : ""}
        ${a("notes") ? sec("notes", e.notes && `<div class="cn-texte">${E.md(e.notes)}</div>`) : ""}
        ${a("points") ? sec("points", lignes(e.points).length && `<ul class="cn-points">${lignes(e.points).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`) : ""}
        ${a("qr") ? sec("qr", e.qr.length && `<div class="cn-qr">${e.qr.map((x, i) => `<details class="qr"><summary><span class="qr-n">${i + 1}</span>${esc(x.q)}</summary><p>${esc(x.r)}</p></details>`).join("")}</div><p class="discret">Touche une question pour voir la réponse.</p>`) : ""}
        ${["dressage", "accords", "resultat", "astuces", "ameliorer"].filter(a).map((r) => sec(r, e[r] && `<div class="cn-texte">${E.md(e[r])}</div>`)).join("")}
      </article>`;
    $("#cn-modifier").onclick = () => { edition = true; dessiner(); };
    $("#cn-pdf").onclick = () => E.pdfCarnet([e], e.titre || "Carnet");
    const er = $("#cn-en-recette");
    if (er) er.onclick = async () => {
      const r = normaliserEntree(Object.assign(structuredClone(e), { id: "c" + Date.now(), type: "recette", titre: e.titre.replace(/,?\s*essai\s*n?°?\s*\d*\s*$/i, ""), date: aujourdhui(), statut: "", journal: [], epingle: false, rappel: "",
        astuces: [e.astuces, e.ameliorer && "À améliorer : " + e.ameliorer].filter(Boolean).join("\n\n") }));
      await ecrire(r); toast("Recette perso créée : elle est dans Mes recettes"); location.hash = "#/carnet-entree/" + r.id;
    };
    $("#cn-epingle").onclick = async () => { e.epingle = !e.epingle; await enregistrer(); toast(e.epingle ? "Épinglée en haut du carnet" : "Désépinglée"); lecture(); };
    const c = $("#cn-courses");
    if (c) c.onclick = () => E.ajouterCourses({ titre: e.titre, recette: { ingredients: [{ items: e.ingredients.map((x) => ({ nom: x.nom, qte: parseFloat(String(x.qte).replace(",", ".")) || null, unite: x.unite || "" })) }] } }, 1);
    $("#cn-claude").onclick = async () => {
      const t = `Voici une entrée de mon carnet (${T().nom}). Peux-tu m'aider à l'améliorer ou la transformer en fiche pour L'Encyclopédie ?\n\nTitre : ${e.titre}\nDate : ${e.date}\n` +
        T().rub.map((r) => { const v = r === "ingredients" ? e.ingredients.map((x) => `- ${[x.qte, x.unite].filter(Boolean).join(" ")} ${x.nom}`).join("\n") : r === "qr" ? e.qr.map((x) => `Q : ${x.q}\nR : ${x.r}`).join("\n") : r === "journal" ? e.journal.map((j) => `- ${j.date} : ${j.poids || "?"} g ${j.obs || ""}`).join("\n") : r === "fiche" ? e.ficheId : e[r]; return v ? `\n${RUB[r]} :\n${v}` : ""; }).join("\n");
      try { await navigator.clipboard.writeText(t); toast("Copié : colle-le dans ta conversation avec Claude"); } catch (err) { toast("Copie impossible"); }
    };
    $$("[data-agrandir]").forEach((im) => im.onclick = () => {
      const d = $("#dialogue"); d.className = "visionneuse";
      d.innerHTML = `<img src="${e.photos[+im.dataset.agrandir]}" alt=""><div class="mp-actions"><button class="btn btn-plein" onclick="this.closest('dialog').close()">Fermer</button></div>`;
      d.showModal(); d.addEventListener("close", () => (d.className = ""), { once: true });
    });
  }

  // ── Modification : enregistrement automatique à chaque changement ──
  function formulaire() {
    E.titre(nouveau ? "Nouvelle entrée" : "Modifier");
    const champ = (r, rows = 3) => `<label class="c-bloc"><h3>${RUB[r]}</h3><textarea data-champ="${r}" rows="${rows}" placeholder="${AIDE[r] || ""}">${esc(e[r])}</textarea></label>`;
    E.principal.innerHTML = `
      <article class="entree-carnet">
        <div class="segment cn-types" role="group" aria-label="Type">${Object.entries(TYPES).map(([k, t]) => `<button data-t="${k}" class="${e.type === k ? "actif" : ""}">${t.nom}</button>`).join("")}</div>
        <input class="titre-champ grand-titre" data-champ="titre" value="${esc(e.titre)}" placeholder="Titre (ex. Magret séché, essai n° 2)" aria-label="Titre">
        <div class="c-grille">
          <label>Date<input type="date" data-champ="date" class="champ" value="${e.date}"></label>
          <label>Statut<select data-champ="statut" class="champ">${STATUTS.map(([k, l]) => `<option value="${k}" ${e.statut === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
          ${a("matiere") ? `<label>Matière<select data-champ="matiere" class="champ"><option value=""></option>${MATIERES.map((m) => `<option ${e.matiere === m ? "selected" : ""}>${m}</option>`).join("")}</select></label>` : ""}
          <label>Étiquettes<input data-champ="tags" class="champ" value="${esc(e.tags.join(", "))}" placeholder="salaison, canard…"></label>
        </div>
        <div class="c-note" role="group" aria-label="Note sur 5">${[1, 2, 3, 4, 5].map((i) => `<button data-note="${i}" class="${i <= e.note ? "on" : ""}" aria-label="${i} sur 5">★</button>`).join("")}</div>

        <section class="c-bloc"><h3>Photos</h3>
          <div class="c-photos">${e.photos.map((p, i) => `<figure><img src="${p}" alt="Photo ${i + 1}"><button data-suppr-photo="${i}" aria-label="Supprimer la photo">✕</button></figure>`).join("")}
            <label class="c-ajout-photo"><input type="file" accept="image/*" id="c-photo" hidden multiple>+ Photo</label></div></section>

        ${a("objectif") ? champ("objectif", 2) : ""}
        ${a("rendement") ? `<label class="c-bloc"><h3>${RUB.rendement}</h3><input data-champ="rendement" class="champ" value="${esc(e.rendement)}" placeholder="${AIDE.rendement}"></label>` : ""}
        ${a("fiche") ? `<label class="c-bloc"><h3>${RUB.fiche}</h3><select data-champ="ficheId" class="champ"><option value="">Aucune</option>${idx.map((x) => `<option value="${x.id}" ${x.id === e.ficheId ? "selected" : ""}>${esc(x.titre)}</option>`).join("")}</select></label>` : ""}
        ${a("ingredients") ? `<section class="c-bloc"><h3>${RUB.ingredients}</h3>
          <div class="cn-ingr-ed">${e.ingredients.map((x, i) => `<div class="cn-ingr-ligne"><input class="champ" data-ing="${i}" data-k="qte" value="${esc(x.qte)}" placeholder="Qté" inputmode="decimal"><input class="champ" data-ing="${i}" data-k="unite" value="${esc(x.unite)}" placeholder="g, cl…"><input class="champ" data-ing="${i}" data-k="nom" value="${esc(x.nom)}" placeholder="Ingrédient"><button class="btn-texte" data-suppr-ing="${i}" aria-label="Retirer">✕</button></div>`).join("")}</div>
          <button class="btn" id="cn-ajout-ing">+ Ingrédient</button></section>` : ""}
        ${a("etapes") ? champ("etapes", 6) : ""}
        ${a("journal") ? `<section class="c-bloc"><h3>${RUB.journal} <small class="discret">séchage, fermentation, maturation…</small></h3>
          <label class="cn-obj">Objectif de perte de poids (%)<input data-champ="objectifPerte" class="champ" inputmode="decimal" value="${esc(e.objectifPerte)}" placeholder="ex. 30"></label>
          <label class="cn-obj">Prochaine vérification<input type="date" data-champ="rappel" class="champ" value="${e.rappel}"></label>
          ${e.journal.length ? `<ul class="cn-releves">${e.journal.map((j, i) => `<li><b>${dateCourte(j.date)}</b> ${j.poids ? esc(j.poids) + " g" : ""}${perte(e, j) != null ? ` <span class="discret">(−${E.nombre(perte(e, j), 1)} %)</span>` : ""} ${esc([j.temp && j.temp + " °C", j.hr && j.hr + " %"].filter(Boolean).join(" · "))} ${esc(j.obs || "")}<button class="btn-texte" data-suppr-j="${i}">retirer</button></li>`).join("")}</ul>` : ""}
          <div class="c-journal">
            <input type="date" id="j-date" class="champ" value="${aujourdhui()}" aria-label="Date du relevé">
            <input id="j-poids" class="champ" inputmode="decimal" placeholder="Poids (g)" aria-label="Poids">
            <input id="j-temp" class="champ" inputmode="decimal" placeholder="T° (°C)" aria-label="Température">
            <input id="j-hr" class="champ" inputmode="decimal" placeholder="Humidité (%)" aria-label="Humidité">
            <input id="j-obs" class="champ" placeholder="Observation" aria-label="Observation">
            <button class="btn" id="j-ajout">Ajouter le relevé</button></div></section>` : ""}
        ${a("rafraichis") ? `<section class="c-bloc"><h3>${RUB.rafraichis}</h3>
          <label class="cn-obj">Prochain rafraîchi<input type="date" data-champ="rappel" class="champ" value="${e.rappel}"></label>
          <div class="actions">${[1, 2, 7].map((n) => `<button class="btn btn-discret" data-rappel="${n}">Dans ${n} jour${n > 1 ? "s" : ""}</button>`).join("")}</div>
          ${e.journal.length ? `<ul class="cn-releves">${e.journal.map((j, i) => `<li><b>${dateCourte(j.date)}</b> ${[j.levain, j.farine, j.eau].map((x) => x || "—").join(" · ")} g ${esc([j.temp && j.temp + " °C", j.obs].filter(Boolean).join(" · "))}<button class="btn-texte" data-suppr-j="${i}">retirer</button></li>`).join("")}</ul>` : ""}
          <div class="c-journal">
            <input type="date" id="r-date" class="champ" value="${aujourdhui()}" aria-label="Date du rafraîchi">
            <input id="r-levain" class="champ" inputmode="decimal" placeholder="Levain (g)" aria-label="Levain gardé">
            <input id="r-farine" class="champ" inputmode="decimal" placeholder="Farine (g)" aria-label="Farine">
            <input id="r-eau" class="champ" inputmode="decimal" placeholder="Eau (g)" aria-label="Eau">
            <input id="r-temp" class="champ" inputmode="decimal" placeholder="T° (°C)" aria-label="Température">
            <input id="r-obs" class="champ" placeholder="Observation (a doublé en 5 h…)" aria-label="Observation">
            <button class="btn" id="r-ajout">Ajouter le rafraîchi</button></div></section>` : ""}
        ${a("notes") ? champ("notes", 6) : ""}
        ${a("points") ? champ("points", 4) : ""}
        ${a("qr") ? `<section class="c-bloc"><h3>${RUB.qr}</h3>${e.qr.map((x, i) => `<div class="cn-qr-ed"><input class="champ" data-qr="${i}" data-k="q" value="${esc(x.q)}" placeholder="Question"><textarea class="champ" data-qr="${i}" data-k="r" rows="2" placeholder="Réponse">${esc(x.r)}</textarea><button class="btn-texte" data-suppr-qr="${i}">retirer</button></div>`).join("")}
          <button class="btn" id="cn-ajout-qr">+ Question</button></section>` : ""}
        ${["dressage", "accords", "resultat", "astuces", "ameliorer"].filter(a).map((r) => champ(r)).join("")}

        <p class="discret cn-auto">Tout s'enregistre au fur et à mesure.</p>
        <div class="actions">
          <button class="btn btn-plein" id="c-fini">Terminé</button>
          <button class="btn" id="c-dupliquer">Dupliquer (essai suivant)</button>
          ${nouveau ? "" : `<button class="btn btn-discret" id="c-supprimer">Supprimer</button>`}
        </div>
      </article>`;
    brancher();
  }
  function brancher() {
    $$("[data-champ]").forEach((c) => c.addEventListener("input", () => {
      const k = c.dataset.champ;
      e[k] = k === "tags" ? c.value.split(",").map((x) => x.trim()).filter(Boolean) : c.value;
      plusTard();
    }));
    $$("[data-t]").forEach((b) => b.onclick = () => { e.type = b.dataset.t; plusTard(); dessiner(); });
    $$("[data-note]").forEach((b) => b.onclick = () => { e.note = +b.dataset.note === e.note ? 0 : +b.dataset.note; plusTard(); dessiner(); });
    $$("[data-ing]").forEach((c) => c.addEventListener("input", () => { e.ingredients[+c.dataset.ing][c.dataset.k] = c.value; plusTard(); }));
    $$("[data-suppr-ing]").forEach((b) => b.onclick = () => { e.ingredients.splice(+b.dataset.supprIng, 1); plusTard(); dessiner(); });
    const ai = $("#cn-ajout-ing"); if (ai) ai.onclick = () => { e.ingredients.push({ qte: "", unite: "", nom: "" }); dessiner(); const l = $$("[data-k=qte]"); l[l.length - 1].focus(); };
    $$("[data-qr]").forEach((c) => c.addEventListener("input", () => { e.qr[+c.dataset.qr][c.dataset.k] = c.value; plusTard(); }));
    $$("[data-suppr-qr]").forEach((b) => b.onclick = () => { e.qr.splice(+b.dataset.supprQr, 1); plusTard(); dessiner(); });
    const aq = $("#cn-ajout-qr"); if (aq) aq.onclick = () => { e.qr.push({ q: "", r: "" }); dessiner(); const l = $$("[data-qr][data-k=q]"); l[l.length - 1].focus(); };
    $("#c-photo").onchange = async (ev) => {
      try { for (const fi of ev.target.files) e.photos.push(await compresser(fi)); await enregistrer(); dessiner(); } catch (err) { toast("Cette image n'a pas pu être lue"); }
    };
    $$("[data-suppr-photo]").forEach((b) => b.onclick = async () => { e.photos.splice(+b.dataset.supprPhoto, 1); await enregistrer(); dessiner(); });
    const ja = $("#j-ajout");
    if (ja) ja.onclick = async () => {
      e.journal.push({ date: $("#j-date").value, poids: $("#j-poids").value.replace(",", "."), temp: $("#j-temp").value.replace(",", "."), hr: $("#j-hr").value.replace(",", "."), obs: $("#j-obs").value.trim() });
      e.journal.sort((x, y) => x.date.localeCompare(y.date));
      if (!e.statut) e.statut = "encours";
      await enregistrer(); dessiner(); toast("Relevé ajouté");
    };
    const ra = $("#r-ajout");
    if (ra) ra.onclick = async () => {
      const v = (id) => $(id).value.replace(",", ".").trim();
      e.journal.push({ date: $("#r-date").value, levain: v("#r-levain"), farine: v("#r-farine"), eau: v("#r-eau"), temp: v("#r-temp"), obs: $("#r-obs").value.trim() });
      e.journal.sort((x, y) => x.date.localeCompare(y.date));
      await enregistrer(); dessiner(); toast("Rafraîchi noté");
    };
    $$("[data-rappel]").forEach((b) => b.onclick = async () => {
      const d = new Date(); d.setDate(d.getDate() + +b.dataset.rappel); e.rappel = d.toISOString().slice(0, 10);
      await enregistrer(); dessiner(); toast("Rappel le " + dateFr(e.rappel));
    });
    $$("[data-suppr-j]").forEach((b) => b.onclick = async () => { e.journal.splice(+b.dataset.supprJ, 1); await enregistrer(); dessiner(); });
    $("#c-fini").onclick = async () => {
      clearTimeout(minuterie); await enregistrer();
      if (nouveau) { location.replace("#/carnet-entree/" + e.id); return; }
      edition = false; dessiner(); window.scrollTo(0, 0);
    };
    $("#c-dupliquer").onclick = async () => {
      clearTimeout(minuterie); await enregistrer();
      const m = /(\d+)\s*$/.exec(e.titre);
      const copie = Object.assign(structuredClone(e), { id: "c" + Date.now(), date: aujourdhui(), titre: m ? e.titre.replace(/\d+\s*$/, +m[1] + 1) : e.titre + " (2)", note: 0, statut: "", resultat: "", journal: [], photos: [], epingle: false, rappel: "" });
      await ecrire(copie); toast("Copie créée : prête pour le prochain essai"); location.hash = "#/carnet-entree/" + copie.id;
    };
    const s = $("#c-supprimer");
    if (s) s.onclick = async () => {
      const d = $("#dialogue");
      d.innerHTML = `<form method="dialog" class="dlg"><h3>Supprimer cette entrée ?</h3><p class="discret">Elle et ses photos seront effacées du téléphone.</p>
        <div class="dlg-actions"><button value="non" class="btn btn-discret">Annuler</button><button value="oui" class="btn btn-plein">Supprimer</button></div></form>`;
      d.showModal();
      d.onclose = async () => { if (d.returnValue === "oui") { clearTimeout(minuterie); await effacer(e.id); toast("Entrée supprimée"); location.hash = "#/carnet"; } };
    };
  }
  const dessiner = () => (edition ? formulaire() : lecture());
  window.addEventListener("hashchange", function garde() { window.removeEventListener("hashchange", garde); clearTimeout(minuterie); if (edition && (e.titre || !nouveau)) ecrire(e); });
  dessiner();
};
