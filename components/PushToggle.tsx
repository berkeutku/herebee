"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Send, Settings2, Smartphone } from "lucide-react";
import BeeMascot from "./BeeMascot";
import { ICON } from "@/lib/ui";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/app/panel/push-actions";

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

export default function PushToggle({ reminders }: { reminders?: { label: string; on: boolean }[] }) {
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
      setMsg({
        ok: true,
        text: "Bildirimler açık. İstersen bir deneme gönder.",
      });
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
      setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: "Gönderildi. Birkaç saniye içinde gelir." });
    } finally {
      setBusy(false);
    }
  }

  if (status === "loading") {
    return <div className="card card-pad h-[188px] animate-pulse bg-surface" aria-hidden="true" />;
  }

  const head = {
    on: {
      Icon: BellRing,
      tone: "bg-ok text-white",
      title: "Bildirimler açık",
      text: "Ders öncesi hatırlatırız, ders başlayınca yoklamanı sorarız.",
    },
    off: {
      Icon: Bell,
      tone: "bg-honey-400 text-[#2a1d05]",
      title: "Bildirimleri aç",
      text: "Ders saatinde tek dokunuşla “gittim” de. Hatırlatmayı HEREBEE yapsın.",
    },
    denied: {
      Icon: BellOff,
      tone: "bg-miss text-white",
      title: "Bildirimler engelli",
      text: "Tarayıcı ayarlarından bu site için bildirime izin ver, sonra sayfayı yenile.",
    },
    "ios-install": {
      Icon: Smartphone,
      tone: "bg-honey-400 text-[#2a1d05]",
      title: "Önce ana ekrana ekle",
      text: "iPhone'da bildirim için Safari'de Paylaş > Ana Ekrana Ekle'ye dokun, HEREBEE'yi oradan aç.",
    },
    unsupported: {
      Icon: BellOff,
      tone: "bg-surface text-muted",
      title: "Bu tarayıcı desteklemiyor",
      text: "Bildirimler için Chrome, Edge veya Safari kullan.",
    },
  }[status];

  const MOOD = {
    on: "happy",
    off: "sleepy",
    denied: "worried",
    "ios-install": "cool",
    unsupported: "worried",
  } as const;

  return (
    <section className={`card card-pad ${status === "off" || status === "ios-install" ? "card-raised" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="relative shrink-0">
          <BeeMascot mood={MOOD[status]} size={56} animated={false} />
          <span
            className={`absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-surface ${head.tone}`}
          >
            <head.Icon size={12} {...ICON} />
          </span>
        </span>
        <div className="min-w-0">
          <h2 className="h-card">{head.title}</h2>
          <p className="mt-0.5 text-sm text-muted">{head.text}</p>
        </div>
      </div>

      {status === "on" && reminders && reminders.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          {reminders.map((r) => (
            <li key={r.label} className="flex items-center justify-between gap-3">
              <span className="text-muted">{r.label}</span>
              <span className={`badge ${r.on ? "badge-primary" : "badge-neutral"}`}>{r.on ? "Açık" : "Kapalı"}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {status === "off" && (
          <button onClick={enable} disabled={busy} className="btn btn-primary w-full sm:w-auto">
            <Bell size={16} {...ICON} />
            {busy ? "Açılıyor..." : "Bildirimleri aç"}
          </button>
        )}
        {status === "on" && (
          <>
            <button onClick={test} disabled={busy} className="btn btn-secondary btn-sm">
              <Send size={14} {...ICON} />
              Deneme gönder
            </button>
            <Link href="/panel/profil#bildirimler" className="btn btn-ghost btn-sm">
              <Settings2 size={14} {...ICON} />
              Ayarlar
            </Link>
            <button onClick={disable} disabled={busy} className="btn btn-ghost btn-sm">
              Kapat
            </button>
          </>
        )}
      </div>
      {msg && <p className={`mt-3 text-sm font-medium ${msg.ok ? "text-ok" : "text-miss"}`}>{msg.text}</p>}
    </section>
  );
}
