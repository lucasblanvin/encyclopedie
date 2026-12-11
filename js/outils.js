// Outils de L'Encyclopédie : liste de courses, menus, convertisseur, index A-Z, calendrier des saisons.
(function () {
  "use strict";
  const E = window.ENC;
  const { $, $$, esc, toast } = E;

  // ───────────── Rayons, pour ranger la liste de courses ─────────────
  const RAYONS = [
    ["Boucherie, volaille", /veau|boeuf|bœuf|agneau|porc|volaille|poulet|canard|magret|lard|jambon|viande|tendron|epaule|ris |rognon|foie/],
    ["Poissonnerie", /poisson|bar |sole|turbot|saumon|cabillaud|moule|huitre|crevette|langoustine|homard|saint-jacques|lotte|seiche|poulpe/],
    ["Fruits et légumes", /carotte|oignon|echalote|ail|poireau|celeri|champignon|tomate|pomme|citron|orange|herbe|persil|cerfeuil|estragon|salade|courgette|aubergine|poivron|chou|navet|panais|salsifis|legume|fruit|gingembre|bouquet garni/],
    ["Crèmerie", /beurre|creme|lait|oeuf|jaune|blanc d|fromage|yaourt/],
    ["Épicerie", /farine|sucre|sel|poivre|muscade|epice|huile|vinaigre|fecule|riz|pate|semoule|miel|chocolat|safran|girofle|moutarde|sauce soja|miso/],
    ["Boissons, cave", /vin|biere|cidre|alcool|cognac|armagnac|porto|sake/],
  ];
  function rayon(nom) {
    const n = E.normaliser(nom);
    for (const [r, re] of RAYONS) if (re.test(n)) return r;
    return "Divers";
  }
  const BASE = { g: ["g", 1], kg: ["g", 1000], mL: ["mL", 1], cL: ["mL", 10], dL: ["mL", 100], L: ["mL", 1000] };

  // Ajoute les ingrédients d'une recette à la liste, en fusionnant les doublons.
  E.ajouterCourses = function (f, facteur) {
    const S = E.S;
    let n = 0;
    for (const g of f.recette.ingredients) for (const it of g.items) {
      if (/^(eau|fond de cuisson)/i.test(it.nom)) continue;
      const nom = it.nom.replace(/\s*\((oignons|champignons|roux)\)\s*/i, "").trim();
      const [u, mult] = BASE[it.unite] || [it.unite || "pièce", 1];
      const qte = it.qte == null ? null : it.qte * mult * facteur;
      const cle = E.normaliser(nom) + "|" + u;
      const exist = S.courses.find((c) => c.cle === cle && !c.fait);
      if (exist) { if (qte != null) exist.qte = (exist.qte || 0) + qte; if (!exist.pour.includes(f.titre)) exist.pour.push(f.titre); }
      else S.courses.push({ cle, nom, qte, unite: u, rayon: rayon(nom), pour: [f.titre], fait: false });
      n++;
    }
    E.sauver();
    toast(`${n} ingrédients ajoutés à la liste de courses`, { label: "Voir", fn: () => (location.hash = "#/courses") });
  };

  function fmt(c) {
    if (c.qte == null) return "";
    return E.quantite({ qte: c.qte, unite: c.unite === "pièce" ? "" : c.unite }, 1);
  }

  // ───────────── Hub des outils ─────────────
  E.routes.outils = async function () {
    E.titre("Outils"); E.onglet("outils");
    const S = E.S;
    const reste = S.courses.filter((c) => !c.fait).length;
    const outils = [
      ["courses", "Liste de courses", reste ? `${reste} article${reste > 1 ? "s" : ""} à acheter` : "Vide pour l'instant", '<path d="M4 5h2l2 11h10l2-8H7"/><circle cx="9.5" cy="19.5" r="1.2"/><circle cx="16.5" cy="19.5" r="1.2"/>'],
      ["menus", "Menus", S.menus.length ? `${S.menus.length} menu${S.menus.length > 1 ? "s" : ""}` : "Composer un repas, un entraînement CAP", '<path d="M6 3.5h12v17H6z"/><path d="M9 8h6M9 11.5h6M9 15h4"/>'],
      ["convertisseur", "Convertisseur", "Volumes, poids, fours, moules", '<path d="M4 8h13l-3-3M20 16H7l3 3"/>'],
      ["index", "Index de A à Z", "Toutes les fiches par ordre alphabétique", '<path d="M5 19l4-14 4 14M6.2 15h5.6M15 6h5l-5 8h5"/>'],
      ["saisons", "Calendrier des saisons", "Ce qui est bon, mois par mois", '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4"/>'],
      ["favoris", "Favoris et historique", `${S.favoris.length} favori${S.favoris.length > 1 ? "s" : ""}`, '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>'],
    ];
    E.principal.innerHTML = `<header class="partie-tete"><span class="sur-titre">La boîte à outils</span><h2 class="grand-titre">Outils</h2></header>
      <div class="grille-outils">${outils.map(([id, t, d, ic], i) => `<a class="carte-outil" href="#/${id}" style="--i:${i}">
        <span class="co-icone"><svg viewBox="0 0 24 24">${ic}</svg></span><span class="co-titre">${t}</span><span class="co-desc">${esc(d)}</span></a>`).join("")}</div>`;
  };

  // ───────────── Liste de courses ─────────────
  E.routes.courses = async function () {
    E.titre("Liste de courses"); E.onglet("outils");
    const S = E.S;
    const parRayon = {};
    S.courses.forEach((c, i) => (parRayon[c.rayon] = parRayon[c.rayon] || []).push([c, i]));
    const ordre = [...RAYONS.map((r) => r[0]), "Divers"].filter((r) => parRayon[r]);
    E.principal.innerHTML = `
      <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Liste de courses</h2></header>
      <form class="ajout-ligne" id="ajout-course"><input name="t" class="champ" placeholder="Ajouter un article…" aria-label="Ajouter un article" autocomplete="off"><button class="btn btn-plein">Ajouter</button></form>
      ${S.courses.length ? ordre.map((r) => `<section class="bloc rayon"><h3 class="bloc-titre">${r}</h3><ul class="liste-courses">
        ${parRayon[r].map(([c, i]) => `<li class="${c.fait ? "fait" : ""}"><label class="case"><input type="checkbox" data-i="${i}" ${c.fait ? "checked" : ""}>
          <span class="q">${fmt(c)}</span><span class="n">${esc(c.nom)}${c.pour.length ? `<small>${esc(c.pour.join(", "))}</small>` : ""}</span></label></li>`).join("")}
      </ul></section>`).join("") : `<div class="vide"><p>La liste est vide.</p><p class="discret">Sur une recette, touche « Liste de courses » pour y ajouter ses ingrédients, aux quantités choisies.</p></div>`}
      ${S.courses.length ? `<div class="actions"><button class="btn" id="partager">Partager</button><button class="btn" id="vider-faits">Retirer les articles cochés</button><button class="btn btn-discret" id="tout-vider">Tout effacer</button></div>` : ""}`;
    $("#ajout-course").onsubmit = (e) => {
      e.preventDefault();
      const t = e.target.t.value.trim();
      if (!t) return;
      S.courses.push({ cle: E.normaliser(t) + "|", nom: t, qte: null, unite: "", rayon: rayon(t), pour: [], fait: false });
      E.sauver(); E.routes.courses();
    };
    $$(".liste-courses input").forEach((c) => c.onchange = () => { S.courses[+c.dataset.i].fait = c.checked; c.closest("li").classList.toggle("fait", c.checked); E.sauver(); });
    const p = $("#partager");
    if (p) p.onclick = async () => {
      const texte = "Liste de courses\n" + ordre.map((r) => "\n" + r + "\n" + parRayon[r].filter(([c]) => !c.fait).map(([c]) => `- ${fmt(c)} ${c.nom}`.replace("-  ", "- ")).join("\n")).join("\n");
      try { if (navigator.share) await navigator.share({ title: "Liste de courses", text: texte }); else { await navigator.clipboard.writeText(texte); toast("Liste copiée"); } } catch (e) {}
    };
    const v = $("#vider-faits"); if (v) v.onclick = () => { S.courses = S.courses.filter((c) => !c.fait); E.sauver(); E.routes.courses(); };
    const tv = $("#tout-vider"); if (tv) tv.onclick = () => { S.courses = []; E.sauver(); E.routes.courses(); };
  };

  // ───────────── Menus ─────────────
  E.ajouterMenu = function (f) {
    const S = E.S;
    const d = $("#dialogue");
    d.innerHTML = `<form method="dialog" class="dlg"><h3>Ajouter à un menu</h3><p class="discret">${esc(f.titre)}</p>
      ${S.menus.length ? `<div class="choix-menus">${S.menus.map((m, i) => `<label class="case"><input type="radio" name="m" value="${i}" ${i === 0 ? "checked" : ""}><span>${esc(m.nom)} <small>(${m.fiches.length})</small></span></label>`).join("")}</div>` : ""}
      <label class="case"><input type="radio" name="m" value="nouveau" ${S.menus.length ? "" : "checked"}><span>Nouveau menu</span></label>
      <input name="nom" class="champ" placeholder="Nom du menu (ex. Entraînement CAP n° 1)" style="width:100%;margin-top:8px">
      <div class="dlg-actions"><button value="non" class="btn btn-discret">Annuler</button><button value="oui" class="btn btn-plein">Ajouter</button></div></form>`;
    d.showModal();
    d.onclose = () => {
      if (d.returnValue !== "oui") return;
      const form = $("form", d);
      const choix = form.m.value;
      let m;
      if (choix === "nouveau") { m = { nom: form.nom.value.trim() || "Menu " + (S.menus.length + 1), type: "maison", fiches: [] }; S.menus.push(m); }
      else m = S.menus[+choix];
      if (!m.fiches.includes(f.id)) m.fiches.push(f.id);
      E.sauver(); toast(`Ajouté à « ${m.nom} »`, { label: "Voir", fn: () => (location.hash = "#/menus") });
    };
  };

  E.routes.menus = async function () {
    E.titre("Menus"); E.onglet("outils");
    const S = E.S;
    const idx = await E.index();
    const parId = Object.fromEntries(idx.map((f) => [f.id, f]));
    const couts = {};
    for (const m of S.menus) {
      let total = 0, complet = true;
      for (const id of m.fiches) {
        try {
          const f = await E.fiche(id);
          if (!f.recette) continue;
          for (const g of f.recette.ingredients) for (const it of g.items) {
            const q = E.quantiteFT(it, 1);
            if (!q.n) continue;
            const p = S.prix[E.normaliser(it.nom) + "|" + q.u];
            if (p == null) complet = false; else total += p * q.n;
          }
        } catch (e) {}
      }
      couts[m.nom] = { total, complet };
    }
    E.principal.innerHTML = `
      <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Menus</h2></header>
      ${S.menus.length ? S.menus.map((m, i) => `<section class="bloc carte-menu"><h3 class="bloc-titre">${esc(m.nom)}
          <button class="btn-texte" data-suppr="${i}">Supprimer</button></h3>
        ${m.fiches.length ? `<ol class="menu-plats">${m.fiches.map((id, j) => `<li><a href="#/fiche/${id}">${esc(parId[id] ? parId[id].titre : id)}</a>
          <button class="btn-texte" data-retirer="${i}:${j}" aria-label="Retirer">retirer</button></li>`).join("")}</ol>` : `<p class="discret">Aucun plat.</p>`}
        <p class="discret">Coût matière : ${couts[m.nom].total ? E.nombre(couts[m.nom].total, 2) + " €" + (couts[m.nom].complet ? "" : " (prix incomplets)") : "saisis des prix dans les fiches techniques"}</p>
        <div class="actions"><button class="btn" data-courses="${i}">Tout mettre en liste de courses</button></div></section>`).join("")
        : `<div class="vide"><p>Aucun menu.</p><p class="discret">Sur une recette, touche « Ajouter à un menu » : repas maison, entraînement à l'épreuve du CAP ou menu dégustation.</p></div>`}`;
    $$("[data-suppr]").forEach((b) => b.onclick = () => { S.menus.splice(+b.dataset.suppr, 1); E.sauver(); E.routes.menus(); });
    $$("[data-retirer]").forEach((b) => b.onclick = () => { const [i, j] = b.dataset.retirer.split(":").map(Number); S.menus[i].fiches.splice(j, 1); E.sauver(); E.routes.menus(); });
    $$("[data-courses]").forEach((b) => b.onclick = async () => {
      for (const id of S.menus[+b.dataset.courses].fiches) { const f = await E.fiche(id); if (f.recette) E.ajouterCourses(f, 1); }
    });
  };

  // ───────────── Convertisseur ─────────────
  // Masses volumiques moyennes (g par mL), pour passer d'une cuillère ou d'un volume à un poids.
  const DENSITES = [["Eau", 1], ["Lait", 1.03], ["Crème liquide", 1], ["Huile", 0.92], ["Beurre fondu", 0.91], ["Miel", 1.4],
    ["Farine", 0.55], ["Sucre semoule", 0.85], ["Sucre glace", 0.56], ["Sel fin", 1.2], ["Riz cru", 0.85], ["Cacao en poudre", 0.45], ["Poudre d'amande", 0.4]];
  const VOLUMES = [["mL", 1], ["cL", 10], ["dL", 100], ["L", 1000], ["cuillère à café", 5], ["cuillère à soupe", 15], ["tasse (25 cL)", 250]];

  E.routes.convertisseur = async function () {
    E.titre("Convertisseur"); E.onglet("outils");
    E.principal.innerHTML = `
      <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Convertisseur</h2></header>
      <section class="bloc conv"><h3 class="bloc-titre">Volume → poids</h3>
        <div class="conv-ligne"><input id="v-q" class="champ" type="number" inputmode="decimal" value="1" aria-label="Quantité">
          <select id="v-u" class="champ" aria-label="Unité">${VOLUMES.map(([n], i) => `<option value="${i}" ${i === 5 ? "selected" : ""}>${n}</option>`).join("")}</select>
          <span>de</span><select id="v-p" class="champ" aria-label="Produit">${DENSITES.map(([n], i) => `<option value="${i}" ${i === 6 ? "selected" : ""}>${n}</option>`).join("")}</select></div>
        <p class="conv-resultat" id="v-r"></p>
        <p class="discret">Valeurs moyennes, rases et non tassées : pour une recette précise, toujours peser.</p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Four</h3>
        <div class="conv-ligne"><span>Thermostat</span><input id="f-t" class="champ" type="number" inputmode="decimal" value="6" min="1" max="10" aria-label="Thermostat"></div>
        <p class="conv-resultat" id="f-r"></p>
        <p class="discret">Repère courant : thermostat × 30 °C. En chaleur tournante, baisser d'environ 20 °C. Chaque four est différent : vérifier avec un thermomètre de four.</p></section>
      <section class="bloc conv"><h3 class="bloc-titre">Changer de moule</h3>
        <div class="conv-ligne"><span>Recette pour un moule rond de</span><input id="m-a" class="champ" type="number" inputmode="decimal" value="22" aria-label="Diamètre d'origine"><span>cm</span></div>
        <div class="conv-ligne"><span>J'ai un moule rond de</span><input id="m-b" class="champ" type="number" inputmode="decimal" value="26" aria-label="Diamètre disponible"><span>cm</span></div>
        <p class="conv-resultat" id="m-r"></p>
        <p class="discret">Les quantités suivent la surface du moule (même hauteur de pâte) ; le temps de cuisson change peu si l'épaisseur reste la même.</p></section>`;
    const calc = () => {
      const q = parseFloat($("#v-q").value) || 0;
      const ml = q * VOLUMES[+$("#v-u").value][1];
      const [nom, d] = DENSITES[+$("#v-p").value];
      $("#v-r").innerHTML = `≈ <b>${E.nombre(ml * d, ml * d < 10 ? 1 : 0)} g</b> de ${nom.toLowerCase()} <span class="discret">(${E.nombre(ml, 1)} mL)</span>`;
      const t = parseFloat($("#f-t").value) || 0;
      $("#f-r").innerHTML = `Thermostat ${E.nombre(t, 1)} ≈ <b>${Math.round(t * 30)} °C</b> · chaleur tournante ≈ <b>${Math.round(t * 30 - 20)} °C</b>`;
      const a = parseFloat($("#m-a").value) || 1, b = parseFloat($("#m-b").value) || 1;
      $("#m-r").innerHTML = `Multiplier toutes les quantités par <b>${E.nombre((b / a) ** 2, 2)}</b>`;
    };
    $$(".conv input, .conv select").forEach((c) => c.addEventListener("input", calc));
    calc();
  };

  // ───────────── Index de A à Z ─────────────
  E.routes.index = async function () {
    E.titre("Index"); E.onglet("outils");
    const idx = (await E.index()).slice().sort((a, b) => E.normaliser(a.titre.replace(/^(L'|Le |La |Les )/, "")).localeCompare(E.normaliser(b.titre.replace(/^(L'|Le |La |Les )/, ""))));
    const groupes = {};
    idx.forEach((f) => { const l = E.normaliser(f.titre.replace(/^(L'|Le |La |Les )/, "")).charAt(0).toUpperCase(); (groupes[l] = groupes[l] || []).push(f); });
    const lettres = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    E.principal.innerHTML = `
      <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Index de A à Z</h2><p class="discret">${idx.length} fiches</p></header>
      <nav class="alphabet" aria-label="Lettres">${lettres.map((l) => groupes[l] ? `<a href="#/index" data-l="${l}">${l}</a>` : `<span>${l}</span>`).join("")}</nav>
      ${lettres.filter((l) => groupes[l]).map((l) => `<section class="bloc" id="lettre-${l}"><h3 class="bloc-titre lettre">${l}</h3>
        <ul class="index-liste">${groupes[l].map((f) => `<li><a href="#/fiche/${f.id}">${esc(f.titre)}</a><span class="discret">${E.TYPES[f.type] || ""}</span></li>`).join("")}</ul></section>`).join("")}`;
    $$(".alphabet a").forEach((a) => a.onclick = (e) => { e.preventDefault(); $("#lettre-" + a.dataset.l).scrollIntoView({ behavior: "smooth" }); });
  };

  // ───────────── Calendrier des saisons ─────────────
  E.routes.saisons = async function () {
    E.titre("Saisons"); E.onglet("outils");
    const idx = await E.index();
    const mois = new Date().getMonth();
    const saisonDe = (m) => (m < 2 || m === 11 ? "hiver" : m < 5 ? "printemps" : m < 8 ? "ete" : "automne");
    const noms = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
    E.principal.innerHTML = `
      <header class="partie-tete"><span class="sur-titre">Outils</span><h2 class="grand-titre">Calendrier des saisons</h2></header>
      <div class="mois">${noms.map((n, i) => `<button class="chip-btn ${i === mois ? "actif" : ""}" data-m="${i}">${n.slice(0, 4)}.</button>`).join("")}</div>
      <div id="saison-liste"></div>
      <p class="discret">Le calendrier se remplira avec les fiches produits (légumes, fruits, poissons, gibier) : chaque fiche indique ses mois de pleine saison.</p>`;
    const montrer = (m) => {
      const s = saisonDe(m);
      const l = idx.filter((f) => (f.saisons || []).includes(s));
      $("#saison-liste").innerHTML = `<h3 class="bloc-titre">${noms[m]} · ${E.SAISONS[s]}</h3>` +
        (l.length ? `<div class="grille-fiches">${l.map(E.carteFiche).join("")}</div>` : `<p class="discret">Pas encore de fiche de saison pour ce mois.</p>`);
    };
    $$(".mois button").forEach((b) => b.onclick = () => { $$(".mois button").forEach((x) => x.classList.toggle("actif", x === b)); montrer(+b.dataset.m); });
    montrer(mois);
  };
})();
