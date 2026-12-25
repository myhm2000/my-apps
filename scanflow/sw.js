/* Service Worker einer App von „Meine Apps“ (Vorlage; scripts/build.mjs setzt VERSION, CACHE_PRAEFIX und DATEIEN ein).
   - Zwischenspeicher je App und Umgebung („ma.<app>.“ bzw. „ma-test2.<app>.“). Beim Aktivieren
     werden nur ältere Fassungen DIESER App und Umgebung gelöscht – nie Zwischenspeicher anderer
     Apps oder Seiten unter derselben Adresse (z. B. GymTracker 2.0).
   - Startet die App auch ohne Internet (Seiten und Programmdateien aus dem Zwischenspeicher).
   - Anfragen an den Hub (andere Adresse) werden NICHT abgefangen und nie zwischengespeichert.
   - Eine neue Version wartet, bis die App sie mit „Jetzt aktualisieren“ aktiviert. */
const VERSION = '734782a8dbcf';
const PRAEFIX = 'ma.scanflow.';
const CACHE = PRAEFIX + VERSION;
/** Alle Dateien dieser Version; der Build trägt sie ein. So startet die App schon nach dem ersten Besuch offline. */
const DATEIEN = ["./","./assets/index-BJj9BdDm.css","./assets/index-xjSY_Qv9.js","./assets/jsQR-CNucIKGB.js","./assets/lesen-6.1.2/LIZENZEN.txt","./assets/lesen-6.1.2/deutsch.gz","./assets/lesen-6.1.2/kern.js","./assets/lesen-6.1.2/kern.wasm","./assets/lesen.worker-Dlx6tj4W.js","./assets/pdf-4.10.38/LIZENZEN.txt","./assets/pdf-4.10.38/pdf.mjs","./assets/pdf-4.10.38/pdf.worker.mjs","./assets/worker-BcZfAICA.js","./icon-180.png","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PRAEFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.typ === 'AKTIVIEREN') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;
  // Programmdateien mit Prüfsumme im Namen ändern sich nie: zuerst aus dem Zwischenspeicher.
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) {
          const kopie = res.clone();
          caches.open(CACHE).then((c) => c.put(req, kopie));
        }
        return res;
      })),
    );
    return;
  }
  // Seiten: zuerst aus dem Netz (für Aktualisierungen), ohne Internet aus dem Zwischenspeicher.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const kopie = res.clone();
          caches.open(CACHE).then((c) => c.put(req, kopie));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))),
  );
});
