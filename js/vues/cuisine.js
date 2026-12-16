// L'Encyclopédie — module vues/cuisine.js (découpé de l'ancien app.js le 16/12/2026).
import { S, sauver } from "../noyau/etat.js";
import { $, esc, principal, toast } from "../noyau/base.js";
import { durees, quantite } from "../noyau/quantites.js";
import { dessinerMinuteurs, ecranAllume, lancerMinuteur } from "../noyau/minuteurs.js";
import { titre } from "../noyau/navigation.js";
import { facteurs, rendreFiche } from "./fiche.js";

// ───────────── Mode cuisine : une étape à la fois, en grand ─────────────
function modeCuisine(f) {
  const r = f.recette;
  const facteur = facteurs[f.id] || 1;
  const items = r.ingredients.flatMap((g) => g.items);
  const parId = Object.fromEntries(items.filter((i) => i.id).map((i) => [i.id, i]));
  const etapes = [];
  r.phases.forEach((ph, pi) => ph.etapes.forEach((e) => etapes.push({ ph: ph.titre, pi, texte: e })));
  const cases = S.cases[f.id] = S.cases[f.id] || { i: [], e: [] };
  let pos = etapes.findIndex((_, k) => !cases.e.includes(k));
  if (pos < 0) pos = 0;
  const o = document.createElement("div");
  o.className = "cuisine";
  o.style.setProperty("--c", ILLU.couleur(f.partie ? f.partie.numero : 0));
  o.setAttribute("role", "dialog");
  o.setAttribute("aria-label", "Mode cuisine");
  document.body.appendChild(o);
  document.body.classList.add("en-cuisine");
  ecranAllume(true);
  let tic;

  function minuteurDeLEtape() {
    const lab = f.titre + " · étape " + (pos + 1);
    return S.minuteurs.find((m) => m.label.startsWith(lab));
  }
  function dessiner() {
    const e = etapes[pos];
    let texte = mdEnLigne(e.texte).replace(/\[\[([a-z0-9-]+)\]\]/g, (m, id) => `<b class="qte">${parId[id] ? quantite(parId[id], facteur) : id}</b>`);
    texte = texte.replace(/(\d) (h|min|°C)/g, "$1\u00a0$2").replace(/(\d h) (\d)/g, "$1\u00a0$2");
    const d = durees(e.texte)[0];
    const m = minuteurDeLEtape();
    const fait = cases.e.includes(pos);
    o.innerHTML = `
      <header class="cu-tete">
        <button class="rond" data-c="quitter" aria-label="Quitter le mode cuisine"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <span class="cu-titre">${esc(f.titre)} · écran allumé</span>
        <button class="rond" data-c="ingredients" aria-label="Ingrédients"><svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg></button>
      </header>
      <div class="cu-avancement"><span class="cu-phase">Phase ${ILLU.romain(e.pi + 1)} · ${esc(e.ph)}</span><span class="cu-compte">étape ${pos + 1} sur ${etapes.length}</span>
        <div class="cu-barre"><i style="width:${((pos + 1) / etapes.length) * 100}%"></i></div></div>
      <div class="cu-corps">
        <span class="cu-num">${String(pos + 1).padStart(2, "0")}</span>
        <div class="ornement">${ILLU.ornement()}</div>
        <p class="cu-texte">${texte}</p>
        ${fait ? `<p class="cu-fait">Étape faite</p>` : ""}
      </div>
      ${m ? `<div class="cu-minuteur" data-fin="${m.fin}" data-sec="${m.sec}">
          <svg viewBox="0 0 64 64" class="anneau"><circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="27" class="avance"/></svg>
          <div class="cu-min-txt"><b>—</b><span>minuteur · étape ${pos + 1}</span></div>
          <button class="rond" data-c="stop" aria-label="Arrêter le minuteur"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`
        : d ? `<button class="cu-lancer" data-c="lancer" data-sec="${d.sec}"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>Lancer le minuteur · ${esc(d.label)}</button>` : ""}
      <div class="cu-boutons">
        <button class="cu-prec" data-c="prec" ${pos === 0 ? "disabled" : ""}>← Précédente</button>
        <button class="cu-suiv" data-c="suiv">${pos === etapes.length - 1 ? "Terminer la recette" : "Étape faite · suivante →"}</button>
      </div>`;
    majMinuteur();
  }
  function majMinuteur() {
    const b = $(".cu-minuteur", o);
    if (!b) return;
    const reste = Math.max(0, Math.round((+b.dataset.fin - Date.now()) / 1000));
    const h = Math.floor(reste / 3600), mi = Math.floor((reste % 3600) / 60), se = reste % 60;
    $("b", b).textContent = reste ? (h ? `${h}:${String(mi).padStart(2, "0")}:${String(se).padStart(2, "0")}` : `${mi}:${String(se).padStart(2, "0")}`) : "Terminé !";
    $(".avance", b).style.strokeDashoffset = 170 * (1 - reste / +b.dataset.sec);
    b.classList.toggle("sonne", !reste);
  }
  function fermer() {
    clearInterval(tic); o.remove(); document.body.classList.remove("en-cuisine"); ecranAllume(false);
    const champ = $(`.recette[data-id="${f.id}"]`);
    if (champ) rendreFiche(f, principal, {});
  }
  o.onclick = (ev) => {
    const b = ev.target.closest("[data-c]");
    if (!b) return;
    const c = b.dataset.c;
    if (c === "quitter") fermer();
    else if (c === "prec" && pos > 0) { pos--; dessiner(); }
    else if (c === "suiv") {
      if (!cases.e.includes(pos)) cases.e.push(pos);
      sauver();
      if (pos < etapes.length - 1) { pos++; dessiner(); } else { toast("Recette terminée. Bon appétit !"); fermer(); }
    } else if (c === "lancer") { lancerMinuteur(f.titre + " · étape " + (pos + 1), +b.dataset.sec); dessiner(); }
    else if (c === "stop") { const m = minuteurDeLEtape(); S.minuteurs = S.minuteurs.filter((x) => x !== m); sauver(); dessinerMinuteurs(); dessiner(); }
    else if (c === "ingredients") {
      const d = $("#dialogue");
      d.className = "feuille";
      d.innerHTML = `<div class="feuille-poignee"></div><p class="feuille-titre">Ingrédients · ${esc(f.titre)}</p><ul class="feuille-liste">${items.map((it) => `<li><b>${quantite(it, facteur)}</b> ${esc(it.nom)}</li>`).join("")}</ul><button class="feuille-fermer" onclick="this.closest('dialog').close()">Fermer</button>`;
      d.showModal();
      d.addEventListener("close", () => (d.className = ""), { once: true });
    }
  };
  tic = setInterval(majMinuteur, 1000);
  dessiner();
}

export { modeCuisine };
