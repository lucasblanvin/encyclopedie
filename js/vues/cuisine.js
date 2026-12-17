// L'Encyclopédie — module vues/cuisine.js : le mode cuisine (refait à l'étape 2.6, 17/12/2026).
// Une étape à la fois, en grand, écran allumé. Plusieurs recettes à la fois (ajoutées à la volée).
// Toucher la moitié droite de l'étape = suivante, la moitié gauche = précédente.
// Fold déplié : l'étape à gauche, les ingrédients et les minuteurs à droite.
import { S, sauver } from "../noyau/etat.js";
import { $, $$, esc, fiche, index, principal, toast } from "../noyau/base.js";
import { durees, nomAjuste, quantite } from "../noyau/quantites.js";
import { dessinerMinuteurs, ecranAllume, lancerMinuteur } from "../noyau/minuteurs.js";
import { facteurs, rendreFiche } from "./fiche.js";
import { ENC } from "../noyau/enc.js";

let o = null;          // l'écran du mode cuisine
let session = [];      // les recettes en cours : { f, pos, etapes, parId, items, facteur, cases }
let actif = 0;
let tic = null;

function preparer(f) {
  const r = f.recette;
  const items = r.ingredients.flatMap((g) => g.items);
  const parId = Object.fromEntries(items.filter((i) => i.id).map((i) => [i.id, i]));
  const etapes = [];
  r.phases.forEach((ph, pi) => ph.etapes.forEach((e) => etapes.push({ ph: ph.titre, pi, texte: e })));
  const cases = S.cases[f.id] = S.cases[f.id] || { i: [], e: [] };
  let pos = etapes.findIndex((_, k) => !cases.e.includes(k));
  if (pos < 0) pos = 0;
  return { f, pos, etapes, parId, items, facteur: facteurs[f.id] || 1, cases };
}

let planning = null;   // rétroplanning d'un menu cuisiné en une fois (outils.js)

// f : une fiche, ou une liste de fiches (un menu) ; opts.planning : l'ordre commun des tâches du menu.
function modeCuisine(f, opts = {}) {
  const liste = Array.isArray(f) ? f : [f];
  if (o) { liste.forEach(ajouter); return; }
  session = liste.map(preparer);
  planning = opts.planning || null;
  actif = 0;
  o = document.createElement("div");
  o.className = "cuisine";
  o.setAttribute("role", "dialog");
  o.setAttribute("aria-label", "Mode cuisine");
  document.body.appendChild(o);
  document.body.classList.add("en-cuisine");
  ecranAllume(true);
  o.addEventListener("click", clic);
  tic = setInterval(majMinuteurs, 1000);
  dessiner();
}

function ajouter(f) {
  const i = session.findIndex((x) => x.f.id === f.id);
  if (i >= 0) actif = i;
  else { session.push(preparer(f)); actif = session.length - 1; toast("Recette ajoutée : " + f.titre); }
  dessiner();
}

const etiquette = (R, k, d) => `${R.f.titre} · étape ${k + 1} · ${d.label}`;

function dessiner() {
  const R = session[actif];
  const { f, pos, etapes, parId, facteur, cases } = R;
  o.style.setProperty("--c", ILLU.couleur(f.partie ? f.partie.numero : 0));
  const e = etapes[pos];
  let texte = mdEnLigne(e.texte).replace(/\[\[([a-z0-9-]+)\]\]/g, (m, id) => `<b class="qte">${parId[id] ? quantite(parId[id], facteur) : id}</b>`);
  texte = texte.replace(/(\d) (h|min|°C)/g, "$1\u00a0$2").replace(/(\d h) (\d)/g, "$1\u00a0$2");
  // Les ingrédients cités dans l'étape, avec leur nom
  const cites = [...new Set([...e.texte.matchAll(/\[\[([a-z0-9-]+)\]\]/g)].map((m) => m[1]))].filter((id) => parId[id]);
  const ds = durees(e.texte);
  const enCours = ds.map((d) => [d, S.minuteurs.find((m) => m.label === etiquette(R, pos, d))]);
  const note = (S.notesEtapes[f.id] || {})[pos];
  const fait = cases.e.includes(pos);
  o.innerHTML = `
    <header class="cu-tete">
      <button class="rond" data-c="quitter" aria-label="Quitter le mode cuisine"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <span class="cu-titre">${esc(f.titre)} · écran allumé</span>
      <button class="rond cu-btn-ingr" data-c="ingredients" aria-label="Ingrédients"><svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg></button>
    </header>
    ${planning ? `<button class="chip-btn cu-btn-planning" data-c="planning">Planning du menu</button>` : ""}
    <nav class="cu-recettes" aria-label="Recettes en cours">${session.map((x, i) => `<button class="chip-btn ${i === actif ? "actif" : ""}" data-c="recette" data-i="${i}">${esc(x.f.titre)}<small> · ${x.pos + 1}/${x.etapes.length}</small></button>`).join("")}
      <button class="chip-btn cu-plus" data-c="ajouter" aria-label="Ajouter une recette">+ Recette</button></nav>
    <div class="cu-principal">
      <div class="cu-gauche">
        <div class="cu-avancement"><span class="cu-phase">Phase ${ILLU.romain(e.pi + 1)} · ${esc(e.ph)}</span><span class="cu-compte">étape ${pos + 1} sur ${etapes.length}</span>
          <div class="cu-barre"><i style="width:${((pos + 1) / etapes.length) * 100}%"></i></div></div>
        <div class="cu-corps" data-c="zone">
          <span class="cu-num">${String(pos + 1).padStart(2, "0")}</span>
          <div class="ornement">${ILLU.ornement()}</div>
          <p class="cu-texte">${texte}</p>
          ${cites.length ? `<ul class="cu-ingr-etape">${cites.map((id) => `<li><b>${quantite(parId[id], facteur)}</b> ${esc(nomAjuste(parId[id], facteur))}</li>`).join("")}</ul>` : ""}
          ${fait ? `<p class="cu-fait">Étape faite</p>` : ""}
          ${note ? `<p class="cu-note">Ma note : ${esc(note)}</p>` : ""}
          <p class="cu-aide" aria-hidden="true"><span>‹ toucher à gauche</span><span>toucher à droite ›</span></p>
        </div>
        ${enCours.map(([d, m]) => m ? `<div class="cu-minuteur" data-id="${m.id}" data-fin="${m.fin}" data-sec="${m.sec}">
            <svg viewBox="0 0 64 64" class="anneau"><circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="27" class="avance"/></svg>
            <div class="cu-min-txt"><b>—</b><span>minuteur · ${esc(d.label)}</span></div>
            <button class="rond" data-c="stop" data-id="${m.id}" aria-label="Arrêter le minuteur"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`
          : `<button class="cu-lancer" data-c="lancer" data-sec="${d.sec}" data-label="${esc(d.label)}"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>Lancer le minuteur · ${esc(d.label)}</button>`).join("")}
        <button class="btn-texte cu-btn-note" data-c="note">${note ? "Modifier ma note" : "Ajouter une note à cette étape"}</button>
        <div class="cu-boutons">
          <button class="cu-prec" data-c="prec" ${pos === 0 ? "disabled" : ""}>← Précédente</button>
          <button class="cu-suiv" data-c="suiv">${pos === etapes.length - 1 ? "Terminer la recette" : "Étape faite · suivante →"}</button>
        </div>
      </div>
      <aside class="cu-droite" aria-label="Ingrédients et minuteurs">${panneauDroit()}</aside>
    </div>`;
  majMinuteurs();
}

// Fold déplié : tous les ingrédients de la recette et tous les minuteurs en cours
function panneauDroit() {
  const R = session[actif];
  const mins = S.minuteurs;
  return `<h3>Ingrédients</h3>
    ${R.f.recette.ingredients.map((g) => `<h4>${esc(g.groupe)}</h4><ul class="cu-liste">${g.items.map((it) => `<li><b>${quantite(it, R.facteur)}</b> ${esc(nomAjuste(it, R.facteur))}</li>`).join("")}</ul>`).join("")}
    ${planning ? `<h3>Planning du menu</h3>${planningHTML()}` : ""}
    <h3>Minuteurs</h3>
    ${mins.length ? `<ul class="cu-liste cu-mins">${mins.map((m) => `<li data-fin="${m.fin}"><b class="cu-m-t">—</b> ${esc(m.label)}</li>`).join("")}</ul>` : `<p class="discret">Aucun minuteur en cours.</p>`}`;
}

function planningHTML() {
  return `<ol class="cu-liste cu-planning">${planning.map((x) => `<li class="${session[actif] && session[actif].f.id === x.id ? "en-cours" : ""}"><b>${x.heure}</b> ${esc(x.recette)} · ${mdEnLigne(x.tache)} <small>(${x.duree})</small></li>`).join("")}</ol>`;
}

function format(reste) {
  const h = Math.floor(reste / 3600), mi = Math.floor((reste % 3600) / 60), se = reste % 60;
  return reste ? (h ? `${h}:${String(mi).padStart(2, "0")}:${String(se).padStart(2, "0")}` : `${mi}:${String(se).padStart(2, "0")}`) : "Terminé !";
}
function majMinuteurs() {
  if (!o) return;
  $$(".cu-minuteur", o).forEach((b) => {
    const reste = Math.max(0, Math.round((+b.dataset.fin - Date.now()) / 1000));
    $("b", b).textContent = format(reste);
    $(".avance", b).style.strokeDashoffset = 170 * (1 - reste / +b.dataset.sec);
    b.classList.toggle("sonne", !reste);
  });
  $$(".cu-mins li", o).forEach((li) => { $(".cu-m-t", li).textContent = format(Math.max(0, Math.round((+li.dataset.fin - Date.now()) / 1000))); });
}

function fermer() {
  clearInterval(tic); o.remove(); o = null; planning = null; document.body.classList.remove("en-cuisine"); ecranAllume(false);
  const f = session[0] && session[0].f;
  session = [];
  if (f && $(`.recette[data-id="${f.id}"]`)) rendreFiche(f, principal, {});
}

function avancer(R) {
  if (!R.cases.e.includes(R.pos)) R.cases.e.push(R.pos);
  sauver();
  if (R.pos < R.etapes.length - 1) { R.pos++; dessiner(); return; }
  toast("Recette terminée : " + R.f.titre);
  session.splice(actif, 1);
  if (!session.length) { session = [R]; fermer(); return; }
  actif = Math.min(actif, session.length - 1);
  dessiner();
}

function clic(ev) {
  const b = ev.target.closest("[data-c]");
  if (!b) return;
  const R = session[actif];
  const c = b.dataset.c;
  if (c === "zone") {
    // Mains sales : toucher n'importe où sur l'étape (sauf un lien ou un bouton)
    if (ev.target.closest("a, button")) return;
    const r = b.getBoundingClientRect();
    if (ev.clientX > r.left + r.width / 2) avancer(R);
    else if (R.pos > 0) { R.pos--; dessiner(); }
  }
  else if (c === "quitter") fermer();
  else if (c === "prec" && R.pos > 0) { R.pos--; dessiner(); }
  else if (c === "suiv") avancer(R);
  else if (c === "recette") { actif = +b.dataset.i; dessiner(); }
  else if (c === "ajouter") choisirRecette();
  else if (c === "lancer") { lancerMinuteur(`${R.f.titre} · étape ${R.pos + 1} · ${b.dataset.label}`, +b.dataset.sec); dessiner(); }
  else if (c === "stop") { S.minuteurs = S.minuteurs.filter((x) => String(x.id) !== b.dataset.id); sauver(); dessinerMinuteurs(); dessiner(); }
  else if (c === "note") noterEtape(R);
  else if (c === "planning") {
    const d = $("#dialogue");
    d.className = "feuille";
    d.innerHTML = `<div class="feuille-poignee"></div><p class="feuille-titre">Planning du menu</p>${planningHTML()}<button class="feuille-fermer" onclick="this.closest('dialog').close()">Fermer</button>`;
    d.showModal();
    d.addEventListener("close", () => (d.className = ""), { once: true });
  }
  else if (c === "ingredients") {
    const d = $("#dialogue");
    d.className = "feuille";
    d.innerHTML = `<div class="feuille-poignee"></div><p class="feuille-titre">Ingrédients · ${esc(R.f.titre)}</p><ul class="feuille-liste">${R.items.map((it) => `<li><b>${quantite(it, R.facteur)}</b> ${esc(nomAjuste(it, R.facteur))}</li>`).join("")}</ul><button class="feuille-fermer" onclick="this.closest('dialog').close()">Fermer</button>`;
    d.showModal();
    d.addEventListener("close", () => (d.className = ""), { once: true });
  }
}

// Une note personnelle sur l'étape (« chez moi, 2 min de plus »), gardée dans le téléphone
function noterEtape(R) {
  const d = $("#dialogue");
  const notes = S.notesEtapes[R.f.id] || {};
  d.className = "";
  d.innerHTML = `<form method="dialog" class="dlg"><h3>Note · étape ${R.pos + 1}</h3>
    <textarea rows="4" id="note-etape" placeholder="Ex. : chez moi, 2 min de plus ; feu 6 sur 9">${esc(notes[R.pos] || "")}</textarea>
    <div class="dlg-actions"><button class="btn btn-discret" value="annuler">Annuler</button><button class="btn btn-plein" value="ok">Enregistrer</button></div></form>`;
  d.showModal();
  d.addEventListener("close", () => {
    if (d.returnValue !== "ok") return;
    const v = $("#note-etape").value.trim();
    const n = S.notesEtapes[R.f.id] = S.notesEtapes[R.f.id] || {};
    if (v) n[R.pos] = v; else delete n[R.pos];
    if (!Object.keys(n).length) delete S.notesEtapes[R.f.id];
    sauver(); dessiner();
  }, { once: true });
}

// Ajouter une recette à la volée : favoris et dernières recettes ouvertes
async function choisirRecette() {
  const idx = await index();
  const parId = Object.fromEntries(idx.map((x) => [x.id, x]));
  const deja = session.map((x) => x.f.id);
  const ids = [...new Set([...S.favoris, ...S.historique])].filter((id) => parId[id] && parId[id].type === "recette" && !deja.includes(id)).slice(0, 20);
  const d = $("#dialogue");
  d.className = "feuille";
  d.innerHTML = `<div class="feuille-poignee"></div><p class="feuille-titre">Ajouter une recette</p>
    ${ids.length ? ids.map((id) => `<button data-r="${id}"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>${esc(parId[id].titre)}</button>`).join("")
      : `<p class="discret">Les recettes en favori et les dernières recettes ouvertes apparaissent ici.</p>`}
    <button class="feuille-fermer" data-r="">Fermer</button>`;
  d.showModal();
  d.onclick = async (ev) => {
    const b = ev.target.closest("[data-r]");
    if (ev.target === d || (b && !b.dataset.r)) { d.close(); return; }
    if (!b) return;
    d.close();
    try { ajouter(await fiche(b.dataset.r)); } catch (e) { toast("Cette recette n'a pas pu être ouverte"); }
  };
  d.addEventListener("close", () => { d.className = ""; d.onclick = null; }, { once: true });
}

ENC.modeCuisine = modeCuisine;

export { modeCuisine };
