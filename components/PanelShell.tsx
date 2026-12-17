"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";

// Uygulama hissi veren üç şey:
// 1) Sekmeler arasında yöne göre kayarak geçiş (sağdaki sekmeye giderken içerik sağdan gelir)
// 2) Ana ekrandan açılan uygulamada aşağı çekip yenileme
// 3) Uygulamaya bir süre sonra geri dönünce verileri sessizce tazeleme

const TABS = ["/panel", "/panel/program", "/panel/kampus", "/panel/devamsizlik", "/panel/profil"];
const tabIndex = (p: string) => {
  if (p === "/panel") return 0;
  const i = TABS.findIndex((t, k) => k > 0 && p.startsWith(t));
  return i < 0 ? 0 : i;
};

const PULL_MAX = 110;
const PULL_TRIGGER = 72;

export default function PanelShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();

  // Geçiş yönü: önceki sayfaya göre hesaplanır (render sırasında türetilen durum)
  const [nav, setNav] = useState({ path, anim: "" });
  if (nav.path !== path) {
    const from = tabIndex(nav.path);
    const to = tabIndex(path);
    const sameTab = from === to;
    setNav({ path, anim: sameTab ? "animate-fade-in" : to > from ? "animate-slide-left" : "animate-slide-right" });
  }

  // Aşağı çekip yenileme (yalnızca ana ekrandan açılan uygulamada; tarayıcının kendi yenilemesi zaten var)
  const [pull, setPull] = useState(0);
  const [refreshing, startRefresh] = useTransition();
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);

  // Aktiflik sinyali: uygulama ekrandayken dakikada bir "buradayım" (yalnızca istatistik için)
  useEffect(() => {
    const ping = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/buradayim", { method: "POST", keepalive: true }).catch(() => {});
    };
    ping();
    const t = window.setInterval(ping, 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);

  useEffect(() => {
    const standalone =
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone;
    if (!standalone) return;

    const onStart = (e: TouchEvent) => {
      startY.current = window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const onMove = (e: TouchEvent) => {
      if (startY.current === null) return;
      const d = e.touches[0].clientY - startY.current;
      if (d <= 0 || window.scrollY > 0) {
        if (pullRef.current) setPull((pullRef.current = 0));
        return;
      }
      const v = Math.min(PULL_MAX, d * 0.5);
      pullRef.current = v;
      setPull(v);
    };
    const onEnd = () => {
      if (startY.current === null) return;
      startY.current = null;
      if (pullRef.current >= PULL_TRIGGER) {
        if ("vibrate" in navigator) navigator.vibrate?.(12);
        startRefresh(() => router.refresh());
      }
      setPull((pullRef.current = 0));
    };
    addEventListener("touchstart", onStart, { passive: true });
    addEventListener("touchmove", onMove, { passive: true });
    addEventListener("touchend", onEnd);
    addEventListener("touchcancel", onEnd);
    return () => {
      removeEventListener("touchstart", onStart);
      removeEventListener("touchmove", onMove);
      removeEventListener("touchend", onEnd);
      removeEventListener("touchcancel", onEnd);
    };
  }, [router]);

  // Bir dakikadan uzun arka planda kaldıysa, geri dönünce verileri tazele
  useEffect(() => {
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 60_000) router.refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [router]);

  const shown = refreshing ? PULL_TRIGGER * 0.7 : pull;
  const ready = pull >= PULL_TRIGGER;

  return (
    <>
      {(shown > 0 || refreshing) && (
        <div
          aria-hidden={!refreshing}
          role={refreshing ? "status" : undefined}
          className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+56px)] z-30 flex justify-center lg:top-4"
          style={{ transform: `translateY(${shown - 24}px)`, opacity: Math.min(1, shown / 40) }}
        >
          <span
            className={`grid size-10 place-items-center rounded-full border border-line bg-surface shadow-lift ${
              ready || refreshing ? "text-bee-600" : "text-subtle"
            }`}
          >
            <RefreshCw
              size={18}
              strokeWidth={2.2}
              className={refreshing ? "animate-spin" : ""}
              style={refreshing ? undefined : { transform: `rotate(${pull * 3}deg)` }}
            />
            {refreshing && <span className="sr-only">Yenileniyor</span>}
          </span>
        </div>
      )}
      <div key={path} className={nav.anim}>
        {children}
      </div>
    </>
  );
}
