"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, QrCode, Share2, UserPlus } from "lucide-react";
import { ICON } from "@/lib/ui";

const noop = () => () => {};

/** Profil ve Bugün ekranındaki "Bölüm arkadaşını çağır" kartı: paylaş, kopyala, karekod. */
export default function InviteCard({ url, qrSvg, count }: { url: string; qrSvg: string; count: number }) {
  // Paylaşım menüsü (telefonlarda var) sadece tarayıcıda bilinir; sunucuda düğme gizli başlar
  const canShare = useSyncExternalStore(
    noop,
    () => typeof navigator.share === "function",
    () => false,
  );
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const text = "Devamsızlığımı HEREBEE ile takip ediyorum. Sen de gel, bölümün hazır geliyor:";

  async function share() {
    try {
      await navigator.share({ title: "HEREBEE", text, url });
    } catch {
      // Kullanıcı paylaşımı kapattı; bir şey yapmaya gerek yok
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Eski tarayıcı: geçici bir kutudan kopyala
      const t = document.createElement("textarea");
      t.value = url;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section id="davet" className="card scroll-mt-24 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-honey-100 text-honey-700">
          <UserPlus size={18} {...ICON} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="h-card">Bölüm arkadaşını çağır</h2>
          <p className="mt-1 text-sm text-muted">
            Bağlantınla gelenin okulu ve bölümü hazır gelir; sınıfın programını tek dokunuşla alır.
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">
            {count > 0 ? `Senin davetinle gelen: ${count} kişi` : "Henüz kimse gelmedi. İlk arıyı sen getir, Bee."}
          </p>
        </div>
      </div>

      <p className="mt-4 truncate rounded-[12px] bg-surface-2 px-3 py-2.5 font-mono text-[13px] text-ink" title={url}>
        {url.replace(/^https?:\/\//, "")}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
        {canShare && (
          <button type="button" onClick={share} className="btn btn-primary col-span-2 sm:col-span-1">
            <Share2 size={16} {...ICON} />
            Paylaş
          </button>
        )}
        <button type="button" onClick={copy} className="btn btn-secondary" aria-live="polite">
          {copied ? <Check size={16} {...ICON} /> : <Copy size={16} {...ICON} />}
          {copied ? "Kopyalandı" : "Kopyala"}
        </button>
        <button
          type="button"
          onClick={() => setShowQr((v) => !v)}
          className="btn btn-secondary"
          aria-expanded={showQr}
          aria-controls="davet-karekod"
        >
          <QrCode size={16} {...ICON} />
          {showQr ? "Karekodu gizle" : "Karekod"}
        </button>
      </div>

      {showQr && (
        <figure id="davet-karekod" className="mt-4 flex flex-col items-center">
          <div
            className="w-full max-w-[240px] rounded-[18px] bg-white p-3 ring-1 ring-line [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
            role="img"
            aria-label="Davet bağlantının karekodu"
            // Karekod sunucuda bizim tarafımızdan üretilir; dışarıdan gelen bir içerik değildir.
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <figcaption className="mt-2 text-center text-xs text-muted">
            Arkadaşın telefonunun kamerasıyla okutsun, kayıt sayfası açılır.
          </figcaption>
        </figure>
      )}
    </section>
  );
}
