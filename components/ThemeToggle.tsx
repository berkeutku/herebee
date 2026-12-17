"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { isDarkNow, readChoice, setChoice, subscribeTheme, type ThemeChoice } from "@/lib/theme";
import { ICON } from "@/lib/ui";

const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Gündüz", Icon: Sun },
  { value: "dark", label: "Gece", Icon: Moon },
  { value: "system", label: "Telefona göre", Icon: Monitor },
];

/** Profil sayfası: Gündüz / Gece / Telefona göre seçimi */
export function ThemeSection() {
  const choice = useSyncExternalStore(subscribeTheme, readChoice, () => "system" as ThemeChoice);
  return (
    <section className="card card-pad">
      <h2 className="h-card">Görünüm</h2>
      <p className="mt-1 text-sm text-muted">
        Gece teması karanlıkta gözünü yormaz. “Telefona göre” seçilirse telefonun ayarını izler.
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tema">
        {OPTIONS.map(({ value, label, Icon }) => {
          const on = choice === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setChoice(value)}
              className={`flex flex-col items-center gap-1.5 rounded-[16px] px-2 py-3 text-[13px] font-semibold transition ${
                on
                  ? "bg-bee-50 text-bee-700 ring-2 ring-bee-500"
                  : "bg-surface-2 text-muted hover:text-ink"
              }`}
            >
              <Icon size={20} {...ICON} />
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Üst çubuk için tek dokunuşla gece / gündüz geçişi */
export function ThemeButton({ className = "" }: { className?: string }) {
  const dark = useSyncExternalStore(subscribeTheme, isDarkNow, () => false);
  return (
    <button
      type="button"
      onClick={() => setChoice(dark ? "light" : "dark")}
      aria-label={dark ? "Gündüz temasına geç" : "Gece temasına geç"}
      title={dark ? "Gündüz teması" : "Gece teması"}
      className={`flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-tint/[0.06] hover:text-ink ${className}`}
    >
      {dark ? <Sun size={18} {...ICON} /> : <Moon size={18} {...ICON} />}
    </button>
  );
}
