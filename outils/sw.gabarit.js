// Service worker de L'Encyclopédie — fichier GÉNÉRÉ par outils/construire.py, ne pas modifier.
// Il garde une copie de tout le manuel dans le téléphone pour qu'il marche sans internet.
const VERSION = "__VERSION__";
const CACHE = "encyclopedie-" + VERSION;
const FICHIERS = __FICHIERS__;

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
