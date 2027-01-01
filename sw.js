/* 무료 계산기(MoneyArchiveLab) — 홈 화면 설치용 최소 서비스워커
   · 네트워크 우선: 항상 최신 페이지를 먼저 받고, 끊겼을 때만 캐시로 연다.
   · 입력값·계산 결과는 어디에도 저장하지 않는다(캐시는 페이지만).
*/
const CACHE = 'moneytools-v1-i1212b-u1227a-x0101a';
const CORE = ['./', './index.html', './manifest.json', './icons/icon-192.png',
  './icons/icon-512.png', './icons/apple-touch-icon-180.png', './icon-install.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) =>
    Promise.allSettled(CORE.map((u) => c.add(new Request(u, { cache: 'reload' }))))
  ).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k.indexOf("moneytools-") === 0 && k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html'))));
    return;
  }
  e.respondWith(fetch(req).then((res) => {
    if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req)));
});

/* 🔄 새 버전 즉시 반영 (2026-12-15a) — 페이지의 「업데이트 받기」가 SKIP_WAITING 을 보내면
   대기 상태를 건너뛰고 바로 활성화한다. (아이콘은 그대로, 화면만 새 버전으로) */
self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
