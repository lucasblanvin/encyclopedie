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
    signalements: [], minuteurs: [], versionVue: null, courses: [], menus: [], couvertures: {},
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
    chef: "Portrait de chef", region: "Région", histoire: "Histoire", style: "Style de cuisine", fromage: "Fromage",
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
    adaptations: "Adaptations", sources: "Sources", examen: "À savoir pour l'examen", retenir: "À retenir",
    erreurs: "Erreurs fréquentes", criteres: "Critères de réussite", jury: "Questions du jury", dressage: "Dressage",
    variantes: "Variantes", versions: "Les versions", conservation: "Conservation", accords: "Accord",
    antigaspi: "Rien ne se perd", application: "Recettes d'application", videos: "Vidéos de référence",
    voir: "Voir aussi", durabilite: "Pêche responsable",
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
    // Pluriel sur le premier mot : « 2 cuillères à soupe », « 3 gousses », « 2 pincées »
    const [mot, ...reste] = u.split(" ");
    const pl = v >= 2 && !/[sx]$/.test(mot) ? mot + "s" : mot;
    return fraction(v) + " " + [pl, ...reste].join(" ");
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
    if (sonne) { if (S.reglages.son !== false) bip(); if (S.reglages.vibration !== false && navigator.vibrate) navigator.vibrate(200); }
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
      if (oui && S.reglages.ecran === false) return;
      if (oui && "wakeLock" in navigator) verrou = await navigator.wakeLock.request("screen");
      else if (!oui && verrou) { await verrou.release(); verrou = null; }
    } catch (e) { if (oui) toast("Ton navigateur refuse de garder l'écran allumé"); }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && document.body.classList.contains("en-cuisine")) ecranAllume(true);
  });

  // ───────────── Apparence ─────────────
  const PALETTES_UI = [["douce", "Tons doux"], ["trio", "Trois couleurs"], ["sobre", "Noir et une couleur"], ["nature", "Tons nature"], ["vives", "Couleurs vives"]];
  const TEINTES_UI = [["bordeaux", "Bordeaux et or", "#7b2d26", "#9b7438"], ["sapin", "Vert sapin et or", "#2f4f3e", "#a8863f"], ["encre", "Bleu encre et or", "#23395b", "#a8863f"], ["noir", "Noir et or", "#222", "#a8863f"]];
  function appliquerApparence() {
    const r = S.reglages;
    const h = document.documentElement;
    h.dataset.theme = { livre: "livre", magazine: "magazine", carnet: "carnet" }[r.style] || "livre";
    h.dataset.style = r.style;
    h.dataset.anim = r.animations ? "oui" : "non";
    h.dataset.mode = r.mode === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "sombre" : "clair") : r.mode;
    h.dataset.niveau = r.niveau;
    h.dataset.palette = r.palette || "douce";
    h.dataset.cuisineTaille = r.tailleCuisine || "normal";
    h.dataset.teinte = r.teinte || "bordeaux";
    requestAnimationFrame(() => {
      const c = getComputedStyle(h).getPropertyValue("--barre").trim() || getComputedStyle(document.body).backgroundColor;
      $$('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", c));
    });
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
    const cu = $(".cuisine"); if (cu) { cu.remove(); document.body.classList.remove("en-cuisine"); }
    if (ENC.obsTete) { ENC.obsTete.disconnect(); ENC.obsTete = null; }
    $(".barre-haut").classList.remove("repliee");
    const [chemin, qs] = location.hash.replace(/^#\/?/, "").split("?");
    const [vue, id] = chemin.split("/");
    $("#btn-retour").style.visibility = vue ? "visible" : "hidden";
    document.documentElement.classList.toggle("sur-fiche", vue === "fiche");
    principal.classList.remove("mode-cuisine");
    ecranAllume(false);
    try {
      if (!vue) await vueAccueil();
      else if (vue === "partie") await vuePartie(id);
      else if (vue === "livre") await vueLivre(id);
      else if (vue === "fiche") await vueFiche(id);
      else if (vue === "dico") await vueDico(id);
      else if (vue === "recherche") await vueRecherche(new URLSearchParams(qs || "").get("q") || "");
      else if (vue === "favoris") await vueFavoris();
      else if (vue === "carnet" && !ENC.routes.carnet) vueCarnet();
      else if (vue === "reglages") await vueReglages(id);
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
    if (!a || a.classList.contains("dico") || !largeEcran.matches || !a.closest("#principal .fiche")) return;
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
    const numPartie = (f) => { const p = som.parties.find((x) => x.titre === f.partie); return p ? p.numero : 0; };
    const semaine = Math.ceil(((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / 864e5 + 1) / 7);
    principal.innerHTML = `
      <section class="accueil-tete">
        <div class="gravure">${ILLU.gravure()}</div>
        <span class="numero" aria-hidden="true">N° ${semaine}</span>
        <span class="elastique" aria-hidden="true"></span>
        <div class="etiquette">
        <p class="sur-titre">Manuel de cuisine</p>
        <h2 class="grand-titre">L'Encyclopédie</h2>
        <div class="ornement">${ILLU.ornement()}</div>
        <p class="accroche">${mois.charAt(0).toUpperCase() + mois.slice(1)} · ${SAISONS[saison]}</p>
        </div>
        <form class="recherche-grande" id="form-recherche">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
          <input type="search" name="q" placeholder="Une recette, un produit, un geste…" autocomplete="off" aria-label="Rechercher">
        </form>
      </section>
      ${jour ? `<section class="bloc bloc-jour"><h3 class="bloc-titre">Fiche du jour</h3>
        <a class="carte-jour v2" href="#/fiche/${jour.id}" style="--c:${ILLU.couleur(numPartie(jour))}">
          <span class="cj-planche">${ILLU.fiche(jour.id, jour.type)}</span>
          <span class="lettrine" aria-hidden="true">${esc(jour.titre.replace(/^(L'|Le |La |Les )/, "").charAt(0))}</span>
          <span class="cj-corps"><span class="cf-type">${TYPES[jour.type] || ""}${jour.niveau ? " · " + jour.niveau : ""}</span>
          <span class="cf-titre">${esc(jour.titre)}</span>${jour.resume ? `<span class="cf-resume">${esc(jour.resume)}</span>` : ""}</span>
          <span class="cj-illu">${ILLU.type(jour.type)}</span></a></section>` : ""}
      ${recents.length ? `<section class="bloc"><h3 class="bloc-titre">Reprendre la lecture</h3><div class="rangee">${recents.map(carteFiche).join("")}</div></section>` : ""}
      ${deSaison.length ? `<section class="bloc"><h3 class="bloc-titre">De saison · ${SAISONS[saison]}</h3><div class="grille-fiches">${deSaison.map(carteFiche).join("")}</div></section>` : ""}
      <section class="bloc"><h3 class="bloc-titre">Table des matières</h3>
        <ol class="sommaire sommaire-livres">${som.livres.map((l, i) => {
          const ps = l.parties.map((id) => som.parties.find((p) => p.id === id));
          const n = ps.reduce((a, p) => a + p.chapitres.reduce((b, c) => b + c.fiches.length, 0), 0);
          return `<li style="--c:${ILLU.couleur(l.numero)};--i:${i}"><a href="#/livre/${l.id}">
            <span class="s-icone">${ILLU.partie(ICONES_LIVRES[l.id] || "annexes")}</span>
            <span class="s-num">${l.id !== "annexes" ? ILLU.romain(l.numero) : "✦"}</span>
            <span class="s-texte"><span class="s-titre">${esc(l.titre)}</span><span class="s-apercu">${ps.map((p) => esc(p.titre)).join(" · ")}</span></span><span class="s-points" aria-hidden="true"></span>
            <span class="s-nb">${n ? n + (n > 1 ? " fiches" : " fiche") : ps.length + (ps.length > 1 ? " parties" : " partie")}</span></a></li>`;
        }).join("")}</ol>
      </section>`;
    $("#form-recherche").onsubmit = (e) => { e.preventDefault(); location.hash = "#/recherche?q=" + encodeURIComponent(e.target.q.value); };
  }

  // ───────────── Partie ─────────────
  const ICONES_LIVRES = { "le-metier": "metier", "les-produits": "produits", "les-techniques": "techniques", "la-patisserie": "patisserie", "les-savoir-faire": "charcuterie", "la-cuisine-francaise": "france", "les-cuisines-du-monde": "monde", "histoire-et-chefs": "chefs", "la-cave": "boissons", annexes: "annexes" };
  const nomLivre = (l) => (l.id !== "annexes" ? "Livre " + ILLU.romain(l.numero) : "Annexes");

  async function vueLivre(id) {
    const som = await sommaire();
    const l = som.livres.find((x) => x.id === id);
    if (!l) throw new Error("livre");
    titre(l.titre); onglet("accueil");
    const ps = l.parties.map((pid) => som.parties.find((p) => p.id === pid));
    principal.innerHTML = `
      <header class="partie-tete livre-tete" style="--c:${ILLU.couleur(l.numero)}">
        <span class="pt-icone">${ILLU.partie(ICONES_LIVRES[l.id] || "annexes")}</span>
        <span class="pt-num" aria-hidden="true">${l.id !== "annexes" ? ILLU.romain(l.numero) : "✦"}</span>
        <span class="sur-titre">${nomLivre(l)}</span><h2 class="grand-titre">${esc(l.titre)}</h2>
        <div class="ornement">${ILLU.ornement()}</div>
        ${l.description ? `<p class="discret">${esc(l.description)}</p>` : ""}</header>
      <ol class="sommaire">${ps.map((p, i) => {
        const n = p.chapitres.reduce((a, c) => a + c.fiches.length, 0);
        return `<li style="--c:${ILLU.couleur(p.numero)};--i:${i}"><a href="#/partie/${p.id}">
          <span class="s-icone">${ILLU.partie(p.icone || p.id)}</span>
          <span class="s-num">${p.numero}</span>
          <span class="s-texte"><span class="s-titre">${esc(p.titre)}</span><span class="s-apercu">${p.chapitres.slice(0, 4).map((c) => esc(c.titre.replace(/^.+? — /, ""))).join(" · ")}${p.chapitres.length > 4 ? " …" : ""}</span></span><span class="s-points" aria-hidden="true"></span>
          <span class="s-nb">${n ? n + (n > 1 ? " fiches" : " fiche") : p.chapitres.length + " ch."}</span></a></li>`;
      }).join("")}</ol>`;
  }

  async function vuePartie(id) {
    const som = await sommaire();
    const p = som.parties.find((x) => x.id === id);
    if (!p) throw new Error("partie");
    titre(p.titre); onglet("accueil");
    principal.innerHTML = `
      <header class="partie-tete" style="--c:${ILLU.couleur(p.numero)}">
        <span class="pt-icone">${ILLU.partie(p.icone || p.id)}</span>
        <span class="pt-num" aria-hidden="true">${p.numero}</span>
        <span class="sur-titre">${p.livre ? `<a href="#/livre/${p.livre.id}">${nomLivre(p.livre)}</a> · ` : ""}Partie ${p.numero}</span><h2 class="grand-titre">${esc(p.titre)}</h2>
        <div class="ornement">${ILLU.ornement()}</div>
        ${p.description ? `<p class="discret">${esc(p.description)}</p>` : ""}</header>
      ${(() => {
        // Les chapitres « Groupe — Titre » (National, Région, Asie…) sont réunis sous un intertitre.
        let groupe = null, html = "", n = 0;
        p.chapitres.forEach((c) => {
          const m = c.titre.match(/^(.+?) — (.+)$/);
          const g = m ? m[1] : null, t = m ? m[2] : c.titre;
          if (g !== groupe) {
            if (groupe !== null || g) html += g ? `<h3 class="ch-groupe"><span>${esc(g)}</span></h3>` : "";
            groupe = g;
          }
          n++;
          const nb = c.fiches.length;
          let corps = "";
          if (nb) {
            const groupes = {};
            c.fiches.forEach((f) => { const s = (f.saisons || ["toute-annee"])[0]; (groupes[s] = groupes[s] || []).push(f); });
            const cles = ORDRE_SAISONS.filter((s) => groupes[s]);
            corps = cles.length > 1
              ? cles.map((s) => `<h5 class="saison">${SAISONS[s]}</h5><div class="grille-fiches">${groupes[s].map(carteFiche).join("")}</div>`).join("")
              : `<div class="grille-fiches">${c.fiches.map(carteFiche).join("")}</div>`;
          }
          html += `<section class="chapitre ${nb ? "plein" : "vide"}">
            <header class="ch-tete"><span class="ch-num">${n}</span><h4>${esc(t)}</h4><span class="ch-nb">${nb ? nb + (nb > 1 ? " fiches" : " fiche") : "à venir"}</span></header>${corps}</section>`;
        });
        return `<div class="chapitres" style="--c:${ILLU.couleur(p.numero)}">${html}</div>`;
      })()}`;
  }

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
    if (f.difficulte) stats.push([`<span class="toques">${[1, 2, 3].map((i) => `<i class="${i <= f.difficulte ? "on" : ""}"></i>`).join("")}</span>`, "difficulté"]);
    const meta = (META[f.type] || []).filter(([k]) => f[k]);
    const infos = [];
    if (f.niveau) infos.push(`<b class="niv">${f.niveau}</b>`);
    (f.saisons || []).forEach((x) => infos.push(SAISONS[x] || x));
    if (f.allergenes && f.allergenes.length) infos.push("Allergènes : " + f.allergenes.map((a) => (ALLERGENES[a] || a).toLowerCase()).join(", "));
    const savoir = f.sections.map((s) => `<section class="sec ${s.classe ? "sec-" + s.classe : ""}">
          ${s.classe && SECTIONS[s.classe] && SECTIONS[s.classe] !== s.titre ? `<span class="sec-etiquette">${SECTIONS[s.classe]}</span>` : ""}
          <h3>${esc(s.titre)}</h3>${md(s.md)}</section>`).join("");
    const onglets = r ? [["ingredients", "Ingrédients"], ["etapes", "Étapes"], ["savoir", "Savoir"], ["ft", "Fiche tech."]] : [];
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
          <div class="ornement">${ILLU.ornement()}</div>
          ${f.resume ? `<p class="chapeau">${esc(f.resume)}</p>` : ""}
          ${stats.length ? `<div class="stats">${stats.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>` : ""}
          ${infos.length ? `<p class="infos">${infos.join(" · ")}</p>` : ""}
          ${r && r.grammage ? `<p class="infos">Grammage : ${esc(r.grammage)}</p>` : ""}
        </header>
        ${meta.length ? `<dl class="meta">${meta.map(([k, l]) => `<div><dt>${l}</dt><dd>${f.type === "epice" && k === "nom_botanique" ? `<em>${esc(f[k])}</em>` : esc(f[k])}</dd></div>`).join("")}</dl>` : ""}
        ${f.intro && !r ? `<div class="intro">${md(f.intro)}</div>` : ""}
        ${onglets.length ? `<div class="onglets" role="tablist" aria-label="Sections de la fiche">${onglets.map(([v, l]) => `<button role="tab" data-onglet-choix="${v}" aria-selected="${v === (S.reglages.ongletDefaut || "ingredients")}">${l}</button>`).join("")}</div>` : ""}
        ${r ? `<div class="recette" data-id="${f.id}"></div>` : ""}
        <div data-panel="savoir">${f.intro && r ? `<div class="intro">${md(f.intro)}</div>` : ""}${savoir}</div>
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
      toast(i < 0 ? "Ajoutée aux favoris" : "Retirée des favoris");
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
      <button data-m="menu"><svg viewBox="0 0 24 24"><path d="M6 3.5h12v17H6z"/><path d="M9 8h6M9 11.5h6M9 15h4"/></svg>Ajouter à un menu</button>` : ""}
      <button data-m="maphoto"><svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="17" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M9 6l1.5-2h3L15 6"/></svg>Ajouter ma photo</button>
      <a href="${photos}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8 8"/></svg>Voir des photos sur internet</a>
      <button data-m="signaler"><svg viewBox="0 0 24 24"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg>Signaler une erreur</button>
      <button data-m="fermer" class="feuille-fermer">Fermer</button>`;
    d.showModal();
    d.onclick = (e) => {
      const b = e.target.closest("[data-m]");
      if (e.target === d || (b && b.dataset.m === "fermer")) { d.close(); return; }
      if (!b) { if (e.target.closest("a")) d.close(); return; }
      d.close();
      if (b.dataset.m === "courses" && ENC.ajouterCourses) ENC.ajouterCourses(f, facteurs[f.id] || 1);
      else if (b.dataset.m === "menu" && ENC.ajouterMenu) setTimeout(() => ENC.ajouterMenu(f), 50);
      else if (b.dataset.m === "signaler") setTimeout(() => signaler(f), 50);
      else if (b.dataset.m === "maphoto") { const i = $("#mp-fichier"); if (i) { i.closest("section").scrollIntoView({ behavior: "smooth" }); i.click(); } }
    };
    d.addEventListener("close", () => { d.className = ""; d.onclick = null; }, { once: true });
  }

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
                <span class="q">${quantite(it, facteur)}</span><span class="n">${esc(it.nom)}${it.note ? ` <small>(${esc(it.note)})</small>` : ""}</span><span class="pts" aria-hidden="true"></span></label></li>`;
            }).join("")}</ul>`).join("")}
          </section>
        </div>
        <div data-panel="etapes">
          <section class="progression">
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
      $$(".ft input[data-prix]", el).forEach((c) => c.onchange = () => {
        const v = parseFloat(c.value.replace(",", "."));
        if (v >= 0) S.prix[c.dataset.prix] = v; else delete S.prix[c.dataset.prix];
        sauver(); $(".ft", el).innerHTML = ficheTechnique(f, facteur); brancher();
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
  // ───────────── Réglages : un sommaire de rubriques, chacune sur sa page ─────────────
  const RUBRIQUES = [
    ["apparence", "Apparence", "Style, couleurs, clair ou sombre, taille du texte", '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 000 17c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.6-1.6-1.6-3 0-1 .8-1.6 1.8-1.6h2.4c2.2 0 4.1-1.8 4.1-4.1C20.5 6.6 16.7 3.5 12 3.5z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>'],
    ["lecture", "Lecture et recettes", "Niveau, couverts, onglet d'ouverture", '<path d="M4 5.5C7 4 10 4.5 12 6c2-1.5 5-2 8-.5V19c-3-1.5-6-1-8 .5-2-1.5-5-2-8-.5z"/><path d="M12 6v13.5"/>'],
    ["cuisine", "Mode cuisine et minuteurs", "Écran allumé, son, vibration, taille", '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>'],
    ["donnees", "Mes données", "Sauvegarde, mémoire, remise à zéro", '<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>'],
    ["signalements", "Mes signalements", "Erreurs notées dans les fiches", '<path d="M5 21V4h11l-1.5 4L16 12H5"/>'],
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
        signalements: S.signalements.length ? S.signalements.length + " en attente" : "Aucun",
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
    } else if (rub === "signalements") {
      html = `<section class="bloc">${S.signalements.length ? `<ul class="signalements">${S.signalements.map((x) => `<li><b>${esc(x.titre)}</b> — ${esc(x.texte)} <small>${x.date}</small></li>`).join("")}</ul>
          <div class="actions"><button class="btn btn-plein" id="copier-sig">Copier pour Claude</button><button class="btn btn-discret" id="vider-sig">Tout effacer</button></div>`
          : `<p class="discret">Aucun. Le bouton « Signaler une erreur » (menu ⋯ d'une fiche) les ajoute ici. Tu les copies ensuite pour me les envoyer.</p>`}</section>`;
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
    if (rub === "signalements") {
      const cs = $("#copier-sig");
      if (cs) cs.onclick = async () => {
        const x = "Signalements L'Encyclopédie :\n" + S.signalements.map((y) => `- ${y.titre} (${y.fiche}) : ${y.texte}`).join("\n");
        try { await navigator.clipboard.writeText(x); toast("Copié : colle-le dans ta conversation avec Claude"); } catch (e) { toast("Copie impossible"); }
      };
      const vs = $("#vider-sig");
      if (vs) vs.onclick = () => { S.signalements = []; sauver(); vueReglages("signalements"); };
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
      S = Object.assign(structuredClone(DEFAUT), j.donnees, { reglages: Object.assign({}, DEFAUT.reglages, j.donnees.reglages) });
      if (j.carnet && ENC.importerCarnet) await ENC.importerCarnet(j.carnet);
      if (j.photos && ENC.photos) await ENC.photos.importer(j.photos);
      sauver(); appliquerApparence(); toast("Sauvegarde importée"); vueReglages("donnees");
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
        if (!document.body.classList.contains("en-cuisine")) { toast("Mise à jour du manuel…"); sw.postMessage("activer"); }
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
