"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import { ICON } from "@/lib/ui";

/**
 * Gönderideki fotoğraf: akışta küçük hali (veri kotası az harcansın), dokununca büyük hali tam ekranda açılır.
 */
export default function PhotoView({
  thumb,
  full,
  w,
  h,
  owner,
}: {
  thumb: string;
  full: string;
  w: number | null;
  h: number | null;
  owner: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ratio = w && h ? w / h : 4 / 3;
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="mt-2 block w-full overflow-hidden rounded-2xl border border-line bg-surface-2 focus-visible:outline-2 focus-visible:outline-bee-400"
        style={{ aspectRatio: String(Math.max(0.75, Math.min(ratio, 1.9))) }}
        aria-label={`@${owner} kullanıcısının fotoğrafını büyüt`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      </button>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/85"
        aria-label={`@${owner} kullanıcısının fotoğrafı`}
      >
        <div className="relative grid h-dvh w-screen place-items-center p-3" onClick={() => dialog.current?.close()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={full}
            alt={`@${owner} kullanıcısının paylaştığı fotoğraf`}
            loading="lazy"
            className="max-h-full max-w-full rounded-lg object-contain"
          />
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Kapat"
            className="absolute top-[max(12px,env(safe-area-inset-top))] right-3 grid size-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X size={20} {...ICON} />
          </button>
        </div>
      </dialog>
    </>
  );
}
