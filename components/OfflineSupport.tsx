"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { WifiOff } from "lucide-react";
import { ICON } from "@/lib/ui";

/**
 * Service worker'ı her sayfada kaydeder (çevrimdışı açılış için) ve internet yokken küçük bir uyarı gösterir.
 * Giriş yapılmamış sayfalarda (çıkış sonrası) telefonda saklanan panel sayfalarını sildirir.
 */
export default function OfflineSupport() {
  const path = usePathname();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // Bu sayfalar yalnızca oturum kapalıyken görünür (açıksa panele yönlendirilir)
    if (path === "/" || path === "/giris" || path === "/kayit") {
      navigator.serviceWorker.ready.then((r) => r.active?.postMessage("hb-clear-pages")).catch(() => {});
    }
  }, [path]);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    addEventListener("online", update);
    addEventListener("offline", update);
    return () => {
      removeEventListener("online", update);
      removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-50 mx-auto flex w-fit max-w-[92vw] items-center gap-2 rounded-full bg-night px-4 py-2 text-[13px] font-medium text-white shadow-lg lg:bottom-6"
    >
      <WifiOff size={15} {...ICON} />
      İnternet yok Bee. Son açtığın hali görüyorsun.
    </div>
  );
}
