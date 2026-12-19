/* BS HÙNG PWA service worker
 * Chỉ cache vỏ ứng dụng và tài nguyên tĩnh cùng nguồn.
 * Không cache API, hồ sơ bệnh nhân, phiên đăng nhập hoặc dữ liệu Supabase.
 */
const CACHE_NAME = "bs-hung-pwa-shell-v204";
const APP_BASE = new URL("./", self.registration.scope);
const SHELL_FILES = [
  "./",
  "./index.html",
  "./postpartum.html",
  "./tro-ly-ai.html",
  "./style.css",
  "./postpartum.css",
  "./postpartum-nav.css",
  "./patient-orders.css",
  "./pwa.css",
  "./pwa.js",
  "./app-centiles-fix.js",
  "./specialty-tracking-admin.js",
  "./patient-orders.js",
  "./postpartum.js",
  "./tro-ly-ai.js",
  "./clinic-logo-bs-hung.jpg",
  "./pregnancy-hero.webp",
  "./portal-reference.webp",
  "./icons/app-icon-192.svg",
  "./icons/app-icon-512.svg"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const urls = SHELL_FILES.map(path => new URL(path, APP_BASE).href);
    await cache.addAll(urls);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("bs-hung-pwa-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.href.startsWith(APP_BASE.href)) return;

  // Navigation: ưu tiên bản mới từ mạng, chỉ dùng HTML đã cache khi ngoại tuyến.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const path = url.pathname;
          if (path.endsWith("/index.html") || path.endsWith("/postpartum.html") || path.endsWith("/tro-ly-ai.html") || path === APP_BASE.pathname) {
            await cache.put(request, response.clone());
          }
        }
        return response;
      } catch (error) {
        return (await cache.match(request, {ignoreSearch:true}))
          || (await cache.match(new URL("./index.html", APP_BASE).href))
          || Response.error();
      }
    })());
    return;
  }

  // Cache-first cho tài nguyên tĩnh cùng nguồn; không đụng tới API hoặc dữ liệu người bệnh.
  const isStatic = /\.(?:css|js|svg|png|jpg|jpeg|webp|woff2?)$/i.test(url.pathname);
  if (!isStatic) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    // JavaScript must be network-first: query-string version bumps alone are
    // insufficient when Cache.match(ignoreSearch:true) is used on iOS Safari.
    if (/\.js$/i.test(url.pathname)) {
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response && response.ok && response.type === "basic") {
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return (await cache.match(request, {ignoreSearch:true})) || Response.error();
      }
    }
    const cached = await cache.match(request, {ignoreSearch:true});
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") await cache.put(request, response.clone());
      return response;
    } catch (error) {
      return Response.error();
    }
  })());
});


// Web Push: show the OS notification even when the installed PWA is closed.
// The server-side sender is configured separately; never put VAPID private keys here.
self.addEventListener("push", event => {
  event.waitUntil((async () => {
    let payload = {};
    try { payload = event.data ? event.data.json() : {}; } catch (_) {}
    const title = String(payload.title || "Phòng khám BS Lê Nam Hùng");
    const options = {
      body: String(payload.body || "Bạn có thông báo mới."),
      icon: new URL("./clinic-logo-bs-hung.jpg", APP_BASE).href,
      badge: new URL("./clinic-logo-bs-hung.jpg", APP_BASE).href,
      tag: String(payload.tag || payload.event_key || "bs-hung-notification"),
      data: { url: String(payload.url || "./index.html"), unread_count: Number(payload.unread_count || 0) }
    };
    await self.registration.showNotification(title, options);
    if (self.navigator && "setAppBadge" in self.navigator && Number.isFinite(options.data.unread_count)) {
      if (options.data.unread_count > 0) await self.navigator.setAppBadge(options.data.unread_count);
      else if ("clearAppBadge" in self.navigator) await self.navigator.clearAppBadge();
    }
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "./index.html", APP_BASE).href;
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url.startsWith(APP_BASE.href) && "focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(target);
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
