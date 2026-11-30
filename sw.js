/* 夢100リスト v2 — 機内モードでも開くための仕組み。
 * 夢の記録は localStorage にあり、ここでは扱わない。
 * 片付けるのは「yume100-v2-」で始まる自分の箱だけ（同じサイトの前の版の箱には触らない）。 */
const PREFIX = 'yume100-v2-';
const CACHE = PREFIX + 'ad26813a05';
const FILES = ["./","./assets/index-CXwbhh74.js","./assets/index-D9KOgPX4.css","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./icons/icon.svg","./manifest.webmanifest"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => {
        // 前の版の部品もしばらく残す（古い画面が開いたままでも真っ白にならない）。自分の箱は新しい3つまで
        const mine = keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE);
        return Promise.all(mine.slice(0, Math.max(0, mine.length - 2)).map((k) => caches.delete(k)));
      })
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  if (req.mode === 'navigate') {
    // 画面はネット優先（新しい版を受け取る）→ だめなら端末にしまった版
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); } return res; })
        .catch(() => caches.match('./', { cacheName: CACHE }).then((r) => r || caches.match('./index.html'))),
    );
    return;
  }
  // 部品は端末にしまった版を先に使う（ファイル名に中身の印が入っているので古くならない）
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
