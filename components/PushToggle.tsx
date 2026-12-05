"use client";

import { useEffect, useState } from "react";

type Status = "loading" | "unsupported" | "denied" | "off" | "on";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function saveToServer(sub: PushSubscription) {
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sub.toJSON()),
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(
      "Sunucuya kaydedilemedi (" + res.status + "): " + (j.error ?? "bilinmeyen hata")
    );
  }
}

export default function PushToggle() {
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function check() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setStatus("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setStatus("denied");
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        setStatus("on");
        try {
          // Tarayıcıda abonelik varsa sunucuda da olduğundan emin ol
          await saveToServer(sub);
        } catch (e) {
          setMessage(e instanceof Error ? e.message : "Abonelik sunucuya kaydedilemedi");
        }
      } else {
        setStatus("off");
      }
    }
    check();
  }, []);

  async function enable() {
    setBusy(true);
    setMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        setBusy(false);
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
        });
      }

      await saveToServer(sub);

      setStatus("on");
      setMessage("Bildirimler açıldı! Aşağıdaki düğmeyle test edebilirsin.");
    } catch (e) {
      setMessage("Bildirim açılamadı: " + (e instanceof Error ? e.message : "bilinmeyen hata"));
    }
    setBusy(false);
  }

  async function disable() {
    setBusy(true);
    setMessage("");
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setStatus("off");
      setMessage("Bildirimler bu cihazda kapatıldı.");
    } catch (e) {
      setMessage("Kapatılamadı: " + (e instanceof Error ? e.message : "bilinmeyen hata"));
    }
    setBusy(false);
  }

  async function sendTest() {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const json = await res.json();
      setMessage(json.message ?? "");
    } catch {
      setMessage("Test gönderilemedi.");
    }
    setBusy(false);
  }

  const btn = "rounded-full px-5 py-2 text-sm font-bold transition disabled:opacity-50";

  return (
    <div className="rounded-3xl bg-cream p-6 shadow-sm">
      <h2 className="font-heading text-xl font-semibold text-navy">Telefon / bilgisayar bildirimleri</h2>

      {status === "loading" && <p className="mt-2 text-sm text-navy/60">Kontrol ediliyor...</p>}

      {status === "unsupported" && (
        <p className="mt-2 text-sm text-navy/70">
          Bu tarayıcı push bildirimlerini desteklemiyor. Chrome, Edge veya Firefox dene. iPhone&apos;da önce
          uygulamayı ana ekrana eklemen gerekir.
        </p>
      )}

      {status === "denied" && (
        <p className="mt-2 text-sm text-navy/70">
          Tarayıcıda bu site için bildirimler engellenmiş. Adres çubuğundaki kilit simgesine tıklayıp
          Bildirimler iznini &quot;İzin ver&quot; yap ve sayfayı yenile.
        </p>
      )}

      {status === "off" && (
        <div className="mt-3">
          <p className="mb-3 text-sm text-navy/70">
            Ders saatlerinde seni uyarabilmem için bu cihazda bildirimleri açmalısın.
          </p>
          <button onClick={enable} disabled={busy} className={btn + " bg-buzz text-white hover:brightness-110"}>
            {busy ? "Bir saniye..." : "Bildirimleri aç"}
          </button>
        </div>
      )}

      {status === "on" && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-success/20 px-3 py-1 text-sm font-bold text-green-700">
            Bu cihazda açık ✓
          </span>
          <button onClick={sendTest} disabled={busy} className={btn + " bg-honey text-navy hover:scale-105"}>
            Test bildirimi gönder
          </button>
          <button onClick={disable} disabled={busy} className={btn + " text-navy/60 underline"}>
            Kapat
          </button>
        </div>
      )}

      {message && <p className="mt-3 text-sm font-bold text-buzz">{message}</p>}
    </div>
  );
}