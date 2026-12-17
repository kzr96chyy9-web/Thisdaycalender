/* フライトカレンダー: オフライン用キャッシュ。アプリの内容を更新したときは CACHE の番号を上げてください。 */
var CACHE = 'konohi-calendar-v32';
var ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      /* 地図データ用の保存(konohi-calendar-map…)は、アプリの更新で消さない */
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf('konohi-calendar-map') !== 0; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  /* 画像の文字読み取り用(Tesseract.js と日本語データ)は、一度取得したら端末に保存して次回から使う。アプリの更新では消さない */
  if (u.origin !== self.location.origin) {
    if (/tesseract|tessdata|projectnaptha/.test(u.href)) {
      e.respondWith(caches.open('konohi-calendar-map-ocr').then(function (c) {
        return c.match(req).then(function (hit) {
          return hit || fetch(req).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; });
        });
      }));
    }
    return;
  }
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (r) { return r || caches.match('index.html'); });
    })
  );
});
