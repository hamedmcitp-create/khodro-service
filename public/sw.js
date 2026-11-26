// ==========================================================================
// Service Worker — کش فایل‌ها برای کار آفلاین
//
// Service Worker = اسکریپتی که مرورگر در پس‌زمینه اجرا می‌کند. این فایل
// فایل‌های اصلی اپ (HTML، CSS، JS، فونت) را در حافظه کش ذخیره می‌کند تا
// وقتی اینترنت قطع است، اپ همچنان باز و قابل استفاده باشد.
//
// استراتژی:
//   - فایل‌های ایستا (CSS، JS، فونت) را کش می‌کنیم و اول از کش می‌خوانیم.
//   - درخواست‌های API و navigation را به شبکه می‌فرستیم و در صورت شکست، از کش.
// ==========================================================================

const CACHE_NAME = "khodro-service-v1";
// basePath را از self.location استخراج می‌کنیم تا در GitHub Pages هم کار کند
// (مثلاً اگر SW در /khodro-service/sw.js باشد، BASE_PATH می‌شود /khodro-service)
const SW_PATH = self.location.pathname.replace(/\/sw\.js$/, "");
const PRECACHE_URLS = [
  `${SW_PATH}/`,
  `${SW_PATH}/manifest.json`,
  `${SW_PATH}/icon-192.png`,
  `${SW_PATH}/icon-512.png`,
  "https://cdn.jsdelivr.net/fontsource/fonts/vazirmatn:variable/full.css",
];

// نصب — کش پیش‌فرض فایل‌های اصلی
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // اگر یک فایل پیدا نشد، کل نصب fail نشود
      return Promise.allSettled(
        PRECACHE_URLS.map((url) => cache.add(url).catch(() => {}))
      );
    })
  );
  self.skipWaiting();
});

// فعال‌سازی — کش‌های قدیمی را پاک می‌کند
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// FETCH — استراتژی Cache-First برای فایل‌های ایستا، Network-First برای بقیه
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // فقط GET را مدیریت کن
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // درخواست‌های cross-origin (مثل CDN فونت) — Cache-First
  if (url.origin !== self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          // اگر موفق بود، در کش ذخیره کن
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        }).catch(() => cached);
      })
    );
    return;
  }

  // درخواست‌های navigation (HTML) — Network-First با fallback به کش
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("/")))
    );
    return;
  }

  // بقیه (CSS، JS، تصاویر) — Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
