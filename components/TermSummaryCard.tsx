"use client";

import { useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { percentDative, type TermSummary } from "@/lib/term-summary";
import { ICON } from "@/lib/ui";

// Paylaşılabilir dönem özeti. Görsel tarayıcıda çizilir (sunucuya bir şey gönderilmez); kullanıcı adı içermez.

const W = 1080;
const H = 1350;
const C = {
  purple: "#6D45D9",
  deep: "#4E2FB0",
  honey: "#FFC943",
  ink: "#211D2B",
  white: "#FFFFFF",
};

function fontOf(el: HTMLElement | null, fallback: string) {
  return (el && getComputedStyle(el).fontFamily) || fallback;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Uzun metni genişliğe sığana kadar küçültür */
function fit(ctx: CanvasRenderingContext2D, text: string, family: string, weight: number, size: number, maxW: number) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > maxW && s > 20) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

async function drawCard(s: TermSummary, display: string, body: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  await document.fonts?.ready;

  // Arka plan
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, C.purple);
  g.addColorStop(1, C.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Petek deseni (çok hafif)
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 3;
  for (let row = 0; row < 12; row++)
    for (let col = 0; col < 9; col++) {
      const cx = col * 140 + (row % 2 ? 70 : 0);
      const cy = row * 122;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        ctx.lineTo(cx + 62 * Math.cos(a), cy + 62 * Math.sin(a));
      }
      ctx.closePath();
      ctx.stroke();
    }

  const pad = 84;
  // Üst: marka + dönem
  ctx.fillStyle = C.white;
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 44px ${display}`;
  ctx.fillText("HEREBEE", pad, 128);
  const term = s.final ? s.termLabel : `${s.termLabel} · şu ana kadar`;
  ctx.font = `700 28px ${body}`;
  const tw = ctx.measureText(term).width + 48;
  ctx.fillStyle = C.honey;
  roundRect(ctx, W - pad - tw, 84, tw, 58, 29);
  ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.fillText(term, W - pad - tw + 24, 123);

  // Maskot
  const img = new Image();
  img.src = "/brand/herebee-maskot-1024.png";
  await img.decode().catch(() => {});
  if (img.naturalWidth) ctx.drawImage(img, W - pad - 270, 160, 270, 270);

  // Ana cümle
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = `600 50px ${body}`;
  ctx.fillText("Bu dönem", pad, 270);
  ctx.fillText("derslerin", pad, 336);
  ctx.fillStyle = C.honey;
  const big = percentDative(s.rate);
  fit(ctx, big, display, 800, 190, W - pad * 2);
  ctx.fillText(big, pad - 6, 560);
  ctx.fillStyle = C.white;
  ctx.font = `800 76px ${display}`;
  ctx.fillText("gittin.", pad, 660);

  // Unvan kartı
  ctx.fillStyle = C.white;
  roundRect(ctx, pad, 730, W - pad * 2, 190, 36);
  ctx.fill();
  ctx.fillStyle = C.purple;
  ctx.font = `700 26px ${body}`;
  ctx.fillText("DÖNEM UNVANIN", pad + 44, 788);
  ctx.fillStyle = C.ink;
  fit(ctx, s.title, display, 800, 58, W - pad * 2 - 88);
  ctx.fillText(s.title, pad + 44, 856);
  ctx.fillStyle = "#6B6676";
  fit(ctx, s.line, body, 500, 30, W - pad * 2 - 88);
  ctx.fillText(s.line, pad + 44, 898);

  // Sayılar
  const boxes = [
    { v: String(s.attended), l: "gittiğin ders" },
    { v: String(s.missed), l: "devamsızlık" },
    { v: String(s.courseCount), l: "farklı ders" },
  ];
  const gap = 24;
  const bw = (W - pad * 2 - gap * 2) / 3;
  boxes.forEach((b, i) => {
    const x = pad + i * (bw + gap);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(ctx, x, 950, bw, 150, 28);
    ctx.fill();
    ctx.fillStyle = C.white;
    ctx.font = `800 64px ${display}`;
    ctx.fillText(b.v, x + 32, 1032);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = `500 26px ${body}`;
    ctx.fillText(b.l, x + 32, 1074);
  });

  // En sadık ders
  if (s.best) {
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = `500 28px ${body}`;
    ctx.fillText("En sadık olduğun ders", pad, 1158);
    ctx.fillStyle = C.white;
    const t = `${s.best.name} · %${s.best.rate}`;
    fit(ctx, t, body, 700, 34, W - pad * 2);
    ctx.fillText(t, pad, 1202);
  }

  // Alt bilgi
  ctx.fillStyle = C.honey;
  ctx.font = `800 30px ${display}`;
  ctx.fillText("Show Up. Bee Awesome.", pad, H - 70);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `600 28px ${body}`;
  const url = "herebee.vercel.app";
  ctx.fillText(url, W - pad - ctx.measureText(url).width, H - 70);

  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Görsel oluşturulamadı"))), "image/png"),
  );
}

export default function TermSummaryCard({ summary }: { summary: TermSummary }) {
  const titleRef = useRef<HTMLParagraphElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function make() {
    return drawCard(summary, fontOf(titleRef.current, "sans-serif"), fontOf(bodyRef.current, "sans-serif"));
  }

  async function share() {
    setBusy(true);
    setMsg(null);
    try {
      const blob = await make();
      const file = new File([blob], "herebee-donem-ozeti.png", {
        type: "image/png",
      });
      const text = `Bu dönem derslerin ${percentDative(summary.rate)} gittim. Unvanım: ${summary.title}. herebee.vercel.app`;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
      } else {
        download(blob);
        setMsg("Bu tarayıcı doğrudan paylaşamıyor; görseli indirdik, istediğin yerde paylaşabilirsin.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMsg("Görsel hazırlanamadı. Bir kez daha dene.");
    } finally {
      setBusy(false);
    }
  }

  function download(blob: Blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "herebee-donem-ozeti.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      download(await make());
    } catch {
      setMsg("Görsel hazırlanamadı. Bir kez daha dene.");
    } finally {
      setBusy(false);
    }
  }

  const s = summary;
  return (
    <section id="ozet" className="card card-raised scroll-mt-24 overflow-hidden">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#6D45D9] to-[#4E2FB0] p-6 text-white sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[14px] font-bold text-white/80">
            {s.termLabel} · {s.final ? "dönem özeti" : "şu ana kadar"}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/herebee-maskot-1024.png" alt="" className="-mt-2 -mr-2 size-20 sm:size-24" />
        </div>
        <p ref={bodyRef} className="-mt-6 text-lg text-white/85 sm:-mt-8">
          Bu dönem derslerin
        </p>
        <p ref={titleRef} className="font-display text-6xl leading-none font-bold text-honey-400 sm:text-7xl">
          {percentDative(s.rate)}
        </p>
        <p className="mt-1 font-display text-2xl font-bold">gittin.</p>
        <div className="mt-5 rounded-2xl bg-white p-4 text-[#211D2B] shadow-[0_12px_28px_-14px_rgb(20_8_60_/_0.6)]">
          <p className="text-[13px] font-bold text-[#6D45D9]">Dönem unvanın</p>
          <p className="font-display text-xl font-bold">{s.title}</p>
          <p className="text-sm text-[#6B6676]">{s.line}</p>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            [s.attended, "gittiğin ders"],
            [s.missed, "devamsızlık"],
            [s.courseCount, "farklı ders"],
          ].map(([v, l]) => (
            <div key={String(l)} className="rounded-xl bg-white/12 p-3">
              <p className="font-display text-2xl font-bold tabular-nums">{v}</p>
              <p className="text-xs text-white/75">{l}</p>
            </div>
          ))}
        </div>
        {s.best && (
          <p className="mt-3 text-sm text-white/80">
            En sadık olduğun ders: <b className="text-white">{s.best.name}</b> · %{s.best.rate}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm text-muted">Görselde kullanıcı adın yok. Hikâyende ya da grupta paylaşabilirsin.</p>
        <div className="flex gap-2">
          <button onClick={share} disabled={busy} className="btn btn-primary">
            <Share2 size={16} {...ICON} />
            Paylaş
          </button>
          <button onClick={save} disabled={busy} className="btn btn-secondary" aria-label="Görseli indir">
            <Download size={16} {...ICON} />
            İndir
          </button>
        </div>
      </div>
      {msg && <p className="px-5 pb-5 text-sm text-muted sm:px-6">{msg}</p>}
    </section>
  );
}
