// L'Encyclopédie — module vues/reglages.js (découpé de l'ancien app.js le 16/12/2026).
import { DEFAUT, S, remplacerS, sauver } from "../noyau/etat.js";
import { $, $$, esc, fiche, json, nombre, principal, toast } from "../noyau/base.js";
import { bip } from "../noyau/minuteurs.js";
import { PALETTES_UI, TEINTES_UI, appliquerApparence } from "../noyau/apparence.js";
import { onglet, titre } from "../noyau/navigation.js";
import { ENC } from "../noyau/enc.js";

// ───────────── Réglages ─────────────
// ───────────── Réglages : un sommaire de rubriques, chacune sur sa page ─────────────
const RUBRIQUES = [
  ["apparence", "Apparence", "Style, couleurs, clair ou sombre, taille du texte", '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 000 17c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.6-1.6-1.6-3 0-1 .8-1.6 1.8-1.6h2.4c2.2 0 4.1-1.8 4.1-4.1C20.5 6.6 16.7 3.5 12 3.5z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>'],
  ["lecture", "Lecture et recettes", "Niveau, couverts, onglet d'ouverture", '<path d="M4 5.5C7 4 10 4.5 12 6c2-1.5 5-2 8-.5V19c-3-1.5-6-1-8 .5-2-1.5-5-2-8-.5z"/><path d="M12 6v13.5"/>'],
  ["cuisine", "Mode cuisine et minuteurs", "Écran allumé, son, vibration, taille", '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'],
  ["donnees", "Mes données", "Sauvegarde, mémoire, remise à zéro", '<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>'],
  ["appli", "L'appli", "Nouveautés, mise à jour, réparer, à propos", '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'],
];
const seg = (cle, choix, val) => `<div class="segment">${choix.map(([v, l]) => `<button data-reg="${cle}" data-val='${JSON.stringify(v)}' class="${val === v ? "actif" : ""}">${l}</button>`).join("")}</div>`;
const interrupteur = (cle, titre, desc, val) => `<label class="reg-ligne"><span><b>${titre}</b>${desc ? `<small>${desc}</small>` : ""}</span>
  <input type="checkbox" class="bascule" data-bascule="${cle}" ${val !== false ? "checked" : ""}></label>`;
const joursDepuis = (d) => (d ? Math.floor((Date.now() - new Date(d + "T12:00")) / 864e5) : null);

async function vueReglages(rub) {
  const r = S.reglages;
  let ver = {};
  try { ver = await json("data/version.json"); } catch (e) {}
  onglet("reglages");
  const j = joursDepuis(r.dernierExport);
  const rappelSauvegarde = j === null || j > 30;

  if (!rub) {
    titre("Réglages");
    const resume = {
      apparence: `${{ livre: "Livre illustré", magazine: "Magazine", carnet: "Carnet de chef" }[r.style]} · ${(PALETTES_UI.find((x) => x[0] === (r.palette || "douce")) || [])[1]} · ${{ auto: "comme le téléphone", clair: "clair", sombre: "sombre" }[r.mode]} · texte ${r.taille} %`,
      lecture: `${{ cap: "CAP", bp: "CAP + BP", chef: "Tout" }[r.niveau]} · ${r.couverts ? r.couverts + " couverts" : "couverts de la recette"}`,
      cuisine: [r.ecran !== false && "écran allumé", r.son !== false && "son", r.vibration !== false && "vibration"].filter(Boolean).join(" · ") || "tout coupé",
      donnees: rappelSauvegarde ? (j === null ? "Jamais sauvegardé" : `Dernière sauvegarde il y a ${j} jours`) : (j === 0 ? "Sauvegardé aujourd'hui" : `Sauvegardé il y a ${j} jour${j > 1 ? "s" : ""}`),
      appli: "Version " + (ver.version || "—"),
    };
    principal.innerHTML = `
      <header class="reg-tete"><h2 class="grand-titre">Réglages</h2></header>
      ${rappelSauvegarde ? `<a class="reg-alerte" href="#/reglages/donnees"><b>Pense à sauvegarder</b><span>Tes favoris, notes, photos et ton carnet ne sont que dans ce téléphone.</span></a>` : ""}
      <nav class="reg-menu">${RUBRIQUES.map(([id, t, d, ic]) => `<a href="#/reglages/${id}" class="reg-rub"><span class="reg-ic"><svg viewBox="0 0 24 24">${ic}</svg></span>
        <span class="reg-txt"><b>${t}</b><small>${esc(resume[id] || d)}</small></span><svg class="reg-fl" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></a>`).join("")}</nav>`;
    return;
  }

  const R = RUBRIQUES.find((x) => x[0] === rub);
  titre(R ? R[1] : "Réglages");
  let html = "";
  if (rub === "apparence") {
    const STYLES = [["livre", "Livre illustré", "Gravures, lettrines, table des matières"], ["magazine", "Magazine", "Grandes typos, couleurs, cartes"], ["carnet", "Carnet de chef", "Kraft, fiches scotchées, notes manuscrites"]];
    html = `
      <section class="bloc"><h3 class="bloc-titre">Style de mise en page</h3>
        <div class="styles-choix">${STYLES.map(([v, n, d]) => `<button class="style-carte ${r.style === v ? "actif" : ""}" data-reg="style" data-val='"${v}"'>
          <span class="sc-apercu sc-${v}" aria-hidden="true"><i></i><i></i><i></i></span><span class="sc-nom">${n}</span><span class="sc-desc">${d}</span></button>`).join("")}</div></section>
      <section class="bloc"><h3 class="bloc-titre">Palette de couleurs</h3>
        <div class="choix-couleurs">${PALETTES_UI.map(([v, n]) => `<button class="pal ${(r.palette || "douce") === v ? "actif" : ""}" data-reg="palette" data-val='"${v}"'><span class="pal-nuancier" data-p="${v}" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>${n}</span></button>`).join("")}</div>
        <p class="discret">Couleurs des parties, des en-têtes Magazine et des intercalaires du Carnet.</p></section>
      ${r.style === "livre" ? `<section class="bloc"><h3 class="bloc-titre">Couleur du Livre illustré</h3>
        <div class="choix-couleurs">${TEINTES_UI.map(([v, n, c1, c2]) => `<button class="pal ${(r.teinte || "bordeaux") === v ? "actif" : ""}" data-reg="teinte" data-val='"${v}"'><span class="pal-nuancier" aria-hidden="true"><i style="background:${c1}"></i><i style="background:${c2}"></i></span><span>${n}</span></button>`).join("")}</div></section>` : ""}
      <section class="bloc"><h3 class="bloc-titre">Clair ou sombre</h3>${seg("mode", [["auto", "Comme le téléphone"], ["clair", "Clair"], ["sombre", "Sombre"]], r.mode)}</section>
      <section class="bloc"><h3 class="bloc-titre">Taille du texte <span class="discret" id="val-taille">${r.taille} %</span></h3>
        <input type="range" min="85" max="140" step="5" value="${r.taille}" id="taille" class="curseur">
        <p class="reg-apercu">Porter le fond à frémissement, puis écumer régulièrement pendant 1 h 30.</p></section>
      <section class="bloc">${interrupteur("animations", "Animations", "Transitions entre les pages, écran d'ouverture", r.animations)}</section>`;
  } else if (rub === "lecture") {
    html = `
      <section class="bloc"><h3 class="bloc-titre">Niveau affiché</h3>${seg("niveau", [["cap", "CAP"], ["bp", "CAP + BP"], ["chef", "Tout"]], r.niveau)}
        <p class="discret">Masque les paliers « Pour aller plus loin » au-dessus du niveau choisi.</p></section>
      <section class="bloc"><h3 class="bloc-titre">Couverts par défaut</h3>
        <div class="reg-couverts"><button class="btn" data-couv="-1">−</button><input type="number" inputmode="numeric" min="1" id="couverts" class="champ" value="${r.couverts || ""}" placeholder="Recette"><button class="btn" data-couv="1">+</button><button class="btn-texte" data-couv="0">Ceux de la recette</button></div>
        <p class="discret">Les recettes s'ouvriront directement pour ce nombre de couverts.</p></section>
      <section class="bloc"><h3 class="bloc-titre">Une recette s'ouvre sur</h3>${seg("ongletDefaut", [["ingredients", "Ingrédients"], ["etapes", "Étapes"], ["savoir", "Savoir"]], r.ongletDefaut || "ingredients")}</section>`;
  } else if (rub === "cuisine") {
    html = `
      <section class="bloc reg-groupe">
        ${interrupteur("ecran", "Garder l'écran allumé", "En mode cuisine, l'écran ne s'éteint pas", r.ecran)}
        ${interrupteur("son", "Son à la fin d'un minuteur", "", r.son)}
        ${interrupteur("vibration", "Vibration à la fin d'un minuteur", "", r.vibration)}</section>
      <section class="bloc"><h3 class="bloc-titre">Taille du texte en mode cuisine</h3>${seg("tailleCuisine", [["normal", "Normale"], ["grand", "Grande"], ["tresgrand", "Très grande"]], r.tailleCuisine || "normal")}
        <p class="discret">Pour lire l'étape de loin, posé sur le plan de travail.</p></section>
      <section class="bloc"><button class="btn" id="test-son">Tester le son et la vibration</button></section>`;
  } else if (rub === "donnees") {
    let place = "";
    try { const e = await navigator.storage.estimate(); place = `${E2(e.usage)} utilisés sur ${E2(e.quota)} disponibles`; } catch (e) {}
    html = `
      <section class="bloc"><h3 class="bloc-titre">Sauvegarde</h3>
        <p>${j === null ? "Tu n'as encore jamais sauvegardé." : (j === 0 ? "Dernière sauvegarde : aujourd'hui." : `Dernière sauvegarde : il y a ${j} jour${j > 1 ? "s" : ""}.`)}</p>
        <p class="discret">Favoris, notes, prix, réglages, photos et carnet restent dans le téléphone. Un fichier de sauvegarde permet de tout retrouver si tu changes de téléphone ou si Firefox efface ses données. Range-le dans un dossier (ou envoie-le-toi par mail).</p>
        <div class="actions"><button class="btn btn-plein" id="exporter">Sauvegarder maintenant</button>
        <label class="btn">Restaurer une sauvegarde<input type="file" accept="application/json,.json" id="importer" hidden></label></div></section>
      <section class="bloc"><h3 class="bloc-titre">Ce qui est enregistré</h3>
        <ul class="reg-chiffres"><li><b>${S.favoris.length}</b> favoris</li><li><b>${Object.keys(S.notes).length}</b> notes</li><li><b>${Object.keys(S.prix).length}</b> prix</li><li><b>${S.historique.length}</b> fiches lues</li><li><b id="nb-carnet">…</b> entrées de carnet</li><li><b id="nb-photos">…</b> photos</li></ul>
        ${place ? `<p class="discret">Mémoire : ${place}.</p>` : ""}</section>
      <section class="bloc"><h3 class="bloc-titre">Remise à zéro</h3>
        <div class="reg-effacer">
          <button class="btn" data-effacer="historique">Effacer l'historique de lecture</button>
          <button class="btn" data-effacer="cases">Décocher toutes les recettes</button>
          <button class="btn" data-effacer="courses">Vider la liste de courses</button>
          <button class="btn btn-discret" data-effacer="reglages">Réglages par défaut</button></div>
        <p class="discret">Ton carnet, tes photos, tes notes et tes favoris ne sont jamais effacés par ces boutons.</p></section>`;
  } else {
    html = `
      <section class="bloc"><h3 class="bloc-titre">Mise à jour</h3>
        <div class="actions"><button class="btn btn-plein" id="maj">Chercher une mise à jour</button></div>
        <p class="discret">L'appli se met à jour toute seule ; ce bouton force la vérification.</p></section>
      <section class="bloc"><h3 class="bloc-titre">Nouveautés</h3>${nouveautesHTML(ver)}</section>
      <section class="bloc"><h3 class="bloc-titre">Réparer l'appli</h3>
        <div class="actions"><button class="btn" id="reparer">Tout retélécharger</button></div>
        <p class="discret">Si l'affichage semble ancien ou cassé. Tes favoris, notes, prix, photos et ton carnet sont conservés.</p></section>
      <section class="bloc"><h3 class="bloc-titre">Installer sur l'écran d'accueil</h3>
        <p class="discret">Dans Firefox : menu ⋮ → « Ajouter à l'écran d'accueil ». L'appli s'ouvre alors en plein écran, comme une vraie appli, et marche hors ligne.</p></section>
      <section class="bloc"><h3 class="bloc-titre">À propos</h3>
        <p class="discret">L'Encyclopédie · ${ver.fiches || 0} fiches · version ${ver.version || "—"}<br>Manuel de cuisine personnel. Fonctionne hors ligne une fois ouvert avec internet.</p></section>`;
  }
  principal.innerHTML = `<div class="reg-page">${html}</div>`;

  // Branchements communs
  $$("[data-reg]").forEach((b) => b.onclick = () => {
    r[b.dataset.reg] = JSON.parse(b.dataset.val); sauver(); appliquerApparence();
    if (["style", "palette", "teinte", "mode"].includes(b.dataset.reg)) vueReglages(rub);
    else $$(`[data-reg="${b.dataset.reg}"]`).forEach((x) => x.classList.toggle("actif", x === b));
  });
  $$("[data-bascule]").forEach((c) => c.onchange = () => { r[c.dataset.bascule] = c.checked; sauver(); appliquerApparence(); });
  const t = $("#taille");
  if (t) { t.oninput = (e) => { r.taille = +e.target.value; $("#val-taille").textContent = r.taille + " %"; appliquerApparence(); }; t.onchange = sauver; }
  const c = $("#couverts");
  if (c) {
    c.onchange = (e) => { const v = parseInt(e.target.value, 10); r.couverts = v > 0 ? v : null; sauver(); };
    $$("[data-couv]").forEach((b) => b.onclick = () => { const d = +b.dataset.couv; r.couverts = d === 0 ? null : Math.max(1, (r.couverts || 4) + d); c.value = r.couverts || ""; sauver(); });
  }
  const ts = $("#test-son");
  if (ts) ts.onclick = () => { if (r.son !== false) bip(); if (r.vibration !== false && navigator.vibrate) navigator.vibrate([200, 100, 200]); };
  if (rub === "donnees") {
    $("#exporter").onclick = async () => { await exporter(); vueReglages("donnees"); };
    $("#importer").onchange = importer;
    if (ENC.exporterCarnet) ENC.exporterCarnet().then((l) => { const x = $("#nb-carnet"); if (x) x.textContent = l.length; });
    if (ENC.photos) ENC.photos.toutes().then((l) => { const x = $("#nb-photos"); if (x) x.textContent = l.length; });
    $$("[data-effacer]").forEach((b) => b.onclick = () => {
      const quoi = b.dataset.effacer;
      const d = $("#dialogue");
      d.innerHTML = `<form method="dialog" class="dlg"><h3>${b.textContent} ?</h3><p class="discret">Cette action ne peut pas être annulée.</p>
        <div class="dlg-actions"><button value="non" class="btn btn-discret">Annuler</button><button value="oui" class="btn btn-plein">Confirmer</button></div></form>`;
      d.showModal();
      d.onclose = () => {
        if (d.returnValue !== "oui") return;
        if (quoi === "historique") S.historique = [];
        if (quoi === "cases") S.cases = {};
        if (quoi === "courses") S.courses = [];
        if (quoi === "reglages") S.reglages = Object.assign({}, DEFAUT.reglages, { dernierExport: r.dernierExport });
        sauver(); appliquerApparence(); toast("C'est fait"); vueReglages("donnees");
      };
    });
  }
  if (rub === "appli") {
    $("#reparer").onclick = async () => {
      toast("Retéléchargement de l'appli…");
      try {
        const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
        await Promise.all(regs.map((x) => x.unregister()));
        const cles = await caches.keys();
        await Promise.all(cles.map((k) => caches.delete(k)));
      } catch (e) {}
      location.reload();
    };
    $("#maj").onclick = async () => {
      const reg = ENC.majReg;
      if (!reg) { location.reload(); return; }
      toast("Recherche en cours…");
      try { await reg.update(); } catch (e) {}
      setTimeout(() => {
        if (reg.waiting) reg.waiting.postMessage("activer");
        else if (reg.installing) toast("Téléchargement de la mise à jour… réessaie dans quelques secondes");
        else toast("Tu as déjà la dernière version");
      }, 1500);
    };
  }

}
const E2 = (o) => (o == null ? "?" : o > 1e9 ? E2b(o / 1e9) + " Go" : o > 1e6 ? E2b(o / 1e6) + " Mo" : Math.round(o / 1e3) + " ko");
const E2b = (x) => (Math.round(x * 10) / 10).toString().replace(".", ",");
function nouveautesHTML(ver) {
  return (ver.nouveautes || []).slice(0, 5).map((n) => `<div class="nouveaute"><b>${esc(n.titre)}</b> <small>${esc(String(n.date))}</small>
    <ul>${(n.details || []).map((d) => `<li>${esc(d)}</li>`).join("")}</ul></div>`).join("") || `<p class="discret">—</p>`;
}
async function exporter() {
  const donnees = Object.assign({}, S, { minuteurs: [] });
  const carnet = ENC.exporterCarnet ? await ENC.exporterCarnet() : [];
  const photos = ENC.photos ? await ENC.photos.toutes() : [];
  const blob = new Blob([JSON.stringify({ app: "encyclopedie", date: new Date().toISOString(), donnees, carnet, photos })], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "encyclopedie-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json";
  S.reglages.dernierExport = new Date().toISOString().slice(0, 10); sauver();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast("Sauvegarde exportée dans Téléchargements");
}
async function importer(e) {
  const fichier = e.target.files[0];
  if (!fichier) return;
  try {
    const j = JSON.parse(await fichier.text());
    if (j.app !== "encyclopedie" || !j.donnees) throw new Error();
    remplacerS(Object.assign(structuredClone(DEFAUT), j.donnees, { reglages: Object.assign({}, DEFAUT.reglages, j.donnees.reglages) }));
    if (j.carnet && ENC.importerCarnet) await ENC.importerCarnet(j.carnet);
    if (j.photos && ENC.photos) await ENC.photos.importer(j.photos);
    sauver(); appliquerApparence(); toast("Sauvegarde importée"); vueReglages("donnees");
  } catch (err) { toast("Ce fichier n'est pas une sauvegarde de L'Encyclopédie"); }
}

// Pages enregistrées auprès de l'aiguillage (noyau/navigation.js)
ENC.routes.reglages = vueReglages;

export { E2, E2b, RUBRIQUES, exporter, importer, interrupteur, joursDepuis, nouveautesHTML, seg, vueReglages };
