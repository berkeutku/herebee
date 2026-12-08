"use client";

import { useEffect, useState } from "react";
import {
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
} from "@/app/panel/push-actions";

type Status = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function getRegistration() {
  return navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

export default function PushToggle() {
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    (async () => {
      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as unknown as { standalone?: boolean }).standalone === true;

      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setStatus(isIOS && !standalone ? "ios-install" : "unsupported");
        return;
      }
      if (isIOS && !standalone) {
        setStatus("ios-install");
        return;
      }
      if (Notification.permission === "denied") {
        setStatus("denied");
        return;
      }
      const reg = await getRegistration();
      const sub = await reg.pushManager.getSubscription();
      setStatus(sub ? "on" : "off");
    })().catch(() => setStatus("unsupported"));
  }, []);

  async function enable() {
    setBusy(true);
    setMsg(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await getRegistration();
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID),
        }));
      const r = await savePushSubscription(sub.toJSON(), navigator.userAgent);
      if (r.error) {
        setMsg({ ok: false, text: r.error });
        return;
      }
      setStatus("on");
      setMsg({ ok: true, text: "Bildirimler açık, Bee! Bir deneme bildirimi at istersen." });
    } catch (e) {
      setMsg({ ok: false, text: "Açılamadı: " + (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMsg(null);
    try {
      const reg = await getRegistration();
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("off");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setMsg(null);
    try {
      const reg = await getRegistration();
      const sub = await reg.pushManager.getSubscription();
      if (!sub) {
        setStatus("off");
        return;
      }
      const r = await sendTestPush(sub.endpoint);
      setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: "Gönderildi! Birkaç saniyeye telefonunda. 📲" });
    } finally {
      setBusy(false);
    }
  }

  if (status === "loading") return null;

  return (
    <section className="rounded-blob border-2 border-honey-200 bg-honey-50 p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-bee-800">
            🔔 Ders bildirimleri {status === "on" && <span className="text-ok">açık</span>}
          </h2>
          <p className="text-sm text-foreground/70">
            {status === "on" &&
              "Ders öncesi dürteriz, ders başlayınca “Bee, derse gittin mi?” diye sorarız. Ayarlar Profil'de."}
            {status === "off" &&
              "Bildirimleri aç Bee, ders saatinde seni biz dürtelim. Yoklamayı kaçırma derdi biter."}
            {status === "denied" &&
              "Bee, bildirimleri engellemişsin. Tarayıcı ayarlarından bu site için bildirime izin ver, sonra sayfayı yenile."}
            {status === "ios-install" &&
              "iPhone'da bildirim için HEREBEE'yi ana ekrana eklemelisin: Safari'de Paylaş → Ana Ekrana Ekle, sonra uygulamayı oradan aç."}
            {status === "unsupported" && "Bu tarayıcı bildirimleri desteklemiyor. Chrome, Edge veya Safari kullan."}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {status === "off" && (
            <button
              onClick={enable}
              disabled={busy}
              className="rounded-full bg-bee-600 px-5 py-2.5 font-bold text-white shadow-[0_3px_0_#5B21B6] hover:bg-bee-700 disabled:opacity-60"
            >
              {busy ? "Bzzz..." : "Bildirimleri aç 🔔"}
            </button>
          )}
          {status === "on" && (
            <>
              <button
                onClick={test}
                disabled={busy}
                className="rounded-full bg-honey-400 px-4 py-2 text-sm font-bold shadow-[0_3px_0_#D48806] disabled:opacity-60"
              >
                Deneme bildirimi at
              </button>
              <button
                onClick={disable}
                disabled={busy}
                className="rounded-full border-2 border-foreground/15 px-4 py-2 text-sm font-bold text-foreground/60 hover:bg-white disabled:opacity-60"
              >
                Kapat
              </button>
            </>
          )}
        </div>
      </div>
      {msg && (
        <p className={`mt-3 text-sm font-semibold ${msg.ok ? "text-ok" : "text-miss"}`}>{msg.text}</p>
      )}
    </section>
  );
}
