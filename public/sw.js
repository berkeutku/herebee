// HEREBEE service worker: bildirimleri gösterir ve buton cevaplarını gönderir.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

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
