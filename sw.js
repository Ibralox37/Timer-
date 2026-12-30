/* Timer Challenge - Service Worker
   Macht das Spiel offline spielbar und installierbar.
   Konten/Rangliste brauchen weiterhin Internet. */

const CACHE = "timer-challenge-v8";

const DATEIEN = [
  "./",
  "./index.html",
  "./vorix-logo-hell.png",
  "./vorix-favicon.png",
  "./icon-192.png",
  "./icon-512.png",
  /* Genau die feste Datei, die index.html mit Fingerabdruck laedt.
     Neue Supabase-Version in index.html = hier mitaendern. */
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(DATEIEN))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  /* Nur eigene alte Speicher loeschen (Name beginnt mit
     "timer-challenge-"). Vorix Spotter liegt unter derselben
     Adresse - dessen Speicher ("vorix-spotter-...") bleiben. */
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k.startsWith("timer-challenge-") && k !== CACHE).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;

  /* Server-Anfragen (Konten, Rangliste) nie aus dem Cache */
  if (url.includes(".supabase.co")) return;
  if (event.request.method !== "GET") return;

  /* Spielseite: erst Netz (damit Updates ankommen), sonst Cache */
  if (event.request.mode === "navigate" || url.endsWith("index.html")) {
    event.respondWith(
      fetch(event.request)
        .then((antwort) => {
          const kopie = antwort.clone();
          caches.open(CACHE).then((c) => c.put(event.request, kopie));
          return antwort;
        })
        .catch(() => caches.match(event.request).then((t) => t || caches.match("./index.html")))
    );
    return;
  }

  /* Bilder & Co: erst Cache, sonst Netz */
  event.respondWith(
    caches.match(event.request).then(
      (treffer) =>
        treffer ||
        fetch(event.request).then((antwort) => {
          const kopie = antwort.clone();
          caches.open(CACHE).then((c) => c.put(event.request, kopie));
          return antwort;
        })
    )
  );
});
