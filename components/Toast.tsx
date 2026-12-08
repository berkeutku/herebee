"use client";

import { useEffect, useState } from "react";

export type ToastData = { title: string; body?: string; tone?: "ok" | "miss" | "info" };

const EVENT = "herebee-toast";

/** Uygulamanın herhangi bir yerinden kısa bir HEREBEE mesajı göster. */
export function showToast(t: ToastData) {
  window.dispatchEvent(new CustomEvent<ToastData>(EVENT, { detail: t }));
}

const TONES = {
  ok: "border-ok/30 bg-white",
  miss: "border-miss/30 bg-white",
  info: "border-bee-200 bg-white",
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
      timer = setTimeout(() => setToast(null), 4500);
    };
    window.addEventListener(EVENT, onToast);
    return () => {
      window.removeEventListener(EVENT, onToast);
      clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md md:bottom-8"
    >
      <button
        onClick={() => setToast(null)}
        className={`w-full rounded-blob border-2 px-5 py-4 text-left shadow-2xl ${TONES[toast.tone ?? "info"]}`}
      >
        <p className="font-display text-lg font-semibold text-bee-800">{toast.title}</p>
        {toast.body && <p className="mt-0.5 text-sm text-foreground/70">{toast.body}</p>}
      </button>
    </div>
  );
}
