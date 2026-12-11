// Service worker de L'Encyclopédie — fichier GÉNÉRÉ par outils/construire.py, ne pas modifier.
// Il garde une copie de tout le manuel dans le téléphone pour qu'il marche sans internet.
const VERSION = "bcc39cc7c3";
const CACHE = "encyclopedie-" + VERSION;
const FICHIERS = [
 "./",
 "index.html",
 "manifest.webmanifest",
 "css/ambiances.css",
 "css/app.css",
 "css/finitions.css",
 "css/polices.css",
 "css/refonte.css",
 "css/styles.css",
 "js/app.js",
 "js/carnet.js",
 "js/illustrations.js",
 "js/md.js",
 "js/outils.js",
 "assets/fonts/eb-garamond-latin-400-italic.woff2",
 "assets/fonts/eb-garamond-latin-400-normal.woff2",
 "assets/fonts/eb-garamond-latin-500-normal.woff2",
 "assets/fonts/eb-garamond-latin-600-normal.woff2",
 "assets/fonts/patrick-hand-latin-400-normal.woff2",
 "assets/icones/icone-192.png",
 "assets/icones/icone-512.png",
 "assets/icones/icone-maskable-512.png",
 "data/fiches/abats.json",
 "data/fiches/affuter-couteaux.json",
 "data/fiches/appareil-creme-prise.json",
 "data/fiches/auguste-escoffier.json",
 "data/fiches/bavarois-mousses.json",
 "data/fiches/beurre-blanc.json",
 "data/fiches/beurres-composes.json",
 "data/fiches/biscuits.json",
 "data/fiches/blanquette-de-veau.json",
 "data/fiches/boeuf-bourguignon.json",
 "data/fiches/bouillon-legumes.json",
 "data/fiches/braiser.json",
 "data/fiches/ciseler-hacher-emincer.json",
 "data/fiches/congelation-decongelation.json",
 "data/fiches/cote-porc-charcutiere.json",
 "data/fiches/coulis-compotes.json",
 "data/fiches/court-bouillon-nage.json",
 "data/fiches/creme-amande-frangipane.json",
 "data/fiches/creme-anglaise.json",
 "data/fiches/creme-au-beurre.json",
 "data/fiches/creme-caramel.json",
 "data/fiches/creme-chantilly.json",
 "data/fiches/creme-patissiere.json",
 "data/fiches/cuire-poissons.json",
 "data/fiches/cuisson-pates.json",
 "data/fiches/cuisson-riz.json",
 "data/fiches/cuissons-legumes.json",
 "data/fiches/dangers-alimentaires.json",
 "data/fiches/dates-etiquetage.json",
 "data/fiches/desosser.json",
 "data/fiches/eclairs.json",
 "data/fiches/examen-cap-cuisine.json",
 "data/fiches/farces.json",
 "data/fiches/ficeler-barder-larder.json",
 "data/fiches/fiche-technique-economat.json",
 "data/fiches/fond-blanc-veau.json",
 "data/fiches/fond-blanc-volaille.json",
 "data/fiches/fond-brun-veau.json",
 "data/fiches/fricassee-volaille.json",
 "data/fiches/frire.json",
 "data/fiches/fumet-poisson.json",
 "data/fiches/ganache-chocolat.json",
 "data/fiches/genoise.json",
 "data/fiches/glace-demi-glace.json",
 "data/fiches/griller.json",
 "data/fiches/habiller-decouper-volaille.json",
 "data/fiches/habiller-poissons.json",
 "data/fiches/haccp.json",
 "data/fiches/hygiene-personnel.json",
 "data/fiches/iles-flottantes.json",
 "data/fiches/japon.json",
 "data/fiches/jus-de-veau.json",
 "data/fiches/le-gibier.json",
 "data/fiches/les-poissons.json",
 "data/fiches/les-volailles.json",
 "data/fiches/lever-filets.json",
 "data/fiches/liaisons-amidon.json",
 "data/fiches/liaisons-froide-chaude.json",
 "data/fiches/liaisons-proteines.json",
 "data/fiches/marche-en-avant.json",
 "data/fiches/marinades.json",
 "data/fiches/meringues.json",
 "data/fiches/modes-de-cuisson.json",
 "data/fiches/monter-au-beurre-reduire.json",
 "data/fiches/navarin-printanier.json",
 "data/fiches/nettoyage-desinfection.json",
 "data/fiches/nutrition-bases.json",
 "data/fiches/oeuf.json",
 "data/fiches/oeufs-cuissons.json",
 "data/fiches/parer-detailler-viandes.json",
 "data/fiches/paris-brest.json",
 "data/fiches/pate-a-choux.json",
 "data/fiches/pate-brioche.json",
 "data/fiches/pate-brisee.json",
 "data/fiches/pate-crepes-frire.json",
 "data/fiches/pate-feuilletee.json",
 "data/fiches/pate-sucree-sablee.json",
 "data/fiches/pocher-vapeur.json",
 "data/fiches/poeler.json",
 "data/fiches/poisson-duglere.json",
 "data/fiches/pommes-de-terre-cuissons.json",
 "data/fiches/pot-au-feu.json",
 "data/fiches/potage-parmentier.json",
 "data/fiches/poulet-bonne-femme.json",
 "data/fiches/poulet-saute-chasseur.json",
 "data/fiches/preparer-cephalopodes.json",
 "data/fiches/preparer-coquillages.json",
 "data/fiches/preparer-crustaces.json",
 "data/fiches/preparer-epreuve-pratique.json",
 "data/fiches/preparer-legumes-fruits.json",
 "data/fiches/procedes-conservation.json",
 "data/fiches/quatorze-allergenes.json",
 "data/fiches/quiche-lorraine.json",
 "data/fiches/ragouts.json",
 "data/fiches/reception-tracabilite.json",
 "data/fiches/reglementation-hygiene.json",
 "data/fiches/risotto-champignons.json",
 "data/fiches/rotir.json",
 "data/fiches/roux.json",
 "data/fiches/safran.json",
 "data/fiches/sauce-bearnaise.json",
 "data/fiches/sauce-bechamel.json",
 "data/fiches/sauce-hollandaise.json",
 "data/fiches/sauce-mayonnaise.json",
 "data/fiches/sauce-tomate.json",
 "data/fiches/sauce-veloutee.json",
 "data/fiches/sauces-brunes.json",
 "data/fiches/sauces-poisson.json",
 "data/fiches/saute-veau-marengo.json",
 "data/fiches/sauter.json",
 "data/fiches/savarin-baba.json",
 "data/fiches/securite-cuisine.json",
 "data/fiches/sirops-caramel.json",
 "data/fiches/sole-bonne-femme.json",
 "data/fiches/sole-meuniere.json",
 "data/fiches/sous-vide-basse-temperature.json",
 "data/fiches/taillages-legumes.json",
 "data/fiches/tarte-aux-pommes.json",
 "data/fiches/tarte-citron-meringuee.json",
 "data/fiches/tarte-tatin.json",
 "data/fiches/temperatures-reglementaires.json",
 "data/fiches/tourner-legumes.json",
 "data/fiches/viandes-boucherie.json",
 "data/fiches/vinaigrette-sauces-froides.json",
 "data/recherche.json",
 "data/sommaire.json",
 "data/version.json"
];

self.addEventListener("install", (e) => {
  // cache: "reload" force le téléchargement des fichiers neufs, sans passer par le cache du navigateur
  // (sinon une mise à jour pouvait garder d'anciens fichiers CSS ou JS).
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((u) => new Request(u, { cache: "reload" })))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "activer") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // version.json : toujours demander au réseau d'abord, pour détecter les mises à jour.
  if (url.pathname.endsWith("data/version.json")) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request))
  );
});
