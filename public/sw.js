// HEREBEE service worker: bildirimleri gösterir ve buton cevaplarını gönderir.

// Çevrimdışı destek:
// - Panel sayfaları önce internetten alınır; alınamazsa son görülen hali gösterilir.
// - O da yoksa /offline.html ("Bee, internet gitti") açılır.
// - Uygulama dosyaları (/_next/static) adları değişmediği için önbellekten verilir.
// Kurtarma kodu sayfası güvenlik için hiç saklanmaz; çıkış yapınca saklanan sayfalar silinir.
const PAGES = "hb-pages-v1";
const ASSETS = "hb-assets-v1";
const SHELL = ["/offline.html", "/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(ASSETS)
      .then((c) => c.addAll(SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("hb-") && k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const cacheablePage = (url) => url.pathname.startsWith("/panel") && !url.pathname.startsWith("/panel/kurtarma");

async function handleNavigation(request) {
  const url = new URL(request.url);
  try {
    const res = await fetch(request);
    const final = new URL(res.url || request.url);
    // Oturum kapandıysa (giriş sayfasına yönlendirildiyse) bu telefonda saklanan panel sayfalarını sil
    if (res.redirected && (final.pathname === "/" || final.pathname === "/giris")) {
      await caches.delete(PAGES);
    } else if (res.ok && cacheablePage(url) && final.pathname === url.pathname) {
      const copy = res.clone();
      caches.open(PAGES).then((c) => c.put(url.pathname, copy)).catch(() => {});
    }
    return res;
  } catch {
    const cached = cacheablePage(url) ? await caches.match(url.pathname, { cacheName: PAGES }) : null;
    if (cached) return cached;
    return (await caches.match("/offline.html")) || new Response("Bağlantı yok", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}

async function handleAsset(request) {
  const cached = await caches.match(request, { cacheName: ASSETS });
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) {
    const copy = res.clone();
    caches.open(ASSETS).then((c) => c.put(request, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
  } else if (url.pathname.startsWith("/_next/static/") || /\.(?:png|svg|woff2)$/.test(url.pathname)) {
    event.respondWith(handleAsset(request));
  }
});

// Çıkış yapılınca sayfa bu mesajı gönderir
self.addEventListener("message", (event) => {
  if (event.data === "hb-clear-pages") event.waitUntil(caches.delete(PAGES));
});

self.addEventListener("push", (event) => {
  let msg = { title: "HEREBEE", body: "" };
  try {
    msg = event.data ? event.data.json() : msg;
  } catch {
    msg.body = event.data ? event.data.text() : "";
  }

  const options = {
    body: msg.body,
    icon: "/icon-192.png",
    badge: "/badge-96.png",
    tag: msg.tag,
    renotify: true,
    requireInteraction: Boolean(msg.token),
    vibrate: [120, 60, 120],
    data: { url: msg.url || "/panel", token: msg.token || null },
    actions: msg.token
      ? [
          { action: "attended", title: "Evet, gittim ✓" },
          { action: "missed", title: "Hayır ✗" },
        ]
      : [],
  };

  event.waitUntil(self.registration.showNotification(msg.title, options));
});

async function openApp(url) {
  const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of all) {
    if (new URL(client.url).origin === self.location.origin) {
      await client.focus();
      if ("navigate" in client) await client.navigate(url);
      return;
    }
  }
  await self.clients.openWindow(url);
}

self.addEventListener("notificationclick", (event) => {
  const { url, token } = event.notification.data || {};
  const action = event.action;
  event.notification.close();

  if (token && (action === "attended" || action === "missed")) {
    event.waitUntil(
      fetch("/api/yanit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, status: action }),
      })
        .then(async (res) => {
          if (!res.ok) throw new Error("cevap kaydedilemedi");
          const reply = await res.json().catch(() => ({}));
          const fallback =
            action === "attended"
              ? { title: "Bee, katılım kaydedildi. 🍯", body: "Bir ders daha cepte." }
              : { title: "Bee, devamsızlık kaydedildi.", body: "Kalan hakkını HEREBEE'den takip et." };
          return self.registration.showNotification(reply.title || fallback.title, {
            body: reply.body || fallback.body,
            icon: "/icon-192.png",
            badge: "/badge-96.png",
            tag: "herebee-onay",
          });
        })
        .catch(() => openApp(url || "/panel")),
    );
    return;
  }

  event.waitUntil(openApp(url || "/panel"));
});
