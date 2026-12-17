// L'Encyclopédie — module vues/imprimer.js (étape 2.7, 17/12/2026).
// PDF sobre et imprimable (décisions 2-73 à 2-75) : noir et blanc, une recette par page A4 quand c'est possible.
// Firefox : « Imprimer » puis « Enregistrer au format PDF ». Exports : une fiche, un menu, mes recettes, le carnet.
// Les notes perso sont incluses seulement si la case est cochée.
import { S } from "../noyau/etat.js";
import { $, esc, fiche, toast } from "../noyau/base.js";
import { ENC } from "../noyau/enc.js";
import { nomAjuste, quantite } from "../noyau/quantites.js";
import { duree, facteurs } from "./fiche.js";

const md = (t) => window.md(t || "");

function recetteHTML(f, opts) {
  const r = f.recette;
  const k = facteurs[f.id] || 1;
  const items = r.ingredients.flatMap((g) => g.items);
  const parId = Object.fromEntries(items.filter((i) => i.id).map((i) => [i.id, i]));
  const etape = (t) => mdEnLigne(t).replace(/\[\[([a-z0-9-]+)\]\]/g, (m, id) => `<b>${parId[id] ? quantite(parId[id], k) : id}</b>`);
  const notesEt = S.notesEtapes[f.id] || {};
  let n = 0;
  return `
    ${r.rendement ? `<p class="im-meta">Pour ${esc(String(Math.round(r.rendement.valeur * k * 10) / 10).replace(".", ","))} ${esc(r.rendement.unite)}${r.temps_total ? " · " + duree(r.temps_total) + " au total" : ""}${f.difficulte ? " · difficulté " + f.difficulte + "/5" : ""}</p>` : ""}
    <div class="im-recette">
      <section class="im-ingr"><h3>Ingrédients</h3>${r.ingredients.map((g) => `${g.groupe ? `<h4>${esc(g.groupe)}</h4>` : ""}<ul>${g.items.map((it) => `<li><b>${quantite(it, k)}</b> ${esc(nomAjuste(it, k))}${it.note ? ` <i>(${esc(it.note)})</i>` : ""}</li>`).join("")}</ul>`).join("")}</section>
      <section class="im-etapes"><h3>Étapes</h3>${r.phases.map((ph) => `${ph.titre ? `<h4>${esc(ph.titre)}</h4>` : ""}<ol start="${n + 1}">${ph.etapes.map((e) => { const i = n++; return `<li>${etape(e)}${opts.notes && notesEt[i] ? `<p class="im-note">Ma note : ${esc(notesEt[i])}</p>` : ""}</li>`; }).join("")}</ol>`).join("")}</section>
    </div>
    ${r.progression && r.progression.length ? `<section><h3>Progression</h3><table class="im-table">${r.progression.slice().sort((a, b) => a.debut - b.debut).map((t) => `<tr><td>+${duree(Math.max(0, t.debut)) || "0 min"}</td><td>${duree(t.duree)}</td><td>${mdEnLigne(t.tache)}</td></tr>`).join("")}</table></section>` : ""}`;
}

function ficheHTML(f, opts) {
  return `<article class="im-fiche">
    <header><p class="im-sur">${esc(f.perso ? "Recette perso" : (ENC.TYPES[f.type] || ""))}${f.numero ? " · n° " + f.numero : ""}</p><h1>${esc(f.titre)}</h1>
      ${f.nom_origine ? `<p class="im-sur">${esc(f.nom_origine)}</p>` : ""}${f.resume ? `<p class="im-resume">${esc(f.resume)}</p>` : ""}</header>
    ${f.recette ? recetteHTML(f, opts) : ""}
    ${f.intro && (opts.savoir || !f.recette) ? md(f.intro) : ""}
    ${opts.savoir || !f.recette ? (f.sections || []).filter((s) => s.classe !== "sources" || opts.savoir).map((s) => `<section><h3>${esc(s.titre)}</h3>${md(s.md)}</section>`).join("") : ""}
    ${opts.notes && S.notes[f.id] ? `<section class="im-notes"><h3>Mes notes</h3><p>${esc(S.notes[f.id]).replace(/\n/g, "<br>")}</p></section>` : ""}
    <footer>L'Encyclopédie · manuel de cuisine</footer></article>`;
}

function entreeHTML(e, opts) {
  const lignes = (t) => (t || "").split("\n").map((x) => x.trim()).filter(Boolean);
  return `<article class="im-fiche">
    <header><p class="im-sur">Carnet · ${esc(e.type || "")} · ${esc(e.date || "")}</p><h1>${esc(e.titre || "Sans titre")}</h1></header>
    ${e.objectif ? `<p><b>Objectif :</b> ${esc(e.objectif)}</p>` : ""}${e.rendement ? `<p><b>Pour :</b> ${esc(e.rendement)}</p>` : ""}
    ${(e.ingredients || []).length ? `<h3>Ingrédients</h3><ul>${e.ingredients.map((x) => `<li><b>${esc([x.qte, x.unite].filter(Boolean).join(" "))}</b> ${esc(x.nom)}</li>`).join("")}</ul>` : ""}
    ${lignes(e.etapes).length ? `<h3>Étapes</h3><ol>${lignes(e.etapes).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}
    ${(e.journal || []).length ? `<h3>Journal</h3><table class="im-table">${e.journal.map((j) => `<tr><td>${esc(j.date || "")}</td><td>${esc([j.poids && j.poids + " g", j.levain && "levain " + j.levain + " g", j.farine && "farine " + j.farine + " g", j.eau && "eau " + j.eau + " g"].filter(Boolean).join(" · "))}</td><td>${esc([j.temp && j.temp + " °C", j.hr && j.hr + " % HR", j.obs].filter(Boolean).join(" · "))}</td></tr>`).join("")}</table>` : ""}
    ${["notes", "points", "resultat", "ameliorer", "astuces", "dressage", "accords"].filter((k) => e[k]).map((k) => `<h3>${{ notes: "Notes", points: "Points clés", resultat: "Résultat", ameliorer: "À améliorer", astuces: "Astuces", dressage: "Dressage", accords: "Accords" }[k]}</h3>${md(e[k])}`).join("")}
    ${(e.qr || []).length ? `<h3>Questions et réponses</h3>${e.qr.map((x) => `<p><b>${esc(x.q)}</b><br>${esc(x.r)}</p>`).join("")}` : ""}
    ${opts.photos && (e.photos || []).length ? `<div class="im-photos">${e.photos.map((p) => `<img src="${p}" alt="">`).join("")}</div>` : ""}
  </article>`;
}

// Dialogue des options, puis impression (le PDF s'enregistre depuis l'écran d'impression de Firefox)
function imprimer(titreDoc, fabriquer, options = ["notes", "savoir"]) {
  const d = $("#dialogue");
  const LIB = { notes: "Inclure mes notes perso", savoir: "Inclure la partie Savoir (texte complet de la fiche)", photos: "Inclure les photos" };
  d.className = "";
  d.innerHTML = `<form method="dialog" class="dlg"><h3>PDF · ${esc(titreDoc)}</h3>
    ${options.map((o) => `<label class="case"><input type="checkbox" name="${o}" ${o === "notes" ? "checked" : ""}><span>${LIB[o]}</span></label>`).join("")}
    <p class="discret">Dans l'écran d'impression de Firefox, choisir « Enregistrer au format PDF ».</p>
    <div class="dlg-actions"><button value="non" class="btn btn-discret">Annuler</button><button value="oui" class="btn btn-plein">Créer le PDF</button></div></form>`;
  d.showModal();
  d.addEventListener("close", async () => {
    if (d.returnValue !== "oui") return;
    const f = $("form", d);
    const opts = Object.fromEntries(options.map((o) => [o, f[o].checked]));
    let html;
    try { html = await fabriquer(opts); } catch (e) { toast("Le PDF n'a pas pu être préparé"); return; }
    let zone = $("#impression");
    if (!zone) { zone = document.createElement("div"); zone.id = "impression"; document.body.appendChild(zone); }
    zone.innerHTML = html;
    const ancien = document.title;
    document.title = titreDoc;
    document.documentElement.classList.add("impression");
    const fin = () => { document.documentElement.classList.remove("impression"); zone.innerHTML = ""; document.title = ancien; };
    window.addEventListener("afterprint", fin, { once: true });
    // Laisser les images se charger avant d'ouvrir l'écran d'impression
    await Promise.all([...zone.querySelectorAll("img")].map((i) => (i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; }))));
    // Sous les tests automatiques (webdriver), pas d'écran d'impression : le test imprime lui-même la page.
    setTimeout(() => { if (!navigator.webdriver) window.print(); else window.__pretAImprimer = true; }, 50);
  }, { once: true });
}

ENC.pdfFiche = (f) => imprimer(f.titre, async (o) => ficheHTML(f, o), f.recette ? ["notes", "savoir"] : ["notes"]);
ENC.pdfMenu = (m) => imprimer(m.nom, async (o) => {
  const fs = (await Promise.all(m.fiches.map((id) => fiche(id).catch(() => null)))).filter(Boolean);
  const plan = ENC.retroplanning ? ENC.retroplanning(fs.filter((f) => f.recette), m.service || "12:00") : [];
  return `<article class="im-fiche"><header><p class="im-sur">Menu</p><h1>${esc(m.nom)}</h1></header>
      <ol>${fs.map((f) => `<li>${esc(f.titre)}</li>`).join("")}</ol>
      ${plan.length ? `<h3>Rétroplanning · service à ${esc(m.service || "12:00")}</h3><table class="im-table">${plan.map((x) => `<tr><td>${x.heure}</td><td>${esc(x.recette)}</td><td>${mdEnLigne(x.tache)}</td><td>${x.duree}</td></tr>`).join("")}</table>` : ""}
    </article>` + fs.map((f) => ficheHTML(f, o)).join("");
});
ENC.pdfMesRecettes = (liste, versFiche) => imprimer("Mes recettes", async (o) => liste.map((e) => ficheHTML(versFiche(e), o)).join(""), ["notes"]);
ENC.pdfCarnet = (liste, titreDoc) => imprimer(titreDoc || "Mon carnet", async (o) => liste.map((e) => entreeHTML(e, o)).join(""), ["photos"]);
