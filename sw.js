const CACHE_NAME = 'trend-menu-v2';

// تخزين الملفات الأساسية نسبياً لتجنب مشاكل الروابط على GitHub Pages
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './fonts/cairo.woff2',
  './fonts/oswald.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// مرحلة التثبيت - حفظ الملفات في الكاش
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('Caching essential assets');
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// مرحلة التنشيط - حذف الكاش القديم إن وجد
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            console.log('Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// استراتيجية جلب البيانات: الكاش أولاً، ثم الشبكة (Cache First, Fallback to Network)
self.addEventListener('fetch', event => {
  // نقوم فقط بمعالجة طلبات GET المحلية لضمان عدم حدوث مشاكل مع بروتوكولات خارجية مثل chrome-extension
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then(networkResponse => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }
        // نسخ الاستجابة ووضعها بالكاش للمرات القادمة ديناميكياً
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, responseToCache);
        });
        return networkResponse;
      }).catch(() => {
        // في حال فشل الاتصال تماماً وكان الطلب لصفحة رئيسية
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});