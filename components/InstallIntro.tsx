"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BellRing, Download, EllipsisVertical, Share, SquarePlus } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { ICON } from "@/lib/ui";

const SECONDS = 8;

type Platform = "ios" | "android" | "other";

/** Tarayıcı bilgisi yalnızca istemcide okunur; sunucuda "other" kabul edilir. */
const noop = () => () => {};
function readPlatform(): Platform {
  const ua = navigator.userAgent;
  // iPad'ler kendini Mac olarak tanıtır: dokunmatik Mac = iPad
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}
function readStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Giriş sayfasında 8 saniye görünen tanıtım: logo ve iPhone / Android'de
 * HEREBEE'yi ana ekrana ekleme adımları. "Geç" ile hemen kapanır.
 * Uygulama zaten ana ekrandan açıldıysa hiç gösterilmez.
 */
export default function InstallIntro() {
  const platform = useSyncExternalStore(noop, readPlatform, () => "other" as Platform);
  const standalone = useSyncExternalStore(noop, readStandalone, () => false);
  const [open, setOpen] = useState(true);
  const [left, setLeft] = useState(SECONDS);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open || standalone) return;
    skipRef.current?.focus();
    const started = Date.now();
    const tick = setInterval(() => {
      const remain = SECONDS - Math.floor((Date.now() - started) / 1000);
      if (remain <= 0) {
        clearInterval(tick);
        setOpen(false);
      } else setLeft(remain);
    }, 250);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(tick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, standalone]);

  if (!open || standalone) return null;

  const ios = (
    <Guide
      key="ios"
      title="iPhone"
      browser="Safari ile"
      mine={platform === "ios"}
      steps={[
        <>
          Bu sayfayı <b>Safari</b>&apos;de aç.
        </>,
        <>
          Alttaki <b>Paylaş</b> <Share size={16} {...ICON} className="inline -mt-1" /> düğmesine dokun.
        </>,
        <>
          <b>Ana Ekrana Ekle</b> <SquarePlus size={16} {...ICON} className="inline -mt-1" /> seçeneğine, sonra{" "}
          <b>Ekle</b>&apos;ye dokun.
        </>,
        <>Ana ekrandaki HEREBEE&apos;den aç, bildirimlere izin ver.</>,
      ]}
    />
  );
  const android = (
    <Guide
      key="android"
      title="Android"
      browser="Chrome ile"
      mine={platform === "android"}
      steps={[
        <>
          Bu sayfayı <b>Chrome</b>&apos;da aç.
        </>,
        <>
          Sağ üstteki <b>menüye</b> <EllipsisVertical size={16} {...ICON} className="inline -mt-1" /> dokun.
        </>,
        <>
          <b>Uygulamayı yükle</b> <Download size={16} {...ICON} className="inline -mt-1" /> ya da <b>Ana ekrana ekle</b>
          &apos;yi seç.
        </>,
        <>Ana ekrandaki HEREBEE&apos;den aç, bildirimlere izin ver.</>,
      ]}
    />
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
      className="hero fixed inset-0 z-50 overflow-y-auto animate-rise"
    >
      {/* Geri sayım çubuğu */}
      <div className="fixed inset-x-0 top-0 h-1 bg-white/10">
        <div className="intro-bar h-full bg-honey-400" style={{ animationDuration: `${SECONDS}s` }} />
      </div>

      <div className="mx-auto flex min-h-full max-w-md flex-col px-5 pb-8 pt-5">
        <div className="flex items-center justify-end gap-3">
          <span className="text-sm text-white/60" aria-live="polite">
            {left} sn
          </span>
          <button
            ref={skipRef}
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-400"
          >
            Geç
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <LogoMark size={84} className="animate-bee-float drop-shadow-lg" />
          <p className="mt-3 font-display text-2xl font-extrabold tracking-[0.04em]">HEREBEE</p>
          <h1 id="intro-title" className="mt-4 font-display text-[22px] font-bold leading-tight">
            Ana ekrana ekle, bildirimleri kaçırma
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-white/70">
            <BellRing size={16} {...ICON} className="shrink-0 text-honey-400" />
            “Derse gittin mi?” bildirimi için uygulama ana ekranda olmalı.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3">{platform === "android" ? [android, ios] : [ios, android]}</div>
      </div>
    </div>
  );
}

function Guide({
  title,
  browser,
  mine,
  steps,
}: {
  title: string;
  browser: string;
  mine: boolean;
  steps: React.ReactNode[];
}) {
  return (
    <section
      className={`rounded-2xl p-4 ${mine ? "bg-white text-night" : "bg-white/[0.06] text-white ring-1 ring-white/10"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold">
          {title} <span className={`text-sm font-medium ${mine ? "text-night/60" : "text-white/60"}`}>· {browser}</span>
        </h2>
        {mine && (
          <span className="rounded-full bg-honey-400 px-2.5 py-0.5 text-xs font-bold text-night">Senin telefonun</span>
        )}
      </div>
      <ol className="mt-3 flex flex-col gap-2">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 text-[15px] leading-snug">
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                mine ? "bg-bee-600 text-white" : "bg-white/15 text-white"
              }`}
            >
              {i + 1}
            </span>
            <span className={mine ? "text-night" : "text-white/85"}>{s}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
