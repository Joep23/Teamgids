// Maakt de gids bruikbaar zonder internet (bijvoorbeeld in de sporthal).
// Er wordt altijd eerst de nieuwste versie van internet gehaald; alleen als dat
// niet lukt, komt de laatst bewaarde kopie. Een aangepaste tekst is dus meteen
// zichtbaar en je hoeft hier nooit een versienummer te veranderen.

const BEWAARPLEK = 'teamgids';
const BESTANDEN = ['./', 'index.html', 'stijl.css', 'inhoud.js', 'producten.js', 'zoek.js', 'app.js', 'icoon.svg', 'manifest.webmanifest'];

self.addEventListener('install', (gebeurtenis) => {
  gebeurtenis.waitUntil(caches.open(BEWAARPLEK).then((c) => c.addAll(BESTANDEN)));
  self.skipWaiting();
});

self.addEventListener('activate', (gebeurtenis) => {
  gebeurtenis.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (gebeurtenis) => {
  const verzoek = gebeurtenis.request;
  if (verzoek.method !== 'GET' || new URL(verzoek.url).origin !== self.location.origin) return;
  gebeurtenis.respondWith(
    // 'no-cache': altijd even bij de website navragen of er een nieuwere versie is (bij een
    // ongewijzigd bestand is dat een kort antwoord), zodat een update niet blijft hangen in de cache.
    fetch(verzoek.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((antwoord) => {
        if (antwoord.ok) {
          const kopie = antwoord.clone();
          caches.open(BEWAARPLEK).then((c) => c.put(verzoek, kopie));
        }
        return antwoord;
      })
      .catch(() => caches.match(verzoek, { ignoreSearch: true }).then((bewaard) => bewaard || caches.match('index.html')))
  );
});
