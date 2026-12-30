// Keeps the page and the latest edition readable offline. BUILD and SHELL are filled in by vite.config.ts.
const BUILD = 'dev';
const SHELL = ['./'];
const APP = `dispatch-app-${BUILD}`;
const NEWS = 'dispatch-news';
const SAVED = 'dispatch-saved'; // filled by the page when a story is saved, and never tidied here
// Hosts differ in the Vary header they send, and a file is the same file either way.
const ANY = { ignoreVary: true };

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dispatch-app-') && k !== APP).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/** The newest edition if the network answers in time, otherwise the last one read. */
async function news(request) {
  const cache = await caches.open(NEWS);
  const fresh = fetch(request).then(async (res) => {
    if (res.ok) { await cache.put(request.url, res.clone()); if (request.url.endsWith('/edition.json')) tidy(cache, res.clone(), request.url); }
    return res;
  });
  const kept = await cache.match(request.url, ANY);
  if (!kept) return fresh;
  fresh.catch(() => {});
  return Promise.race([fresh, new Promise((_, no) => setTimeout(no, 2500))]).catch(() => kept);
}

/** Store this edition's pictures and let go of the last one's. */
async function tidy(cache, res, from) {
  const edition = await res.json(), items = [...edition.items, ...(edition.before?.items ?? [])]; // one that was made ahead brings the one it follows
  const base = new URL('.', from).href;
  const wanted = items.flatMap((i) => [i.picture, ...(i.more ?? [])]).filter(Boolean).map((p) => `${base}${p.path}-800.webp`);
  for (const key of await cache.keys()) if (key.url.endsWith('.webp') && key.url.startsWith(base) && !wanted.some((w) => key.url.startsWith(w.slice(0, -9)))) await cache.delete(key);
  await Promise.all(wanted.map(async (u) => { if (!(await cache.match(u, ANY))) await cache.add(u).catch(() => {}); }));
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/\/(edition|shelf|people|past)\.json$/.test(url.pathname)) return e.respondWith(news(e.request));
  if (/\/(pictures|art)\//.test(url.pathname)) {
    const small = url.href.replace(/-\d+\.webp$/, '-800.webp');
    return e.respondWith((async () => {
      const [news, saved] = await Promise.all([caches.open(NEWS), caches.open(SAVED)]);
      return (await saved.match(url.href, ANY)) ?? (await news.match(url.href, ANY))
        ?? fetch(e.request).then((r) => (r.ok ? r : Promise.reject())).catch(async () => (await news.match(small, ANY)) ?? (await saved.match(small, ANY)) ?? Response.error());
    })());
  }
  if (url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(() => caches.match('./', ANY)));
  e.respondWith(caches.match(e.request, ANY).then((hit) => hit ?? fetch(e.request)));
});
