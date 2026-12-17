"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { EllipsisVertical, Flag, Heart, MessageCircle, Pin, PinOff, Trash2 } from "lucide-react";
import { deletePost, modPin, reportPost, toggleLike } from "@/app/panel/kampus/actions";
import { ICON } from "@/lib/ui";
import { showToast } from "../Toast";

const REASONS = [
  { value: "hakaret", label: "Hakaret, taciz ya da nefret" },
  { value: "kisisel", label: "Birinin kişisel bilgisi" },
  { value: "spam", label: "Spam ya da reklam" },
  { value: "diger", label: "Başka bir sorun" },
];

/** Gönderinin altındaki yanıt, beğeni ve "daha fazla" menüsü */
export default function PostActions({
  id,
  liked,
  likeCount,
  replyCount,
  replyHref,
  canDelete,
  canReport,
  pinned = false,
  canPin = false,
}: {
  id: string;
  liked: boolean;
  likeCount: number;
  replyCount: number;
  /** Yanıtlarda (ya da açık gönderide) yanıt bağlantısı gösterilmez */
  replyHref?: string;
  canDelete: boolean;
  canReport: boolean;
  pinned?: boolean;
  /** Moderatör: akışın üstüne sabitle */
  canPin?: boolean;
}) {
  const router = useRouter();
  const [like, setLike] = useState({ on: liked, n: likeCount });
  const [pop, setPop] = useState(0);
  const [menu, setMenu] = useState<"" | "menu" | "report">("");
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  // Menü dışına dokununca kapanır
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setMenu("");
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menu]);

  const onLike = () => {
    const next = { on: !like.on, n: like.n + (like.on ? -1 : 1) };
    setLike(next);
    if (next.on) setPop((p) => p + 1);
    if ("vibrate" in navigator) navigator.vibrate?.(8);
    start(async () => {
      const r = await toggleLike(id);
      if (r) setLike({ on: r.liked, n: r.count });
      else setLike(like);
    });
  };

  const onReport = (reason: string) =>
    start(async () => {
      const r = await reportPost(id, reason);
      setMenu("");
      if (r.error) showToast({ title: r.error, tone: "miss" });
      else {
        showToast({ title: "Şikâyetin alındı", body: "Teşekkürler Bee. Moderatör inceleyecek.", tone: "ok" });
        router.refresh();
      }
    });

  const onDelete = () => {
    if (!window.confirm("Bu gönderi silinsin mi? Geri alınamaz.")) return;
    start(async () => {
      const r = await deletePost(id);
      setMenu("");
      if (r.error) showToast({ title: r.error, tone: "miss" });
      else {
        showToast({ title: "Gönderi silindi", tone: "info" });
        router.refresh();
      }
    });
  };

  const onPin = () =>
    start(async () => {
      const r = await modPin(id, !pinned);
      setMenu("");
      if (r.error) showToast({ title: r.error, tone: "miss" });
      else {
        showToast({ title: pinned ? "Sabitleme kaldırıldı" : "Gönderi akışın üstüne sabitlendi", tone: "ok" });
        router.refresh();
      }
    });

  const actionBtn =
    "inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold tabular-nums transition-colors";

  return (
    <div className="-ml-2.5 flex items-center gap-1" ref={box}>
      {replyHref ? (
        <Link
          href={replyHref}
          className={`${actionBtn} text-muted hover:bg-bee-50 hover:text-bee-600`}
          aria-label="Yanıtla"
        >
          <MessageCircle size={18} {...ICON} />
          {replyCount > 0 && replyCount}
        </Link>
      ) : null}
      <button
        type="button"
        onClick={onLike}
        aria-pressed={like.on}
        aria-label={like.on ? "Beğeniyi geri al" : "Beğen"}
        className={`${actionBtn} ${like.on ? "text-[#e0457b]" : "text-muted hover:bg-[#e0457b]/10 hover:text-[#e0457b]"}`}
      >
        <Heart
          key={pop}
          size={18}
          {...ICON}
          fill={like.on ? "currentColor" : "none"}
          className={pop && like.on ? "bee-pop" : undefined}
        />
        {like.n > 0 && like.n}
      </button>

      {(canDelete || canReport || canPin) && (
        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setMenu(menu ? "" : "menu")}
            aria-label="Diğer seçenekler"
            aria-expanded={!!menu}
            className={`${actionBtn} text-subtle hover:bg-tint/[0.06] hover:text-ink`}
          >
            <EllipsisVertical size={18} {...ICON} />
          </button>
          {menu && (
            <div className="absolute right-0 bottom-full z-30 mb-1 w-64 overflow-hidden rounded-[18px] bg-surface p-1.5 shadow-[var(--hb-shadow-lift)] ring-1 ring-line animate-fade-in">
              {menu === "menu" ? (
                <>
                  {canReport && (
                    <button
                      type="button"
                      onClick={() => setMenu("report")}
                      className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[14px] font-semibold text-ink hover:bg-surface-2"
                    >
                      <Flag size={16} {...ICON} className="text-muted" />
                      Şikâyet et
                    </button>
                  )}
                  {canPin && (
                    <button
                      type="button"
                      onClick={onPin}
                      disabled={pending}
                      className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[14px] font-semibold text-ink hover:bg-surface-2"
                    >
                      {pinned ? (
                        <PinOff size={16} {...ICON} className="text-muted" />
                      ) : (
                        <Pin size={16} {...ICON} className="text-muted" />
                      )}
                      {pinned ? "Sabitlemeyi kaldır" : "Akışın üstüne sabitle"}
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={onDelete}
                      disabled={pending}
                      className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[14px] font-semibold text-miss hover:bg-miss-soft"
                    >
                      <Trash2 size={16} {...ICON} />
                      Sil
                    </button>
                  )}
                </>
              ) : (
                <>
                  <p className="px-3 pt-2 pb-1 text-[12px] font-semibold text-muted">Sorun ne?</p>
                  {REASONS.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      disabled={pending}
                      onClick={() => onReport(r.value)}
                      className="block w-full rounded-[12px] px-3 py-2.5 text-left text-[14px] font-medium text-ink hover:bg-surface-2"
                    >
                      {r.label}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
