// L'Encyclopédie — module vues/fiche.js (découpé de l'ancien app.js le 16/12/2026).
import { S, sauver } from "../noyau/etat.js";
import { ALLERGENES, META, SAISONS, SECTIONS, TYPES } from "../noyau/libelles.js";
import { $, $$, cache, esc, fiche, index, json, nombre, normaliser, principal, toast } from "../noyau/base.js";
import { durees, nomAjuste, quantite, quantiteFT } from "../noyau/quantites.js";
import { lancerMinuteur } from "../noyau/minuteurs.js";
import { badgesHTML, onglet, titre } from "../noyau/navigation.js";
import { modeCuisine } from "./cuisine.js";
import { ENC } from "../noyau/enc.js";

// ───────────── Fiche ─────────────
async function vueFiche(id) {
  const [f] = await Promise.all([fiche(id), index()]);
  titre(f.titre); onglet("");
  S.historique = [id, ...S.historique.filter((x) => x !== id)].slice(0, 30);
  sauver();
  rendreFiche(f, principal, {});
}

// Lien [mot](dico:cle) : ouvre la page du dictionnaire et met le terme en évidence.
async function vueDico(cle) {
  const index = await json("data/dico.json");
  const e = index[cle];
  if (!e) throw new Error("dico");
  await vueFiche(e[0]);
  const li = $$("li", principal).find((x) => { const b = $("strong", x); return b && normaliser(b.textContent) === normaliser(e[1]); });
  if (li) { li.classList.add("terme-vise"); setTimeout(() => li.scrollIntoView({ block: "center" }), 50); }
}

function rendreFiche(f, el, opts) {
  const fav = S.favoris.includes(f.id);
  const r = f.recette;
  const stats = [];
  if (r && r.rendement) stats.push([nombre(r.rendement.valeur), esc(r.rendement.unite)]);
  if (r && r.temps_total) stats.push([duree(r.temps_total).replace(" ", " "), r.temps_actif ? "dont " + duree(r.temps_actif) + " actif" : "au total"]);
  if (f.difficulte) stats.push([`<span class="toques" role="img" aria-label="Difficulté ${f.difficulte} sur 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= f.difficulte ? "on" : ""}"></i>`).join("")}</span>`, `difficulté ${f.difficulte}/5`]);
  const meta = (META[f.type] || []).filter(([k]) => f[k]);
  const infos = [];
  if (f.niveau) infos.push(`<b class="niv">${f.niveau}</b>`);
  (f.saisons || []).forEach((x) => infos.push(SAISONS[x] || x));
  if (f.allergenes && f.allergenes.length) infos.push("Allergènes : " + f.allergenes.map((a) => (ALLERGENES[a] || a).toLowerCase()).join(", "));
  // Sections repliables (ouvertes par défaut) : toucher le titre les replie.
  const savoir = f.sections.map((s, i) => `<section class="sec ${s.classe ? "sec-" + s.classe : ""}" id="sec-${i}">
        ${s.classe && SECTIONS[s.classe] && SECTIONS[s.classe] !== s.titre ? `<span class="sec-etiquette">${SECTIONS[s.classe]}</span>` : ""}
        <h3 class="sec-titre" role="button" tabindex="0" aria-expanded="true">${esc(s.titre)}</h3><div class="sec-corps">${md(s.md)}</div></section>`).join("");
  // Table des matières cliquable, dès que la fiche a plusieurs sections
  const sommaireFiche = f.sections.length >= 4 ? `<nav class="toc" aria-label="Dans cette fiche"><p class="toc-titre">Dans cette fiche</p><ol>${f.sections.map((s, i) => `<li><button data-toc="${i}">${esc(s.titre)}</button></li>`).join("")}</ol></nav>` : "";
  const prog = r && r.progression && r.progression.length;
  const onglets = r ? [["ingredients", "Ingrédients"], ...(prog ? [["progression", "Progression"]] : []), ["etapes", "Étapes"], ["savoir", "Savoir"], ["ft", "Fiche tech."]] : [];
  const chef = f.chef && (cache["data/recherche.json"] || []).find((x) => x.id === f.chef);
  const FIDELITES = { fidele: "Recette fidèle de", reference: "Recette de référence", traditionnelle: "Recette traditionnelle", esprit: "Dans l'esprit de" };
  const fidelite = f.fidelite && FIDELITES[f.fidelite] ? `<p class="fidelite">${FIDELITES[f.fidelite]}${["fidele", "esprit"].includes(f.fidelite) ? " " + (chef ? `<a href="#/fiche/${chef.id}">${esc(chef.titre)}</a>` : esc(f.chef || "")) : ""}</p>` : "";
  const badges = badgesHTML(f);
  const coul = ILLU.couleur(f.partie ? f.partie.numero : 0);
  const planche = f.partie ? `Pl. ${ILLU.romain(f.numero || folio(f.id) || 1)} — ${esc(f.titre)}` : "";

  el.innerHTML = `
    <article class="fiche fiche-${f.type}" style="--c:${coul}" data-onglet="${r ? S.reglages.ongletDefaut || "ingredients" : "savoir"}">
      <div class="hero">
        <div class="hero-illu">${ILLU.fiche(f.id, f.type)}</div>
        ${planche ? `<span class="legende">${planche}</span>` : ""}
        <span class="hero-num" aria-hidden="true">${f.partie ? f.partie.numero : ""}</span>
        <div class="hero-actions">
          <button class="rond ${fav ? "actif" : ""}" data-act="favori" aria-label="${fav ? "Retirer des favoris" : "Ajouter aux favoris"}"><svg viewBox="0 0 24 24"><path d="M7 4h10v16l-5-4-5 4z"/></svg></button>
          <button class="rond" data-act="plus" aria-label="Plus d'actions"><svg viewBox="0 0 24 24" class="plein"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg></button>
        </div>
        <span class="trombone" aria-hidden="true"></span>
        <div class="tampons" aria-hidden="true">${f.niveau ? `<span class="tampon">${f.niveau}</span>` : ""}${(f.tags || []).includes("examen") ? `<span class="tampon t2">Examen</span>` : ""}${f.type === "chef" ? `<span class="tampon t2">Grand chef</span>` : ""}</div>
      </div>
      <header class="fiche-tete">
        <p class="sur-titre">${f.partie ? `<a href="#/partie/${f.partie.id}">${esc(f.partie.titre)}</a> · ${esc(f.chapitre.titre)}` : TYPES[f.type] || ""}</p>
        <h2 class="grand-titre">${esc(f.titre)}</h2>
        ${f.nom_origine ? `<p class="nom-origine">${esc(f.nom_origine)}</p>` : ""}
        ${fidelite}${badges ? `<div class="badges">${badges}</div>` : ""}
        <div class="ornement">${ILLU.ornement()}</div>
        ${f.resume ? `<p class="chapeau">${esc(f.resume)}</p>` : ""}
        ${stats.length ? `<div class="stats">${stats.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>` : ""}
        ${infos.length ? `<p class="infos">${infos.join(" · ")}</p>` : ""}
        ${r && r.grammage ? `<p class="infos">Grammage : ${esc(r.grammage)}</p>` : ""}
      </header>
      ${meta.length ? `<dl class="meta">${meta.map(([k, l]) => `<div><dt>${l}</dt><dd>${f.type === "epice" && k === "nom_botanique" ? `<em>${esc(f[k])}</em>` : window.mdEnLigne(String(f[k]))}</dd></div>`).join("")}</dl>` : ""}
      ${f.intro && !r ? `<div class="intro">${md(f.intro)}</div>` : ""}
      ${!r ? sommaireFiche : ""}
      ${onglets.length ? `<div class="onglets" role="tablist" aria-label="Sections de la fiche">${onglets.map(([v, l]) => `<button role="tab" data-onglet-choix="${v}" aria-selected="${v === (S.reglages.ongletDefaut || "ingredients")}">${v === "ingredients" ? `<span class="o-court">${l}</span><span class="o-long">Recette</span>` : l}</button>`).join("")}</div>` : ""}
      ${r ? `<div class="recette" data-id="${f.id}"></div>` : ""}
      <div data-panel="savoir">${f.intro && r ? `<div class="intro">${md(f.intro)}</div>` : ""}${r ? sommaireFiche : ""}${savoir}</div>
      <div class="cul-de-lampe" aria-hidden="true">${ILLU.culDeLampe()}</div>
      ${opts.cote ? "" : `<section class="mes-photos"><h3>Mes photos</h3><div class="mp-grille" id="mp-grille"></div>
        <label class="btn mp-ajout"><input type="file" accept="image/*" id="mp-fichier" hidden multiple><svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="17" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M9 6l1.5-2h3L15 6"/></svg>Ajouter une photo</label></section>`}
      ${opts.cote ? "" : `<section class="notes"><h3>Mes notes</h3>
        <textarea placeholder="Tes remarques sur cette fiche : « chez moi, 2 min de plus »…">${esc(S.notes[f.id] || "")}</textarea></section>`}
      <p class="folio" aria-hidden="true">— ${f.numero || folio(f.id)} —</p>
      ${r && !opts.cote ? `<button class="fab" data-act="cuisine"><svg viewBox="0 0 24 24"><path d="M7 3v8M5 3v4a2 2 0 004 0V3M7 11v10M16 3c-2 2-2 7 0 9v9"/></svg><span>Mode cuisine</span></button>` : ""}
    </article>`;

  if (r) rendreRecette(f, $(".recette", el));
  const art = $(".fiche", el);
  $$("[data-onglet-choix]", el).forEach((b) => b.onclick = () => {
    art.dataset.onglet = b.dataset.ongletChoix;
    $$("[data-onglet-choix]", el).forEach((x) => x.setAttribute("aria-selected", x === b));
  });
  if (!opts.cote && "IntersectionObserver" in window) {
    const tete = $(".fiche-tete", el);
    const barre = $(".barre-haut");
    barre.style.setProperty("--c", coul);
    const obs = new IntersectionObserver(([e]) => barre.classList.toggle("repliee", !e.isIntersecting), { rootMargin: "-60px 0px 0px 0px" });
    obs.observe(tete);
    ENC.obsTete && ENC.obsTete.disconnect();
    ENC.obsTete = obs;
  }
  const ta = $(".notes textarea", el);
  if (ta) ta.addEventListener("input", () => {
    if (ta.value.trim()) S.notes[f.id] = ta.value; else delete S.notes[f.id];
    clearTimeout(ta.t); ta.t = setTimeout(sauver, 400);
  });
  $$("[data-act]", el).forEach((b) => b.addEventListener("click", () => actionFiche(b.dataset.act, f, el, b)));
  $$(".sec-titre", el).forEach((h) => {
    const plier = () => { const sec = h.parentElement; const rep = sec.classList.toggle("replie"); h.setAttribute("aria-expanded", String(!rep)); };
    h.addEventListener("click", plier);
    h.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); plier(); } });
  });
  $$("[data-toc]", el).forEach((b) => b.addEventListener("click", () => {
    const sec = $("#sec-" + b.dataset.toc, el);
    sec.classList.remove("replie"); $(".sec-titre", sec).setAttribute("aria-expanded", "true");
    const haut = (opts.cote ? 60 : 120);
    if (opts.cote) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY - haut, behavior: "smooth" });
  }));
  if (!opts.cote) mesPhotos(f, el);
}

// Mes photos : rangées dans le téléphone, la photo « couverture » remplace le dessin en tête de fiche.
async function mesPhotos(f, el) {
  if (!ENC.photos) return;
  const grille = $("#mp-grille", el), hero = $(".hero", el);
  const liste = await ENC.photos.deLaFiche(f.id);
  const couv = liste.find((p) => p.id === S.couvertures[f.id]);
  if (couv && hero) { hero.classList.add("avec-photo"); hero.style.setProperty("--photo", `url("${couv.data}")`); }
  grille.innerHTML = liste.length ? liste.map((p) => `<button class="mp-photo ${couv && couv.id === p.id ? "couv" : ""}" data-photo="${p.id}"><img src="${p.data}" alt="${esc(p.legende || "Ma photo")}" loading="lazy">${p.legende ? `<span>${esc(p.legende)}</span>` : ""}</button>`).join("")
    : `<p class="discret">Ajoute tes propres photos : ton dressage, le produit acheté au marché, une herbe cueillie…</p>`;
  $("#mp-fichier", el).onchange = async (ev) => {
    const fichiers = [...ev.target.files];
    if (!fichiers.length) return;
    try {
      for (const fi of fichiers) await ENC.photos.ajouter(f.id, fi);
      toast(fichiers.length > 1 ? fichiers.length + " photos ajoutées" : "Photo ajoutée");
    } catch (e) { toast("Cette image n'a pas pu être enregistrée"); }
    mesPhotos(f, el);
  };
  $$("[data-photo]", grille).forEach((b) => b.onclick = () => {
    const p = liste.find((x) => x.id === b.dataset.photo);
    const d = $("#dialogue");
    d.className = "visionneuse";
    d.innerHTML = `<img src="${p.data}" alt="">
      <input class="champ" id="mp-legende" value="${esc(p.legende || "")}" placeholder="Légende (ex. dressage du 12 mars, stage)">
      <div class="mp-actions">
        <button class="btn" data-v="couv">${S.couvertures[f.id] === p.id ? "Retirer de la couverture" : "Mettre en couverture"}</button>
        <button class="btn btn-discret" data-v="suppr">Supprimer</button>
        <button class="btn btn-plein" data-v="fermer">Fermer</button></div>`;
    d.showModal();
    d.onclick = async (ev) => {
      const v = ev.target.closest("[data-v]");
      if (!v) return;
      const leg = $("#mp-legende").value.trim();
      if (leg !== (p.legende || "")) { p.legende = leg; await ENC.photos.modifier(p); }
      if (v.dataset.v === "couv") { if (S.couvertures[f.id] === p.id) delete S.couvertures[f.id]; else S.couvertures[f.id] = p.id; sauver(); }
      if (v.dataset.v === "suppr") { await ENC.photos.supprimer(p.id); if (S.couvertures[f.id] === p.id) { delete S.couvertures[f.id]; sauver(); } toast("Photo supprimée"); }
      d.close();
    };
    d.addEventListener("close", () => { d.className = ""; d.onclick = null; hero && hero.classList.remove("avec-photo"); mesPhotos(f, el); }, { once: true });
  });
}
// Numéro de page façon livre : la place de la fiche dans l'index.
function folio(id) {
  const idx = cache["data/recherche.json"] || [];
  const i = idx.findIndex((x) => x.id === id);
  return i >= 0 ? i + 1 : "";
}
function duree(min) {
  if (min >= 2880) { const j = Math.round(min / 1440); return `${j} j`; }
  return min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? " " + String(min % 60).padStart(2, "0") : ""}` : `${min} min`;
}
const facteurs = {};

function actionFiche(act, f, el, b) {
  if (act === "favori") {
    const i = S.favoris.indexOf(f.id);
    if (i >= 0) S.favoris.splice(i, 1); else S.favoris.unshift(f.id);
    sauver();
    b.classList.toggle("actif", i < 0);
    if (i < 0) toast("Ajoutée aux favoris", { label: "Ranger dans une liste", fn: () => ENC.rangerListe(f) });
    else toast("Retirée des favoris");
  } else if (act === "cuisine") {
    modeCuisine(f);
  } else if (act === "plus") {
    menuFiche(f);
  }
}

// Menu ⋯ : les actions secondaires, dans une feuille qui monte du bas.
function menuFiche(f) {
  const r = f.recette;
  const photos = "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(f.titre.replace(/^(L'|Le |La |Les )/, "") + (f.type === "chef" ? " chef cuisinier" : " cuisine"));
  const d = $("#dialogue");
  d.className = "feuille";
  d.innerHTML = `<div class="feuille-poignee"></div><p class="feuille-titre">${esc(f.titre)}</p>
    ${r ? `<button data-m="courses"><svg viewBox="0 0 24 24"><path d="M4 5h2l2 11h10l2-8H7"/><circle cx="9.5" cy="19.5" r="1.2"/><circle cx="16.5" cy="19.5" r="1.2"/></svg>Ajouter à la liste de courses</button>
    <button data-m="menu"><svg viewBox="0 0 24 24"><path d="M6 3.5h12v17H6z"/><path d="M9 8h6M9 11.5h6M9 15h4"/></svg>Ajouter à un menu</button>
    ${f.perso ? "" : `<button data-m="version"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Faire ma version</button>`}` : ""}
    <button data-m="liste"><svg viewBox="0 0 24 24"><path d="M7 4h10v16l-5-4-5 4z"/></svg>Ranger dans une liste…</button>
    <button data-m="pdf"><svg viewBox="0 0 24 24"><path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M10 13h5M10 16.5h5"/></svg>PDF à imprimer ou partager</button>
    <button data-m="maphoto"><svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="17" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M9 6l1.5-2h3L15 6"/></svg>Ajouter ma photo</button>
    <a href="${photos}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8 8"/></svg>Voir des photos sur internet</a>
    <button data-m="fermer" class="feuille-fermer">Fermer</button>`;
  d.showModal();
  d.onclick = (e) => {
    const b = e.target.closest("[data-m]");
    if (e.target === d || (b && b.dataset.m === "fermer")) { d.close(); return; }
    if (!b) { if (e.target.closest("a")) d.close(); return; }
    d.close();
    if (b.dataset.m === "courses" && ENC.ajouterCourses) ENC.ajouterCourses(f, facteurs[f.id] || 1);
    else if (b.dataset.m === "menu" && ENC.ajouterMenu) setTimeout(() => ENC.ajouterMenu(f), 50);
    else if (b.dataset.m === "pdf" && ENC.pdfFiche) setTimeout(() => ENC.pdfFiche(f), 50);
    else if (b.dataset.m === "version" && ENC.faireMaVersion) ENC.faireMaVersion(f);
    else if (b.dataset.m === "liste" && ENC.rangerListe) setTimeout(() => ENC.rangerListe(f), 50);
    else if (b.dataset.m === "maphoto") { const i = $("#mp-fichier"); if (i) { i.closest("section").scrollIntoView({ behavior: "smooth" }); i.click(); } }
  };
  d.addEventListener("close", () => { d.className = ""; d.onclick = null; }, { once: true });
}

// ───────────── Recette : quantités, cases, minuteurs, fiche technique ─────────────
function rendreRecette(f, el) {
  const r = f.recette;
  const base = r.rendement ? r.rendement.valeur : 1;
  let facteur = 1;
  if (r.rendement && r.rendement.unite === "couverts" && S.reglages.couverts) facteur = S.reglages.couverts / base;
  const items = r.ingredients.flatMap((g) => g.items);
  const parId = Object.fromEntries(items.filter((i) => i.id).map((i) => [i.id, i]));
  const cases = S.cases[f.id] = S.cases[f.id] || { i: [], e: [] };

  function dessiner() {
    let n = 0;
    facteurs[f.id] = facteur;
    el.innerHTML = `
      <div data-panel="ingredients">
      <div class="rec-reglage">
        <label>Pour
          <span class="stepper"><button data-pas="-1" aria-label="Moins">−</button>
          <input type="number" inputmode="decimal" min="0" step="any" value="${nombre(base * facteur, 2).replace(",", ".").replace(/\s/g, "")}" class="rendement">
          <button data-pas="1" aria-label="Plus">+</button></span>
          ${esc(r.rendement ? r.rendement.unite : "")}</label>
        <details class="ajuster"><summary>Ajuster sur un ingrédient</summary>
          <div class="ajuster-corps">
            <select>${items.filter((i) => i.qte != null).map((i) => `<option value="${i.id}">${esc(i.nom)} (${esc(i.unite || "pièce")})</option>`).join("")}</select>
            <input type="number" inputmode="decimal" step="any" placeholder="J'en ai…">
            <button class="btn">Calculer</button>
          </div>
        </details>
        ${facteur !== 1 ? `<button class="btn-texte" data-reset>Revenir à ${nombre(base)} ${esc(r.rendement.unite)}</button>` : ""}
      </div>
      ${r.materiel ? `<p class="materiel"><span>Matériel</span> ${r.materiel.map(esc).join(" · ")}</p>` : ""}
        <section class="ingredients">
          ${r.ingredients.map((g) => `<h4>${esc(g.groupe)}</h4><ul>${g.items.map((it) => {
            const k = it.id || it.nom;
            return `<li><label class="case"><input type="checkbox" data-ing="${esc(k)}" ${cases.i.includes(k) ? "checked" : ""}>
              <span class="q">${quantite(it, facteur)}</span><span class="n">${esc(nomAjuste(it, facteur))}${it.note ? ` <small>(${esc(it.note)})</small>` : ""}</span><span class="pts" aria-hidden="true"></span></label></li>`;
          }).join("")}</ul>`).join("")}
        </section>
      </div>
      ${r.progression && r.progression.length ? `<div data-panel="progression">${progression(r.progression)}</div>` : ""}
      <div data-panel="etapes">
        <section class="progression">
          ${r.phases.map((ph, pi) => `<h4><span class="ph-num">Phase ${ILLU.romain(pi + 1)}</span> ${esc(ph.titre)}</h4><ol>${ph.etapes.map((e, ei) => {
            const k = n++;
            const texte = mdEnLigne(e).replace(/\[\[([a-z0-9-]+)\]\]/g, (m, id) => `<b class="qte">${parId[id] ? quantite(parId[id], facteur) : id}</b>`);
            const ds = durees(e);
            const note = (S.notesEtapes[f.id] || {})[k];
            return `<li class="${cases.e.includes(k) ? "fait" : ""}"><span class="num" aria-hidden="true">${ei + 1}</span><label class="case"><input type="checkbox" data-etape="${k}" ${cases.e.includes(k) ? "checked" : ""}><span>${texte}</span></label>
              ${ds.length ? `<span class="minuts">${ds.map((d) => `<button class="minut" data-sec="${d.sec}" data-label="${esc(f.titre)} · ${esc(d.label)}">⏱ ${esc(d.label)}</button>`).join("")}</span>` : ""}
              ${note ? `<p class="note-etape">Ma note : ${esc(note)}</p>` : ""}</li>`;
          }).join("")}</ol>`).join("")}
          <button class="btn-texte" data-vider>Décocher tout</button>
        </section>
      </div>
      <div data-panel="ft"><section class="ft">${ficheTechnique(f, facteur)}</section></div>`;
    brancher();
  }

  function brancher() {
    const champ = $(".rendement", el);
    champ.addEventListener("change", () => { const v = parseFloat(champ.value); if (v > 0) { facteur = v / base; dessiner(); } });
    $$("[data-pas]", el).forEach((b) => b.onclick = () => {
      const v = Math.max(1, Math.round(base * facteur) + +b.dataset.pas);
      facteur = v / base; dessiner();
    });
    const aj = $(".ajuster", el);
    $("button", aj).onclick = () => {
      const it = parId[$("select", aj).value]; const v = parseFloat($("input", aj).value);
      if (it && v > 0) { facteur = v / it.qte; dessiner(); toast("Recette recalculée"); }
    };
    const rs = $("[data-reset]", el); if (rs) rs.onclick = () => { facteur = 1; dessiner(); };
    $$("input[data-ing]", el).forEach((c) => c.onchange = () => { basculer(cases.i, c.dataset.ing, c.checked); });
    $$("input[data-etape]", el).forEach((c) => c.onchange = () => { basculer(cases.e, +c.dataset.etape, c.checked); c.closest("li").classList.toggle("fait", c.checked); });
    $("[data-vider]", el).onclick = () => { cases.i = []; cases.e = []; sauver(); dessiner(); };
    $$(".minut", el).forEach((b) => b.onclick = () => lancerMinuteur(b.dataset.label, +b.dataset.sec));
    const hd = $(".prog-debut input", el);
    if (hd) hd.onchange = () => { S.reglages.debutProgression = hd.value || "08:00"; sauver(); dessiner(); };
    $$(".ft input[data-prix]", el).forEach((c) => c.onchange = () => {
      const v = parseFloat(c.value.replace(",", "."));
      if (v >= 0) S.prix[c.dataset.prix] = v; else delete S.prix[c.dataset.prix];
      sauver(); $(".ft", el).innerHTML = ficheTechnique(f, facteur); brancher();
    });
  }
  function basculer(liste, k, on) { const i = liste.indexOf(k); if (on && i < 0) liste.push(k); if (!on && i >= 0) liste.splice(i, 1); sauver(); }
  dessiner();
}

// Progression (charte, section 4) : l'ordre des tâches et le timing, comme au CAP.
// Chaque tâche : {debut, duree, tache} en minutes depuis le début du travail (négatif = la veille ou avant).
function progression(liste) {
  const debut = S.reglages.debutProgression || "08:00";
  const [hh, mm] = debut.split(":").map(Number);
  const zero = hh * 60 + mm;
  const tri = [...liste].sort((a, b) => a.debut - b.debut);
  const min = Math.min(0, ...tri.map((t) => t.debut));
  const max = Math.max(...tri.map((t) => t.debut + t.duree));
  const span = Math.max(1, max - min);
  const heure = (m) => { const v = zero + m; const j = Math.floor(v / 1440); const r = ((v % 1440) + 1440) % 1440;
    return `${Math.floor(r / 60)} h ${String(r % 60).padStart(2, "0")}` + (j === -1 ? " (la veille)" : j < -1 ? ` (J${j})` : j > 0 ? " (le lendemain)" : ""); };
  return `<section class="prog">
    <label class="prog-debut">Début du travail <input type="time" value="${esc(debut)}"></label>
    <ol class="prog-liste">${tri.map((t) => `<li style="--g:${((t.debut - min) / span * 100).toFixed(2)}%;--l:${Math.max(1.5, t.duree / span * 100).toFixed(2)}%">
      <span class="prog-h">${heure(t.debut)}</span><span class="prog-d">${duree(t.duree)}</span>
      <span class="prog-t">${mdEnLigne(t.tache)}</span><span class="prog-barre" aria-hidden="true"><i></i></span></li>`).join("")}</ol>
    <p class="discret">Fin prévue : ${heure(max)} · durée totale ${duree(max - min)}.</p></section>`;
}

function ficheTechnique(f, facteur) {
  const r = f.recette;
  let total = 0;
  const lignes = r.ingredients.map((g) => {
    const corps = g.items.map((it) => {
      const q = quantiteFT(it, facteur);
      const cle = normaliser(it.nom) + "|" + q.u;
      const p = S.prix[cle];
      const t = p != null && q.n ? p * q.n : null;
      if (t) total += t;
      return `<tr><td>${esc(it.nom)}</td><td>${esc(q.u)}</td><td class="num">${q.q}</td>
        <td class="num">${q.n ? `<input data-prix="${esc(cle)}" inputmode="decimal" value="${p != null ? String(p).replace(".", ",") : ""}" placeholder="€">` : ""}</td>
        <td class="num">${t != null ? nombre(t, 2) + " €" : ""}</td></tr>`;
    }).join("");
    return `<tr class="ft-groupe"><td colspan="5">${esc(g.groupe)}</td></tr>${corps}`;
  }).join("");
  const nb = r.rendement && r.rendement.unite === "couverts" ? r.rendement.valeur * facteur : null;
  return `<div class="tableau"><table class="table-ft">
    <thead><tr><th>Denrées</th><th>Unité</th><th>Quantité</th><th>Prix unitaire</th><th>Total</th></tr></thead>
    <tbody>${lignes}</tbody>
    <tfoot><tr><td colspan="4">Coût total</td><td class="num">${total ? nombre(total, 2) + " €" : "—"}</td></tr>
    ${nb && total ? `<tr><td colspan="4">Coût par couvert</td><td class="num">${nombre(total / nb, 2)} €</td></tr>` : ""}</tfoot>
    </table></div><p class="discret">Saisis un prix unitaire (au kg, au litre ou à la pièce) : il est mémorisé pour toutes les fiches.</p>
    ${nb && total ? `<p><a class="btn" href="#/prix?cout=${(total / nb).toFixed(2)}&titre=${encodeURIComponent(f.titre)}">Calculer le prix de vente</a></p>` : ""}`;
}


// Pages enregistrées auprès de l'aiguillage (noyau/navigation.js)
// La fiche « Calendrier des saisons » s'ouvre dans l'outil Saisons, qui l'affiche avec le choix du mois (un seul endroit).
ENC.routes.fiche = (id, qs) => (id === "calendrier-saisons" ? location.replace("#/saisons") : vueFiche(id, qs));
ENC.routes.dico = vueDico;
ENC.rendreFiche = rendreFiche;

export { actionFiche, duree, facteurs, ficheTechnique, folio, menuFiche, mesPhotos, rendreFiche, rendreRecette, vueDico, vueFiche };
