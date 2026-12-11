// Service worker de L'Encyclopédie — fichier GÉNÉRÉ par outils/construire.py, ne pas modifier.
// Il garde une copie de tout le manuel dans le téléphone pour qu'il marche sans internet.
const VERSION = "9c648de037";
const CACHE = "encyclopedie-" + VERSION;
const FICHIERS = [
 "./",
 "index.html",
 "manifest.webmanifest",
 "css/ambiances.css",
 "css/app.css",
 "css/polices.css",
 "css/styles.css",
 "js/app.js",
 "js/carnet.js",
 "js/illustrations.js",
 "js/md.js",
 "js/outils.js",
 "assets/fonts/caveat-600.woff2",
 "assets/fonts/cormorant-garamond-500.woff2",
 "assets/fonts/cormorant-garamond-600.woff2",
 "assets/fonts/fraunces-500.woff2",
 "assets/fonts/fraunces-700.woff2",
 "assets/fonts/fraunces-800.woff2",
 "assets/fonts/inter-400.woff2",
 "assets/fonts/inter-600.woff2",
 "assets/fonts/jost-300.woff2",
 "assets/fonts/jost-400.woff2",
 "assets/fonts/jost-500.woff2",
 "assets/fonts/lora-400.woff2",
 "assets/fonts/lora-400i.woff2",
 "assets/fonts/lora-600.woff2",
 "assets/fonts/playfair-display-600.woff2",
 "assets/fonts/playfair-display-600i.woff2",
 "assets/fonts/shippori-mincho-500.woff2",
 "assets/fonts/shippori-mincho-700.woff2",
 "assets/fonts/source-serif-4-400.woff2",
 "assets/fonts/source-serif-4-400i.woff2",
 "assets/fonts/source-serif-4-600.woff2",
 "assets/icones/icone-192.png",
 "assets/icones/icone-512.png",
 "assets/icones/icone-maskable-512.png",
 "data/fiches/auguste-escoffier.json",
 "data/fiches/blanquette-de-veau.json",
 "data/fiches/japon.json",
 "data/fiches/oeuf.json",
 "data/fiches/safran.json",
 "data/fiches/sauce-hollandaise.json",
 "data/recherche.json",
 "data/sommaire.json",
 "data/version.json"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)));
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
