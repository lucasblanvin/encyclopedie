// Service worker de L'Encyclopédie — fichier GÉNÉRÉ par outils/construire.py, ne pas modifier.
// Il garde une copie de tout le manuel dans le téléphone pour qu'il marche sans internet.
// Mises à jour partielles : chaque fichier vient avec l'empreinte de son contenu ; à l'installation
// d'une nouvelle version, un fichier dont l'empreinte n'a pas changé est recopié depuis l'ancienne copie
// au lieu d'être retéléchargé.
const VERSION = "__VERSION__";
const CACHE = "encyclopedie-" + VERSION;
const FICHIERS = __FICHIERS__; // [chemin, empreinte]
const MANIFESTE = "__manifeste__"; // dans chaque copie : { chemin: empreinte }

async function installer() {
  const neuf = await caches.open(CACHE);
  // Retrouver l'ancienne copie la plus récente et son manifeste
  let ancien = null, anciennes = {};
  for (const nom of await caches.keys()) {
    if (nom === CACHE || !nom.startsWith("encyclopedie-")) continue;
    const c = await caches.open(nom);
    const m = await c.match(MANIFESTE);
    if (m) { ancien = c; anciennes = await m.json(); }
  }
  const manifeste = {};
  const aTelecharger = [];
  for (const [chemin, emp] of FICHIERS) {
    manifeste[chemin] = emp;
    const garde = ancien && anciennes[chemin] === emp ? await ancien.match(chemin) : null;
    if (garde) await neuf.put(chemin, garde);
    else aTelecharger.push(chemin);
  }
  // cache: "reload" force le téléchargement des fichiers neufs, sans passer par le cache du navigateur.
  // Par paquets de 20 pour ne pas saturer le réseau du téléphone.
  for (let i = 0; i < aTelecharger.length; i += 20) {
    await neuf.addAll(aTelecharger.slice(i, i + 20).map((u) => new Request(u, { cache: "reload" })));
  }
  await neuf.put(MANIFESTE, new Response(JSON.stringify(manifeste), { headers: { "Content-Type": "application/json" } }));
}

self.addEventListener("install", (e) => e.waitUntil(installer()));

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

// Toucher la notification d'un minuteur : revenir dans l'appli.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => (l.length ? l[0].focus() : self.clients.openWindow("./"))));
});
