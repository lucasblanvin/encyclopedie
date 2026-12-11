// L'Encyclopédie — l'appli.
// Organisation : stockage local, données, outils de quantités, minuteurs, vues (accueil, partie,
// fiche, recherche, favoris, carnet, réglages), puis démarrage.
(function () {
  "use strict";

  // ───────────── Stockage local (tout reste dans le téléphone) ─────────────
  const CLE = "encyclopedie.v1";
  const DEFAUT = {
    reglages: { style: "livre", mode: "auto", taille: 100, niveau: "chef", couverts: null, animations: true },
    favoris: [], historique: [], notes: {}, prix: {}, cases: {},
    signalements: [], minuteurs: [], versionVue: null, courses: [], menus: [],
  };
  let S = charger();
  function charger() {
    try {
      const s = JSON.parse(localStorage.getItem(CLE)) || {};
      return Object.assign(structuredClone(DEFAUT), s, { reglages: Object.assign({}, DEFAUT.reglages, s.reglages) });
    } catch (e) { return structuredClone(DEFAUT); }
  }
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { toast("Mémoire du téléphone pleine : sauvegarde impossible"); }
  }

  // ───────────── Libellés ─────────────
  const TYPES = {
    recette: "Recette", technique: "Technique", produit: "Produit", epice: "Épice", pays: "Pays",
    chef: "Portrait de chef", region: "Région", style: "Style de cuisine", fromage: "Fromage",
    vin: "Vin", dictionnaire: "Dictionnaire", article: "Article", carnet: "Carnet",
  };
  const SAISONS = { printemps: "Printemps", ete: "Été", automne: "Automne", hiver: "Hiver", "toute-annee": "Toute l'année" };
  const ORDRE_SAISONS = ["printemps", "ete", "automne", "hiver", "toute-annee"];
  const ALLERGENES = {
    gluten: "Gluten", crustaces: "Crustacés", oeufs: "Œufs", poissons: "Poissons", arachides: "Arachides",
    soja: "Soja", lait: "Lait", "fruits-a-coque": "Fruits à coque", celeri: "Céleri", moutarde: "Moutarde",
    sesame: "Sésame", sulfites: "Sulfites", lupin: "Lupin", mollusques: "Mollusques",
  };
  const SECTIONS = {
    science: "Pourquoi ça marche", hygiene: "Hygiène", histoire: "Histoire", critique: "Points critiques",
    astuce: "Astuce de chef", bp: "Palier BP", chef: "Palier Chef", temperatures: "Températures",
    adaptations: "Adaptations", sources: "Sources",
  };
  const META = {
    produit: [["famille", "Famille"]],
    epice: [["nom_botanique", "Nom botanique"], ["autres_noms", "Autres noms"], ["origine", "Origine"], ["famille_aromatique", "Famille aromatique"]],
    pays: [["continent", "Continent"]],
    chef: [["dates", "Dates"], ["pays", "Pays"], ["restaurants", "Restaurants"]],
    technique: [["usages", "Usages"]],
  };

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
    return fraction(v) + " " + u + (v >= 2 && !u.endsWith("s") ? "s" : "");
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

  // ───────────── Minuteurs ─────────────
  let audio;
  function bip() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.25, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.5);
      o.start(); o.stop(audio.currentTime + 0.5);
    } catch (e) {}
  }
  function lancerMinuteur(label, sec) {
    S.minuteurs.push({ id: Date.now(), label, fin: Date.now() + sec * 1000, sec });
    sauver(); dessinerMinuteurs();
    toast("Minuteur lancé : " + label);
  }
  function dessinerMinuteurs() {
    const b = $("#minuteurs");
    if (!S.minuteurs.length) { b.hidden = true; b.innerHTML = ""; return; }
    b.hidden = false;
    const now = Date.now();
    let sonne = false;
    b.innerHTML = S.minuteurs.map((m) => {
      const reste = Math.max(0, Math.round((m.fin - now) / 1000));
      if (!reste) sonne = true;
      const t = Math.floor(reste / 3600) ? `${Math.floor(reste / 3600)}:${String(Math.floor(reste % 3600 / 60)).padStart(2, "0")}:${String(reste % 60).padStart(2, "0")}`
        : `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, "0")}`;
      return `<div class="minuteur ${reste ? "" : "sonne"}"><span class="m-label">${esc(m.label)}</span>
        <span class="m-temps">${reste ? t : "Terminé !"}</span>
        <button data-stop="${m.id}" aria-label="Arrêter">${reste ? "✕" : "OK"}</button></div>`;
    }).join("");
    if (sonne) { bip(); if (navigator.vibrate) navigator.vibrate(200); }
  }
  $("#minuteurs").addEventListener("click", (e) => {
    const id = e.target.dataset.stop;
    if (!id) return;
    S.minuteurs = S.minuteurs.filter((m) => String(m.id) !== id);
    sauver(); dessinerMinuteurs();
  });
  setInterval(() => S.minuteurs.length && dessinerMinuteurs(), 1000);

  // ───────────── Écran toujours allumé ─────────────
  let verrou = null;
  async function ecranAllume(oui) {
    try {
      if (oui && "wakeLock" in navigator) verrou = await navigator.wakeLock.request("screen");
      else if (!oui && verrou) { await verrou.release(); verrou = null; }
    } catch (e) { if (oui) toast("Ton navigateur refuse de garder l'écran allumé"); }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && $(".mode-cuisine")) ecranAllume(true);
  });

  // ───────────── Apparence ─────────────
  function appliquerApparence() {
    const r = S.reglages;
    const h = document.documentElement;
    h.dataset.theme = { livre: "livre", magazine: "magazine", carnet: "carnet" }[r.style] || "livre";
    h.dataset.style = r.style;
    h.dataset.anim = r.animations ? "oui" : "non";
    h.dataset.mode = r.mode === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "sombre" : "clair") : r.mode;
    h.dataset.niveau = r.niveau;
    h.style.fontSize = r.taille + "%";
    const couleur = getComputedStyle(h).getPropertyValue("--barre").trim();
    if (couleur) $('meta[name="theme-color"]').setAttribute("content", couleur);
  }
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", appliquerApparence);

  // ───────────── Navigation ─────────────
  function titre(t) { $("#titre-page").textContent = t; document.title = t === "L'Encyclopédie" ? t : t + " — L'Encyclopédie"; }
  function onglet(nom) { $$(".barre-bas a").forEach((a) => a.classList.toggle("actif", a.dataset.onglet === nom)); }
  $("#btn-retour").onclick = () => (history.length > 1 ? history.back() : (location.hash = "#/"));
  $("#btn-reglages").onclick = () => (location.hash = "#/reglages");

  // Transitions entre pages : l'API View Transitions quand le navigateur la connaît.
  function route() {
    const anim = S.reglages.animations && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (anim) document.startViewTransition(() => routeInterne());
    else routeInterne();
  }
  async function routeInterne() {
    fermerCote();
    if (ENC.obsTete) { ENC.obsTete.disconnect(); ENC.obsTete = null; }
    $(".barre-haut").classList.remove("repliee");
    const [chemin, qs] = location.hash.replace(/^#\/?/, "").split("?");
    const [vue, id] = chemin.split("/");
    $("#btn-retour").style.visibility = vue ? "visible" : "hidden";
    principal.classList.remove("mode-cuisine");
    ecranAllume(false);
    try {
      if (!vue) await vueAccueil();
      else if (vue === "partie") await vuePartie(id);
      else if (vue === "fiche") await vueFiche(id);
      else if (vue === "recherche") await vueRecherche(new URLSearchParams(qs || "").get("q") || "");
      else if (vue === "favoris") await vueFavoris();
      else if (vue === "carnet" && !ENC.routes.carnet) vueCarnet();
      else if (vue === "reglages") await vueReglages();
      else if (ENC.routes[vue]) await ENC.routes[vue](id, qs);
      else await vueAccueil();
    } catch (e) {
      console.error(e);
      principal.innerHTML = `<div class="vide"><p>Cette page n'est pas disponible.</p><p><a href="#/">Retour à l'accueil</a></p></div>`;
    }
    window.scrollTo(0, 0);
    principal.classList.remove("entre"); void principal.offsetWidth; principal.classList.add("entre");
  }
  window.addEventListener("hashchange", route);

  // Liens entre fiches : sur grand écran (Fold déplié), ouverture à côté.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a.fl");
    if (!a || !largeEcran.matches || !a.closest("#principal .fiche")) return;
    e.preventDefault();
    ouvrirCote(a.dataset.fiche);
  });
  async function ouvrirCote(id) {
    let f;
    try { f = await fiche(id); } catch (e) { toast("Cette fiche n'est pas encore écrite"); return; }
    cote.hidden = false;
    $("#ecran").classList.add("deux");
    cote.innerHTML = `<div class="cote-tete"><span>À côté</span>
      <a class="btn-texte" href="#/fiche/${id}">Ouvrir en grand</a>
      <button class="btn-icone" id="fermer-cote" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
    const c = document.createElement("div");
    cote.appendChild(c);
    rendreFiche(f, c, { cote: true });
    $("#fermer-cote").onclick = fermerCote;
    cote.scrollTop = 0;
  }
  function fermerCote() { cote.hidden = true; cote.innerHTML = ""; $("#ecran").classList.remove("deux"); }

  // ───────────── Morceaux d'interface ─────────────
  function carteFiche(f) {
    return `<a class="carte-fiche" href="#/fiche/${f.id}">
      <span class="cf-illu">${ILLU.type(f.type)}</span>
      <span class="cf-type">${TYPES[f.type] || ""}</span>
      <span class="cf-titre">${esc(f.titre)}</span>
      ${f.resume ? `<span class="cf-resume">${esc(f.resume)}</span>` : ""}
      ${f.niveau ? `<span class="badge badge-${f.niveau}">${f.niveau}</span>` : ""}
    </a>`;
  }
  function saisonActuelle() {
    const m = new Date().getMonth();
    return m < 2 || m === 11 ? "hiver" : m < 5 ? "printemps" : m < 8 ? "ete" : "automne";
  }

  // ───────────── Accueil ─────────────
  // Une seule structure ; chaque style (livre, magazine, carnet) la met en page à sa façon.
  async function vueAccueil() {
    titre("L'Encyclopédie"); onglet("accueil");
    const [som, idx] = await Promise.all([sommaire(), index()]);
    const parId = Object.fromEntries(idx.map((f) => [f.id, f]));
    const recents = S.historique.map((id) => parId[id]).filter(Boolean).slice(0, 3);
    const jour = idx.length ? idx[Math.floor(Date.now() / 864e5) % idx.length] : null;
    const saison = saisonActuelle();
    const deSaison = idx.filter((f) => (f.saisons || []).includes(saison)).slice(0, 6);
    const mois = new Date().toLocaleDateString("fr-FR", { month: "long" });
    principal.innerHTML = `
      <section class="accueil-tete">
        <div class="gravure">${ILLU.gravure()}</div>
        <p class="sur-titre">Manuel de cuisine</p>
        <h2 class="grand-titre">L'Encyclopédie</h2>
        <div class="ornement">${ILLU.ornement()}</div>
        <p class="accroche">${mois.charAt(0).toUpperCase() + mois.slice(1)} · ${SAISONS[saison]}</p>
        <form class="recherche-grande" id="form-recherche">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
          <input type="search" name="q" placeholder="Une recette, un produit, un geste…" autocomplete="off" aria-label="Rechercher">
        </form>
      </section>
      ${jour ? `<section class="bloc bloc-jour"><h3 class="bloc-titre">Fiche du jour</h3>
        <a class="carte-jour" href="#/fiche/${jour.id}">
          <span class="lettrine" aria-hidden="true">${esc(jour.titre.replace(/^(L'|Le |La |Les )/, "").charAt(0))}</span>
          <span class="cj-corps"><span class="cf-type">${TYPES[jour.type] || ""}${jour.niveau ? " · " + jour.niveau : ""}</span>
          <span class="cf-titre">${esc(jour.titre)}</span>${jour.resume ? `<span class="cf-resume">${esc(jour.resume)}</span>` : ""}</span>
          <span class="cj-illu">${ILLU.type(jour.type)}</span></a></section>` : ""}
      ${recents.length ? `<section class="bloc"><h3 class="bloc-titre">Reprendre la lecture</h3><div class="grille-fiches">${recents.map(carteFiche).join("")}</div></section>` : ""}
      ${deSaison.length ? `<section class="bloc"><h3 class="bloc-titre">De saison · ${SAISONS[saison]}</h3><div class="grille-fiches">${deSaison.map(carteFiche).join("")}</div></section>` : ""}
      <section class="bloc"><h3 class="bloc-titre">Table des matières</h3>
        <ol class="sommaire">${som.parties.map((p, i) => {
          const n = p.chapitres.reduce((a, c) => a + c.fiches.length, 0);
          return `<li style="--c:${ILLU.couleur(p.numero)};--i:${i}"><a href="#/partie/${p.id}">
            <span class="s-icone">${ILLU.partie(p.id)}</span>
            <span class="s-num">${ILLU.romain(p.numero)}</span>
            <span class="s-titre">${esc(p.titre)}</span><span class="s-points" aria-hidden="true"></span>
            <span class="s-nb">${n ? n + (n > 1 ? " fiches" : " fiche") : p.chapitres.length + " ch."}</span></a></li>`;
        }).join("")}</ol>
      </section>`;
    $("#form-recherche").onsubmit = (e) => { e.preventDefault(); location.hash = "#/recherche?q=" + encodeURIComponent(e.target.q.value); };
  }

  // ───────────── Partie ─────────────
  async function vuePartie(id) {
    const som = await sommaire();
    const p = som.parties.find((x) => x.id === id);
    if (!p) throw new Error("partie");
    titre(p.titre); onglet("accueil");
    principal.innerHTML = `
      <header class="partie-tete" style="--c:${ILLU.couleur(p.numero)}">
        <span class="pt-icone">${ILLU.partie(p.id)}</span>
        <span class="pt-num" aria-hidden="true">${ILLU.romain(p.numero)}</span>
        <span class="sur-titre">Partie ${ILLU.romain(p.numero)}</span><h2 class="grand-titre">${esc(p.titre)}</h2>
        <div class="ornement">${ILLU.ornement()}</div>
        ${p.description ? `<p class="discret">${esc(p.description)}</p>` : ""}</header>
      ${p.chapitres.map((c) => {
        let corps;
        if (!c.fiches.length) corps = `<p class="discret">À venir</p>`;
        else {
          const groupes = {};
          c.fiches.forEach((f) => { const s = (f.saisons || ["toute-annee"])[0]; (groupes[s] = groupes[s] || []).push(f); });
          const cles = ORDRE_SAISONS.filter((s) => groupes[s]);
          corps = cles.length > 1
            ? cles.map((s) => `<h4 class="saison">${SAISONS[s]}</h4><div class="grille-fiches">${groupes[s].map(carteFiche).join("")}</div>`).join("")
            : `<div class="grille-fiches">${c.fiches.map(carteFiche).join("")}</div>`;
        }
        return `<section class="chapitre"><h3>${esc(c.titre)}</h3>${corps}</section>`;
      }).join("")}`;
  }

  // ───────────── Fiche ─────────────
  async function vueFiche(id) {
    const [f] = await Promise.all([fiche(id), index()]);
    titre(f.titre); onglet("");
    S.historique = [id, ...S.historique.filter((x) => x !== id)].slice(0, 30);
    sauver();
    rendreFiche(f, principal, {});
  }

  function rendreFiche(f, el, opts) {
    const fav = S.favoris.includes(f.id);
    const r = f.recette;
    const chips = [];
    (f.saisons || []).forEach((s) => chips.push(SAISONS[s] || s));
    const stats = [];
    if (r && r.rendement) stats.push([nombre(r.rendement.valeur), esc(r.rendement.unite)]);
    if (r && r.temps_total) stats.push([duree(r.temps_total).replace(" ", "\u00a0"), r.temps_actif ? "dont " + duree(r.temps_actif) + " actif" : "au total"]);
    if (f.difficulte) stats.push([`<span class="toques">${[1, 2, 3].map((i) => `<i class="${i <= f.difficulte ? "on" : ""}"></i>`).join("")}</span>`, "difficulté"]);
    const meta = (META[f.type] || []).filter(([k]) => f[k]);
    const photos = "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(f.titre.replace(/^(L'|Le |La |Les )/, "") + (f.type === "chef" ? " chef cuisinier" : " cuisine"));

    el.innerHTML = `
      <article class="fiche fiche-${f.type}" style="--c:${ILLU.couleur(f.partie ? f.partie.numero : 0)}">
        <header class="fiche-tete">
          <div class="fiche-illu">${ILLU.fiche(f.id, f.type)}</div>
          <span class="trombone" aria-hidden="true"></span>
          <div class="tampons" aria-hidden="true">${f.niveau ? `<span class="tampon">${f.niveau}</span>` : ""}${(f.tags || []).includes("examen") ? `<span class="tampon t2">Examen</span>` : ""}${f.type === "chef" ? `<span class="tampon t2">Grand chef</span>` : ""}</div>
          <p class="sur-titre">${TYPES[f.type] || ""}${f.partie ? ` · <a href="#/partie/${f.partie.id}">${esc(f.chapitre.titre)}</a>` : ""}</p>
          <h2 class="grand-titre">${esc(f.titre)}</h2>
          ${f.nom_origine ? `<p class="nom-origine">${esc(f.nom_origine)}</p>` : ""}
          <div class="badges">
            ${f.niveau ? `<span class="badge badge-${f.niveau}">${f.niveau}</span>` : ""}
            ${chips.map((c) => `<span class="chip">${c}</span>`).join("")}
          </div>
          ${stats.length ? `<div class="stats">${stats.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>` : ""}
          ${f.allergenes && f.allergenes.length ? `<p class="allergenes"><span>Allergènes</span> ${f.allergenes.map((a) => `<b>${ALLERGENES[a] || a}</b>`).join("")}</p>` : ""}
          ${f.classement ? `<p class="classement">${esc(f.classement)}</p>` : ""}
          ${r && r.grammage ? `<p class="classement">Grammage : ${esc(r.grammage)}</p>` : ""}
          <div class="actions">
            <button class="btn ${fav ? "actif" : ""}" data-act="favori">${fav ? "★ Favori" : "☆ Favori"}</button>
            ${r ? `<button class="btn btn-plein" data-act="cuisine">Mode cuisine</button><button class="btn" data-act="ft">Fiche technique</button>
              <button class="btn" data-act="courses">Liste de courses</button><button class="btn" data-act="menu">Ajouter à un menu</button>` : ""}
            <a class="btn" href="${photos}" target="_blank" rel="noopener">Voir des photos</a>
            <button class="btn btn-discret" data-act="signaler">Signaler une erreur</button>
          </div>
        </header>
        ${meta.length ? `<dl class="meta">${meta.map(([k, l]) => `<div><dt>${l}</dt><dd>${f.type === "epice" && k === "nom_botanique" ? `<em>${esc(f[k])}</em>` : esc(f[k])}</dd></div>`).join("")}</dl>` : ""}
        ${f.intro ? `<div class="intro">${md(f.intro)}</div>` : ""}
        ${f.partie ? "" : ""}
        ${r ? `<div class="recette" data-id="${f.id}"></div>` : ""}
        ${f.sections.map((s) => `<section class="sec ${s.classe ? "sec-" + s.classe : ""}">
          ${s.classe && SECTIONS[s.classe] && SECTIONS[s.classe] !== s.titre ? `<span class="sec-etiquette">${SECTIONS[s.classe]}</span>` : ""}
          <h3>${esc(s.titre)}</h3>${md(s.md)}</section>`).join("")}
        <div class="cul-de-lampe" aria-hidden="true">${ILLU.culDeLampe()}</div>
        ${opts.cote ? "" : `<section class="notes"><h3>Mes notes</h3>
          <textarea placeholder="Tes remarques sur cette fiche : « chez moi, 2 min de plus »…">${esc(S.notes[f.id] || "")}</textarea></section>`}
        <p class="folio" aria-hidden="true">— ${folio(f.id)} —</p>
      </article>`;

    if (r) rendreRecette(f, $(".recette", el));
    if (!opts.cote && "IntersectionObserver" in window) {
      const tete = $(".fiche-tete", el);
      const barre = $(".barre-haut");
      barre.style.setProperty("--c", ILLU.couleur(f.partie ? f.partie.numero : 0));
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
  }
  // Numéro de page façon livre : la place de la fiche dans l'index.
  function folio(id) {
    const idx = cache["data/recherche.json"] || [];
    const i = idx.findIndex((x) => x.id === id);
    return i >= 0 ? i + 1 : "";
  }
  function duree(min) { return min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? " " + String(min % 60).padStart(2, "0") : ""}` : `${min} min`; }

  function actionFiche(act, f, el, b) {
    if (act === "favori") {
      const i = S.favoris.indexOf(f.id);
      if (i >= 0) S.favoris.splice(i, 1); else S.favoris.unshift(f.id);
      sauver();
      const on = i < 0;
      b.classList.toggle("actif", on); b.textContent = on ? "★ Favori" : "☆ Favori";
    } else if (act === "cuisine") {
      const on = !el.classList.contains("mode-cuisine");
      el.classList.toggle("mode-cuisine", on);
      b.classList.toggle("actif", on);
      ecranAllume(on);
      toast(on ? "Mode cuisine : écran allumé, texte agrandi" : "Mode cuisine désactivé");
      if (on) $(".recette", el).scrollIntoView({ behavior: "smooth" });
    } else if (act === "ft") {
      const rec = $(".recette", el);
      const on = !rec.classList.contains("vue-ft");
      rec.classList.toggle("vue-ft", on); b.classList.toggle("actif", on);
      rec.scrollIntoView({ behavior: "smooth" });
    } else if (act === "signaler") {
      signaler(f);
    } else if (act === "courses" && ENC.ajouterCourses) {
      const champ = $(".rendement", el);
      const base = f.recette.rendement ? f.recette.rendement.valeur : 1;
      ENC.ajouterCourses(f, champ ? (parseFloat(champ.value) || base) / base : 1);
    } else if (act === "menu" && ENC.ajouterMenu) {
      ENC.ajouterMenu(f);
    }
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
      el.innerHTML = `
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
        <div class="rec-colonnes">
          <section class="ingredients"><h3>Ingrédients</h3>
            ${r.ingredients.map((g) => `<h4>${esc(g.groupe)}</h4><ul>${g.items.map((it) => {
              const k = it.id || it.nom;
              return `<li><label class="case"><input type="checkbox" data-ing="${esc(k)}" ${cases.i.includes(k) ? "checked" : ""}>
                <span class="q">${quantite(it, facteur)}</span><span class="n">${esc(it.nom)}${it.note ? ` <small>(${esc(it.note)})</small>` : ""}</span><span class="pts" aria-hidden="true"></span></label></li>`;
            }).join("")}</ul>`).join("")}
          </section>
          <section class="progression"><h3>Progression</h3>
            ${r.phases.map((ph, pi) => `<h4><span class="ph-num">Phase ${ILLU.romain(pi + 1)}</span> ${esc(ph.titre)}</h4><ol>${ph.etapes.map((e, ei) => {
              const k = n++;
              const texte = mdEnLigne(e).replace(/\[\[([a-z0-9-]+)\]\]/g, (m, id) => `<b class="qte">${parId[id] ? quantite(parId[id], facteur) : id}</b>`);
              const d = durees(e)[0];
              return `<li class="${cases.e.includes(k) ? "fait" : ""}"><span class="num" aria-hidden="true">${ei + 1}</span><label class="case"><input type="checkbox" data-etape="${k}" ${cases.e.includes(k) ? "checked" : ""}><span>${texte}</span></label>
                ${d ? `<button class="minut" data-sec="${d.sec}" data-label="${esc(f.titre)} · ${esc(d.label)}">⏱ ${esc(d.label)}</button>` : ""}</li>`;
            }).join("")}</ol>`).join("")}
            <button class="btn-texte" data-vider>Décocher tout</button>
          </section>
        </div>
        <section class="ft"><h3>Fiche technique</h3>${ficheTechnique(f, facteur)}</section>`;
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
      $$(".ft input[data-prix]", el).forEach((c) => c.onchange = () => {
        const v = parseFloat(c.value.replace(",", "."));
        if (v >= 0) S.prix[c.dataset.prix] = v; else delete S.prix[c.dataset.prix];
        sauver(); $(".ft", el).innerHTML = "<h3>Fiche technique</h3>" + ficheTechnique(f, facteur); brancher();
      });
    }
    function basculer(liste, k, on) { const i = liste.indexOf(k); if (on && i < 0) liste.push(k); if (!on && i >= 0) liste.splice(i, 1); sauver(); }
    dessiner();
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
      </table></div><p class="discret">Saisis un prix unitaire (au kg, au litre ou à la pièce) : il est mémorisé pour toutes les fiches.</p>`;
  }

  // ───────────── Signaler une erreur ─────────────
  function signaler(f) {
    const d = $("#dialogue");
    d.innerHTML = `<form method="dialog" class="dlg">
      <h3>Signaler une erreur</h3><p class="discret">${esc(f.titre)}</p>
      <textarea name="t" rows="5" placeholder="Qu'est-ce qui ne va pas ? (quantité, température, faute…)"></textarea>
      <div class="dlg-actions"><button value="non" class="btn btn-discret">Annuler</button><button value="oui" class="btn btn-plein">Enregistrer</button></div></form>`;
    d.showModal();
    d.onclose = () => {
      const t = $("textarea", d).value.trim();
      if (d.returnValue === "oui" && t) {
        S.signalements.push({ fiche: f.id, titre: f.titre, texte: t, date: new Date().toISOString().slice(0, 10) });
        sauver(); toast("Noté. Retrouve tes signalements dans Réglages.");
      }
    };
  }

  // ───────────── Recherche ─────────────
  async function vueRecherche(q) {
    titre("Recherche"); onglet("recherche");
    const idx = await index();
    let filtreType = "", filtreSaison = "", filtreNiveau = "";
    principal.innerHTML = `
      <form class="recherche-grande" id="form-r"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <input type="search" name="q" value="${esc(q)}" placeholder="Une recette, un produit, un ingrédient…" autocomplete="off"></form>
      <div class="filtres" data-f="type">${["", ...new Set(idx.map((f) => f.type))].map((t) => `<button class="chip-btn ${t === "" ? "actif" : ""}" data-v="${t}">${t ? TYPES[t] : "Tous types"}</button>`).join("")}</div>
      <div class="filtres" data-f="saison">${["", ...ORDRE_SAISONS].map((t) => `<button class="chip-btn ${t === "" ? "actif" : ""}" data-v="${t}">${t ? SAISONS[t] : "Toutes saisons"}</button>`).join("")}</div>
      <div class="filtres" data-f="niveau">${["", "CAP", "BP", "Chef"].map((t) => `<button class="chip-btn ${t === "" ? "actif" : ""}" data-v="${t}">${t || "Tous niveaux"}</button>`).join("")}</div>
      <div id="resultats"></div>`;
    const champ = $("#form-r input");
    function chercher() {
      const mots = normaliser(champ.value).split(" ").filter(Boolean);
      const notesDe = (id) => normaliser(S.notes[id] || "");
      let res = idx.filter((f) => (!filtreType || f.type === filtreType)
        && (!filtreSaison || (f.saisons || []).includes(filtreSaison)) && (!filtreNiveau || f.niveau === filtreNiveau));
      if (mots.length) {
        res = res.map((f) => {
          const tt = normaliser(f.titre);
          const tout = f.t + " " + notesDe(f.id);
          if (!mots.every((m) => tout.includes(m))) return null;
          return { f, score: mots.reduce((a, m) => a + (tt.includes(m) ? 10 : 0) + (tt.startsWith(m) ? 5 : 0), 0) };
        }).filter(Boolean).sort((a, b) => b.score - a.score).map((x) => x.f);
      }
      $("#resultats").innerHTML = res.length
        ? `<p class="discret">${res.length} fiche${res.length > 1 ? "s" : ""}</p><div class="grille-fiches">${res.map(carteFiche).join("")}</div>`
        : `<div class="vide"><p>Aucune fiche ne correspond.</p><p class="discret">Le manuel grandit au fil des chapitres.</p></div>`;
    }
    champ.addEventListener("input", chercher);
    $("#form-r").onsubmit = (e) => { e.preventDefault(); champ.blur(); };
    $$(".filtres button").forEach((b) => b.onclick = () => {
      const g = b.parentNode.dataset.f;
      if (g === "type") filtreType = b.dataset.v; else if (g === "saison") filtreSaison = b.dataset.v; else filtreNiveau = b.dataset.v;
      $$("button", b.parentNode).forEach((x) => x.classList.toggle("actif", x === b)); chercher();
    });
    chercher();
    if (!q) champ.focus();
  }

  // ───────────── Favoris ─────────────
  async function vueFavoris() {
    titre("Favoris"); onglet("favoris");
    const idx = await index();
    const parId = Object.fromEntries(idx.map((f) => [f.id, f]));
    const favs = S.favoris.map((id) => parId[id]).filter(Boolean);
    const hist = S.historique.map((id) => parId[id]).filter(Boolean).slice(0, 12);
    principal.innerHTML = `
      <section class="bloc"><h3 class="bloc-titre">Mes favoris</h3>
        ${favs.length ? `<div class="grille-fiches">${favs.map(carteFiche).join("")}</div>` : `<p class="discret">Touche « ☆ Favori » sur une fiche pour la retrouver ici.</p>`}</section>
      <section class="bloc"><h3 class="bloc-titre">Historique</h3>
        ${hist.length ? `<div class="grille-fiches">${hist.map(carteFiche).join("")}</div>` : `<p class="discret">Les fiches que tu ouvres s'afficheront ici.</p>`}</section>`;
  }

  // ───────────── Carnet (phase 6) ─────────────
  function vueCarnet() {
    titre("Mon carnet"); onglet("carnet");
    principal.innerHTML = `<div class="vide carnet-bientot">
      <h2 class="grand-titre">Mon carnet</h2>
      <p>Tes essais et tes créations : photos, recette suivie, résultat, points à améliorer, note sur 5, et un journal pour les essais longs (séchage, fermentation).</p>
      <p class="discret">Il arrive à la phase 6 du projet.</p></div>`;
  }

  // ───────────── Réglages ─────────────
  async function vueReglages() {
    titre("Réglages"); onglet("reglages");
    const r = S.reglages;
    let ver = {};
    try { ver = await json("data/version.json"); } catch (e) {}
    const STYLES = [["livre", "Livre illustré", "Gravures, lettrines, table des matières"], ["magazine", "Magazine", "Grandes typos, couleurs, cartes"], ["carnet", "Carnet de chef", "Kraft, fiches scotchées, notes manuscrites"]];
    principal.innerHTML = `
      <section class="bloc"><h3 class="bloc-titre">Style de mise en page</h3>
        <div class="styles-choix">${STYLES.map(([v, n, d]) => `<button class="style-carte ${r.style === v ? "actif" : ""}" data-style-choix="${v}">
          <span class="sc-apercu sc-${v}" aria-hidden="true"><i></i><i></i><i></i></span><span class="sc-nom">${n}</span><span class="sc-desc">${d}</span></button>`).join("")}</div>
        <p class="discret">Chaque style a sa mise en page, ses illustrations, ses couleurs et ses polices, en clair et en sombre.</p></section>
      <section class="bloc"><h3 class="bloc-titre">Clair ou sombre</h3>
        <div class="segment">${[["auto", "Comme le téléphone"], ["clair", "Clair"], ["sombre", "Sombre"]].map(([v, l]) => `<button data-mode-choix="${v}" class="${r.mode === v ? "actif" : ""}">${l}</button>`).join("")}</div></section>
      <section class="bloc"><h3 class="bloc-titre">Animations</h3>
        <div class="segment">${[[true, "Oui"], [false, "Non"]].map(([v, l]) => `<button data-anim-choix="${v}" class="${r.animations === v ? "actif" : ""}">${l}</button>`).join("")}</div></section>
      <section class="bloc"><h3 class="bloc-titre">Taille du texte <span class="discret" id="val-taille">${r.taille} %</span></h3>
        <input type="range" min="85" max="140" step="5" value="${r.taille}" id="taille" class="curseur"></section>
      <section class="bloc"><h3 class="bloc-titre">Niveau affiché</h3>
        <div class="segment">${[["cap", "CAP"], ["bp", "CAP + BP"], ["chef", "Tout"]].map(([v, l]) => `<button data-niveau="${v}" class="${r.niveau === v ? "actif" : ""}">${l}</button>`).join("")}</div>
        <p class="discret">Masque les paliers « Pour aller plus loin » au-dessus du niveau choisi.</p></section>
      <section class="bloc"><h3 class="bloc-titre">Couverts par défaut</h3>
        <input type="number" inputmode="numeric" min="1" id="couverts" class="champ" value="${r.couverts || ""}" placeholder="Celui de chaque recette">
        <p class="discret">Les recettes s'ouvriront directement pour ce nombre de couverts.</p></section>
      <section class="bloc"><h3 class="bloc-titre">Sauvegarde</h3>
        <p class="discret">Tes favoris, notes, prix et réglages restent dans le téléphone. Exporte-les de temps en temps dans un dossier du téléphone.</p>
        <div class="actions"><button class="btn btn-plein" id="exporter">Exporter</button>
        <label class="btn">Importer<input type="file" accept="application/json,.json" id="importer" hidden></label></div></section>
      <section class="bloc"><h3 class="bloc-titre">Mes signalements (${S.signalements.length})</h3>
        ${S.signalements.length ? `<ul class="signalements">${S.signalements.map((s) => `<li><b>${esc(s.titre)}</b> — ${esc(s.texte)} <small>${s.date}</small></li>`).join("")}</ul>
          <div class="actions"><button class="btn btn-plein" id="copier-sig">Copier pour Claude</button><button class="btn btn-discret" id="vider-sig">Tout effacer</button></div>`
          : `<p class="discret">Aucun. Le bouton « Signaler une erreur » d'une fiche les ajoute ici.</p>`}</section>
      <section class="bloc"><h3 class="bloc-titre">Nouveautés</h3>${nouveautesHTML(ver)}</section>
      <section class="bloc"><h3 class="bloc-titre">Mise à jour</h3>
        <div class="actions"><button class="btn btn-plein" id="maj">Chercher une mise à jour</button></div>
        <p class="discret">À utiliser si l'appli ne propose pas d'elle-même la nouvelle version.</p></section>
      <section class="bloc"><h3 class="bloc-titre">Réparer l'appli</h3>
        <div class="actions"><button class="btn" id="reparer">Tout retélécharger</button></div>
        <p class="discret">Si l'affichage semble ancien ou cassé : retélécharge toute l'appli. Tes favoris, notes, prix et ton carnet sont conservés.</p></section>
      <section class="bloc"><h3 class="bloc-titre">À propos</h3>
        <p class="discret">L'Encyclopédie · ${ver.fiches || 0} fiches · version ${ver.version || "—"}<br>Fonctionne hors ligne une fois ouverte avec internet.</p></section>`;

    $$("[data-style-choix]").forEach((b) => b.onclick = () => { r.style = b.dataset.styleChoix; sauver(); appliquerApparence(); vueReglages(); });
    $$("[data-anim-choix]").forEach((b) => b.onclick = () => { r.animations = b.dataset.animChoix === "true"; sauver(); appliquerApparence(); vueReglages(); });
    $$("[data-mode-choix]").forEach((b) => b.onclick = () => { r.mode = b.dataset.modeChoix; sauver(); appliquerApparence(); vueReglages(); });
    $$("[data-niveau]").forEach((b) => b.onclick = () => { r.niveau = b.dataset.niveau; sauver(); appliquerApparence(); $$("[data-niveau]").forEach((x) => x.classList.toggle("actif", x === b)); });
    $("#taille").oninput = (e) => { r.taille = +e.target.value; $("#val-taille").textContent = r.taille + " %"; appliquerApparence(); };
    $("#taille").onchange = sauver;
    $("#couverts").onchange = (e) => { const v = parseInt(e.target.value, 10); r.couverts = v > 0 ? v : null; sauver(); };
    $("#exporter").onclick = exporter;
    $("#reparer").onclick = async () => {
      toast("Retéléchargement de l'appli…");
      try {
        const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
        await Promise.all(regs.map((r) => r.unregister()));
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
    $("#importer").onchange = importer;
    const cs = $("#copier-sig");
    if (cs) cs.onclick = async () => {
      const t = "Signalements L'Encyclopédie :\n" + S.signalements.map((s) => `- ${s.titre} (${s.fiche}) : ${s.texte}`).join("\n");
      try { await navigator.clipboard.writeText(t); toast("Copié : colle-le dans ta conversation avec Claude"); } catch (e) { toast("Copie impossible"); }
    };
    const vs = $("#vider-sig");
    if (vs) vs.onclick = () => { S.signalements = []; sauver(); vueReglages(); };
  }
  function nouveautesHTML(ver) {
    return (ver.nouveautes || []).slice(0, 5).map((n) => `<div class="nouveaute"><b>${esc(n.titre)}</b> <small>${esc(String(n.date))}</small>
      <ul>${(n.details || []).map((d) => `<li>${esc(d)}</li>`).join("")}</ul></div>`).join("") || `<p class="discret">—</p>`;
  }
  async function exporter() {
    const donnees = Object.assign({}, S, { minuteurs: [] });
    const carnet = ENC.exporterCarnet ? await ENC.exporterCarnet() : [];
    const blob = new Blob([JSON.stringify({ app: "encyclopedie", date: new Date().toISOString(), donnees, carnet })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "encyclopedie-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json";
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
      S = Object.assign(structuredClone(DEFAUT), j.donnees, { reglages: Object.assign({}, DEFAUT.reglages, j.donnees.reglages) });
      if (j.carnet && ENC.importerCarnet) await ENC.importerCarnet(j.carnet);
      sauver(); appliquerApparence(); toast("Sauvegarde importée"); vueReglages();
    } catch (err) { toast("Ce fichier n'est pas une sauvegarde de L'Encyclopédie"); }
  }

  // ───────────── Nouveautés et mises à jour ─────────────
  async function verifierNouveautes() {
    try {
      const r = await fetch("data/version.json", { cache: "no-store" });
      const ver = await r.json();
      if (S.versionVue && S.versionVue !== ver.version && (ver.nouveautes || []).length) {
        const d = $("#dialogue");
        d.innerHTML = `<form method="dialog" class="dlg"><h3>Nouveautés</h3>${nouveautesHTML({ nouveautes: ver.nouveautes.slice(0, 1) })}
          <div class="dlg-actions"><button class="btn btn-plein">Super</button></div></form>`;
        d.showModal();
      }
      S.versionVue = ver.version; sauver();
    } catch (e) {}
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
      ENC.majReg = reg;
      // Une mise à jour déjà téléchargée attend : la proposer tout de suite.
      // Une nouvelle version téléchargée s'installe toute seule, sauf en mode cuisine (on ne recharge pas en pleine recette).
      const proposer = (sw) => {
        if (!$(".mode-cuisine")) { toast("Mise à jour du manuel…"); sw.postMessage("activer"); }
        else toast("Mise à jour du manuel disponible", { label: "Mettre à jour", fn: () => sw.postMessage("activer") });
      };
      if (reg.waiting && navigator.serviceWorker.controller) proposer(reg.waiting);
      reg.update().catch(() => {});
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
      reg.addEventListener("updatefound", () => {
        const nouveau = reg.installing;
        nouveau.addEventListener("statechange", () => {
          if (nouveau.state === "installed" && navigator.serviceWorker.controller) {
            proposer(nouveau);
          }
        });
      });
    }).catch(() => {});
    let recharge = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (!recharge) { recharge = true; location.reload(); } });
  }

  // ───────────── Démarrage ─────────────
  // Les modules (outils, carnet) s'enregistrent dans ENC avant le démarrage.
  const ENC = window.ENC = {
    routes: {}, $, $$, esc, md, toast, json, index, fiche, sommaire, quantite, quantiteFT, normaliser, nombre,
    titre, onglet, principal, sauver, carteFiche, TYPES, SAISONS, ORDRE_SAISONS, ALLERGENES,
    get S() { return S; }, set S(v) { S = v; },
  };
  appliquerApparence();
  function ecranOuverture() {
    if (sessionStorage.getItem("ouvert")) return;
    sessionStorage.setItem("ouvert", "1");
    const o = document.createElement("div");
    o.className = "ouverture";
    o.setAttribute("aria-hidden", "true");
    o.innerHTML = `<div class="ouv-carte"><div class="ouv-gravure">${ILLU.gravure()}</div><span class="ouv-logo">E</span>
      <span class="ouv-titre">L'Encyclopédie</span><span class="ouv-sous">Manuel de cuisine</span><span class="ouv-orn">${ILLU.ornement()}</span></div>`;
    document.body.appendChild(o);
    setTimeout(() => o.classList.add("fin"), S.reglages.animations ? 1300 : 300);
    setTimeout(() => o.remove(), S.reglages.animations ? 1900 : 700);
  }
  document.addEventListener("DOMContentLoaded", () => {
    ecranOuverture();
    dessinerMinuteurs();
    route();
    verifierNouveautes();
  });
})();
