"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import BeeMascot, { type BeeMood } from "./BeeMascot";
import { ICON, stripEmoji } from "@/lib/ui";

export type ToastData = { title: string; body?: string; tone?: "ok" | "miss" | "info" };

const EVENT = "herebee-toast";

/** Uygulamanın herhangi bir yerinden kısa bir HEREBEE mesajı göster. */
export function showToast(t: ToastData) {
  window.dispatchEvent(new CustomEvent<ToastData>(EVENT, { detail: t }));
}

// Her mesajı arı verir: iyi haberde sevinçli, sorunda endişeli, bilgide havalı
const TONES: Record<"ok" | "miss" | "info", { mood: BeeMood; cls: string }> = {
  ok: { mood: "happy", cls: "bg-ok-soft" },
  miss: { mood: "worried", cls: "bg-miss-soft" },
  info: { mood: "cool", cls: "bg-bee-50" },
};

/** Panel düzenine bir kez eklenir; gelen mesajları ekranın altında gösterir. */
export function ToastHost() {
  const [toast, setToast] = useState<(ToastData & { id: number }) | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<ToastData>).detail;
      setToast({ ...detail, id: Date.now() });
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 5000);
    };
    window.addEventListener(EVENT, onToast);
    return () => {
      window.removeEventListener(EVENT, onToast);
      clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;
  const tone = TONES[toast.tone ?? "info"];
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="animate-rise fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm lg:right-8 lg:bottom-8 lg:left-auto lg:mx-0"
    >
      <div className="flex items-start gap-3 rounded-card border border-line bg-surface p-4 shadow-lift">
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-full ${tone.cls}`}
          aria-hidden="true"
        >
          <BeeMascot mood={tone.mood} size={38} animated={false} decorative />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[15px] leading-snug font-bold text-ink">{stripEmoji(toast.title)}</p>
          {toast.body && <p className="mt-0.5 text-sm text-muted">{stripEmoji(toast.body)}</p>}
        </div>
        <button
          onClick={() => setToast(null)}
          aria-label="Kapat"
          className="-m-1 rounded-md p-1 text-subtle hover:text-ink"
        >
          <X size={16} {...ICON} />
        </button>
      </div>
    </div>
  );
}
