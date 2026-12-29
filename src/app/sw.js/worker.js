/* Service worker: keeps one whole release of the app on the device. route.ts puts VERSION, PAGES and FILES above this. */
const CACHE = "pawnquest-" + VERSION;
const plain = (path) => (path.length > 1 ? path.replace(/\/$/, "") : path);
const kept = new Set([...PAGES, ...FILES].map(plain));

async function keep(path) {
  const cache = await caches.open(CACHE);
  const named = path.startsWith("/_next/static/"); // named after its content, so an older copy is as good
  const response = (named && (await caches.match(path))) || (await fetch(path, { cache: named ? "default" : "reload" }));
  if (!response.ok || response.redirected) throw new Error("Can't keep " + path);
  await cache.put(plain(path), response);
}

// All or nothing: a release with a file missing is refused, and the next visit tries again.
self.addEventListener("install", (event) => event.waitUntil(Promise.all([...PAGES, ...FILES].map(keep))));

// Runs once no tab uses the previous release any more, so a player never has half of each.
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

/** iPhones ask for sound in parts and won't play a whole file sent instead. */
async function part(response, range) {
  const file = await response.blob();
  const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(range) ?? [];
  if (from === undefined || Number(from) >= file.size) return new Response(file, { headers: response.headers });
  const last = Math.min(to === "" ? Infinity : Number(to), file.size - 1);
  return new Response(file.slice(Number(from), last + 1, file.type), {
    status: 206,
    headers: { "Content-Range": `bytes ${from}-${last}/${file.size}`, "Accept-Ranges": "bytes", "Content-Length": String(last - from + 1) },
  });
}

async function answer(request, path, isPage) {
  const cache = await caches.open(CACHE);
  const response = await cache.match(path);
  if (!response) return fetch(request).catch(async (error) => (isPage && (await cache.match("/offline"))) || Promise.reject(error));
  const range = request.headers.get("range");
  return range ? part(response, range) : response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  const isPage = request.mode === "navigate";
  if (url.searchParams.has("_rsc")) {
    // Next's data for a link. Without it Next loads the page itself, which is kept here, so don't wait long for a dead network.
    event.respondWith(fetch(request, { signal: AbortSignal.timeout(2000) }));
  } else if (isPage || kept.has(plain(url.pathname))) event.respondWith(answer(request, plain(url.pathname), isPage));
});
