// Le carnet perso : essais et créations, avec photos, note, résultat, journal pour les essais longs.
// Tout est enregistré dans le téléphone (IndexedDB), jamais en ligne. L'export des réglages l'inclut.
(function () {
  "use strict";
  const E = window.ENC;
  const { $, $$, esc, toast } = E;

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

  // ───────────── Liste ─────────────
  E.routes.carnet = async function () {
    E.titre("Mon carnet"); E.onglet("carnet");
    let liste = [];
    try { liste = (await tout()).sort((a, b) => (b.date || "").localeCompare(a.date || "")); } catch (e) { toast("Le carnet n'est pas disponible dans ce navigateur"); }
    let filtre = "";
    E.principal.innerHTML = `
      <header class="partie-tete"><span class="sur-titre">Mes essais et créations</span><h2 class="grand-titre">Mon carnet</h2></header>
      <div class="actions"><a class="btn btn-plein" href="#/carnet-entree/nouveau">Nouvelle entrée</a></div>
      <div class="filtres">${[["", "Tout"], ["essai", "Essais"], ["creation", "Créations"]].map(([v, l]) => `<button class="chip-btn ${v === "" ? "actif" : ""}" data-v="${v}">${l}</button>`).join("")}</div>
      <div id="carnet-liste"></div>`;
    const dessiner = () => {
      const l = liste.filter((e) => !filtre || e.type === filtre);
      $("#carnet-liste").innerHTML = l.length ? `<div class="grille-carnet">${l.map((e, i) => `<a class="carte-carnet" href="#/carnet-entree/${e.id}" style="--i:${i}">
          ${e.photos && e.photos[0] ? `<img src="${e.photos[0]}" alt="">` : `<span class="cc-sans-photo">${ILLU.type("recette")}</span>`}
          <span class="cc-corps"><span class="cf-type">${e.type === "creation" ? "Création" : "Essai"}${e.categorie ? " · " + esc(e.categorie) : ""}</span>
          <span class="cf-titre">${esc(e.titre || "Sans titre")}</span>
          <span class="etoiles" aria-label="${e.note || 0} sur 5">${etoiles(e.note)}</span><span class="cf-resume">${dateFr(e.date)}${e.journal && e.journal.length ? ` · journal ${e.journal.length} relevé${e.journal.length > 1 ? "s" : ""}` : ""}</span></span></a>`).join("")}</div>`
        : `<div class="vide"><p>Ton carnet est vide.</p><p class="discret">Note ici tes essais (un magret séché, une fermentation) et tes créations, avec photos.</p></div>`;
    };
    $$(".filtres button").forEach((b) => b.onclick = () => { filtre = b.dataset.v; $$(".filtres button").forEach((x) => x.classList.toggle("actif", x === b)); dessiner(); });
    dessiner();
  };

  // ───────────── Une entrée : lecture et modification ─────────────
  E.routes["carnet-entree"] = async function (id) {
    E.onglet("carnet");
    const nouveau = id === "nouveau";
    let e = nouveau ? { id: "c" + Date.now(), titre: "", type: "essai", categorie: "", date: new Date().toISOString().slice(0, 10), note: 0,
      ficheId: "", recette: "", resultat: "", ameliorer: "", photos: [], journal: [] } : await lire(id);
    if (!e) { E.principal.innerHTML = `<div class="vide"><p>Entrée introuvable.</p></div>`; return; }
    E.titre(nouveau ? "Nouvelle entrée" : e.titre || "Carnet");
    const idx = await E.index();
    let modifie = false;

    function perte(j) {
      const p0 = e.journal[0] && parseFloat(e.journal[0].poids);
      const p = parseFloat(j.poids);
      return p0 && p ? Math.round((1 - p / p0) * 1000) / 10 : null;
    }

    function dessiner() {
      E.principal.innerHTML = `
        <article class="entree-carnet">
          <input class="titre-champ grand-titre" id="c-titre" value="${esc(e.titre)}" placeholder="Titre (ex. Magret séché, essai n° 2)" aria-label="Titre">
          <div class="segment" role="group" aria-label="Type">${[["essai", "Essai"], ["creation", "Création"]].map(([v, l]) => `<button data-type="${v}" class="${e.type === v ? "actif" : ""}">${l}</button>`).join("")}</div>
          <div class="c-grille">
            <label>Date<input type="date" id="c-date" class="champ" value="${e.date}"></label>
            <label>Catégorie<input id="c-cat" class="champ" value="${esc(e.categorie)}" placeholder="Salaison, sauce, dessert…"></label>
          </div>
          <div class="c-note" role="group" aria-label="Note sur 5">${[1, 2, 3, 4, 5].map((i) => `<button data-note="${i}" class="${i <= e.note ? "on" : ""}" aria-label="${i} sur 5">★</button>`).join("")}</div>
          <label class="c-bloc">Fiche du manuel liée<select id="c-fiche" class="champ"><option value="">Aucune</option>
            ${idx.map((f) => `<option value="${f.id}" ${f.id === e.ficheId ? "selected" : ""}>${esc(f.titre)}</option>`).join("")}</select></label>

          <section class="c-bloc"><h3>Photos</h3>
            <div class="c-photos">${e.photos.map((p, i) => `<figure><img src="${p}" alt="Photo ${i + 1}"><button data-suppr-photo="${i}" aria-label="Supprimer la photo">✕</button></figure>`).join("")}
              <label class="c-ajout-photo"><input type="file" accept="image/*" id="c-photo" hidden>+ Photo</label></div></section>
          <label class="c-bloc"><h3>Recette suivie ou créée</h3><textarea id="c-recette" rows="6" placeholder="Ingrédients, étapes, temps…">${esc(e.recette)}</textarea></label>
          <label class="c-bloc"><h3>Résultat</h3><textarea id="c-resultat" rows="4" placeholder="Texture, goût, sel, cuisson…">${esc(e.resultat)}</textarea></label>
          <label class="c-bloc"><h3>À améliorer la prochaine fois</h3><textarea id="c-ameliorer" rows="3">${esc(e.ameliorer)}</textarea></label>

          <section class="c-bloc"><h3>Journal <small class="discret">pour les essais longs : séchage, fermentation…</small></h3>
            ${e.journal.length ? `<div class="tableau"><table><thead><tr><th>Date</th><th>Poids (g)</th><th>Perte</th><th>Observations</th><th></th></tr></thead><tbody>
              ${e.journal.map((j, i) => `<tr><td>${dateFr(j.date)}</td><td class="num">${esc(j.poids || "")}</td><td class="num">${perte(j) != null ? E.nombre(perte(j), 1) + " %" : "—"}</td>
                <td>${esc(j.obs || "")}</td><td><button class="btn-texte" data-suppr-j="${i}">retirer</button></td></tr>`).join("")}</tbody></table></div>` : ""}
            <div class="c-journal">
              <input type="date" id="j-date" class="champ" value="${new Date().toISOString().slice(0, 10)}" aria-label="Date du relevé">
              <input id="j-poids" class="champ" inputmode="decimal" placeholder="Poids (g)" aria-label="Poids">
              <input id="j-obs" class="champ" placeholder="Observation" aria-label="Observation">
              <button class="btn" id="j-ajout">Ajouter un relevé</button></div>
            <p class="discret">La perte se calcule à partir du premier relevé (ex. objectif 30 % pour un magret séché).</p></section>

          <div class="actions">
            <button class="btn btn-plein" id="c-enregistrer">Enregistrer</button>
            ${nouveau ? "" : `<button class="btn" id="c-fiche-recette">Transformer en fiche recette</button><button class="btn btn-discret" id="c-supprimer">Supprimer</button>`}
          </div>
        </article>`;
      brancher();
    }
    function lireChamps() {
      e.titre = $("#c-titre").value.trim(); e.date = $("#c-date").value; e.categorie = $("#c-cat").value.trim();
      e.ficheId = $("#c-fiche").value; e.recette = $("#c-recette").value; e.resultat = $("#c-resultat").value; e.ameliorer = $("#c-ameliorer").value;
    }
    async function enregistrer(silence) {
      lireChamps();
      try { await ecrire(e); modifie = false; if (!silence) toast("Enregistré dans ton carnet"); }
      catch (err) { toast("Enregistrement impossible : mémoire pleine ?"); }
    }
    function brancher() {
      $$("input, textarea, select", E.principal).forEach((c) => c.addEventListener("input", () => (modifie = true)));
      $$("[data-type]").forEach((b) => b.onclick = () => { lireChamps(); e.type = b.dataset.type; dessiner(); });
      $$("[data-note]").forEach((b) => b.onclick = () => { lireChamps(); e.note = +b.dataset.note === e.note ? 0 : +b.dataset.note; dessiner(); });
      $("#c-photo").onchange = async (ev) => {
        const f = ev.target.files[0]; if (!f) return;
        lireChamps();
        try { e.photos.push(await compresser(f)); await enregistrer(true); dessiner(); } catch (err) { toast("Cette image n'a pas pu être lue"); }
      };
      $$("[data-suppr-photo]").forEach((b) => b.onclick = async () => { lireChamps(); e.photos.splice(+b.dataset.supprPhoto, 1); await enregistrer(true); dessiner(); });
      $("#j-ajout").onclick = async () => {
        lireChamps();
        e.journal.push({ date: $("#j-date").value, poids: $("#j-poids").value.replace(",", "."), obs: $("#j-obs").value.trim() });
        e.journal.sort((a, b) => a.date.localeCompare(b.date));
        await enregistrer(true); dessiner();
      };
      $$("[data-suppr-j]").forEach((b) => b.onclick = async () => { lireChamps(); e.journal.splice(+b.dataset.supprJ, 1); await enregistrer(true); dessiner(); });
      $("#c-enregistrer").onclick = async () => { await enregistrer(); if (nouveau) location.hash = "#/carnet-entree/" + e.id; };
      const s = $("#c-supprimer");
      if (s) s.onclick = async () => {
        const d = $("#dialogue");
        d.innerHTML = `<form method="dialog" class="dlg"><h3>Supprimer cette entrée ?</h3><p class="discret">Elle et ses photos seront effacées du téléphone.</p>
          <div class="dlg-actions"><button value="non" class="btn btn-discret">Annuler</button><button value="oui" class="btn btn-plein">Supprimer</button></div></form>`;
        d.showModal();
        d.onclose = async () => { if (d.returnValue === "oui") { await effacer(e.id); toast("Entrée supprimée"); location.hash = "#/carnet"; } };
      };
      const fr = $("#c-fiche-recette");
      if (fr) fr.onclick = async () => {
        lireChamps();
        const texte = `Peux-tu transformer cette entrée de mon carnet en fiche recette pour L'Encyclopédie, au format de la charte ?\n\n` +
          `Titre : ${e.titre}\nType : ${e.type === "creation" ? "création" : "essai"}${e.categorie ? " (" + e.categorie + ")" : ""}\nNote : ${e.note}/5\n\n` +
          `Recette :\n${e.recette}\n\nRésultat :\n${e.resultat}\n\nÀ améliorer :\n${e.ameliorer}` +
          (e.journal.length ? `\n\nJournal :\n${e.journal.map((j) => `- ${j.date} : ${j.poids || "?"} g ${j.obs || ""}`).join("\n")}` : "");
        try { await navigator.clipboard.writeText(texte); toast("Copié : colle-le dans ta conversation avec Claude"); } catch (err) { toast("Copie impossible"); }
      };
    }
    window.addEventListener("hashchange", function garde() {
      window.removeEventListener("hashchange", garde);
      if (modifie) { lireChamps(); ecrire(e).then(() => toast("Modifications enregistrées")); }
    });
    dessiner();
  };
})();
