"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ChartBar, CircleX, ImagePlus, Info, Plus, X } from "lucide-react";
import type { PreparedPhoto } from "@/lib/photo-prep";
import { createPost, type ComposeState } from "@/app/panel/kampus/actions";
import { ICON, stripEmoji } from "@/lib/ui";

const TAGS = [
  { id: "soru", label: "Soru" },
  { id: "kayip-esya", label: "Kayıp eşya" },
  { id: "not", label: "Not paylaşımı" },
  { id: "etkinlik", label: "Etkinlik" },
  { id: "ev", label: "Ev / oda" },
  { id: "al-sat", label: "Al-sat" },
];

const MAX = 280;

/** Yazı kutusu: yeni gönderi ya da yanıt. Gönderilince kutu temizlenir. */
export default function Composer({
  initial,
  parentId,
  placeholder = "Kampüste neler oluyor?",
  disabledReason,
  photo: photoRule,
}: {
  initial: string;
  parentId?: string;
  placeholder?: string;
  /** Doluysa kutu kapalıdır ve bu açıklama gösterilir (susturulmuş hesap gibi) */
  disabledReason?: string | null;
  /** Fotoğraf: açık mı, açık değilse neden (yanıtta verilmez) */
  photo?: { ok: true } | { ok: false; reason: string };
}) {
  const [state, action, pending] = useActionState<ComposeState, FormData>(createPost, {});
  const [text, setText] = useState("");
  const [tag, setTag] = useState("");
  const [poll, setPoll] = useState<string[] | null>(null);
  const [photo, setPhoto] = useState<(PreparedPhoto & { preview: string }) | null>(null);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const len = [...text].length;
  const left = MAX - len;

  // Başarılı gönderiden sonra kutuyu boşalt
  const [lastOk, setLastOk] = useState<number | undefined>(undefined);
  if (state.ok && state.ok !== lastOk) {
    setLastOk(state.ok);
    setText("");
    setTag("");
    setPoll(null);
    setPhoto(null);
    setPhotoMsg(null);
  }
  // Önizleme adresini bırak
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.preview);
    },
    [photo],
  );

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoMsg(null);
    setPreparing(true);
    try {
      const { preparePhoto } = await import("@/lib/photo-prep");
      const p = await preparePhoto(file);
      setPhoto({ ...p, preview: URL.createObjectURL(p.thumb) });
    } catch (e) {
      setPhotoMsg((e as Error).message);
    } finally {
      setPreparing(false);
    }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (photo) {
      const ext = photo.type === "image/webp" ? "webp" : "jpg";
      fd.set("photo", photo.full, `foto.${ext}`);
      fd.set("thumb", photo.thumb, `kucuk.${ext}`);
      fd.set("photo_w", String(photo.w));
      fd.set("photo_h", String(photo.h));
    }
    startTransition(() => action(fd));
  }
  // Yazdıkça kutu uzar
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [text]);

  if (disabledReason) {
    return <p className="card px-5 py-4 text-[14px] text-muted">{disabledReason}</p>;
  }

  // Kalan karakter halkası
  const r = 9;
  const c = 2 * Math.PI * r;
  const ratio = Math.min(1, len / MAX);

  return (
    <form onSubmit={submit} className={parentId ? "" : "card p-4 sm:p-5"}>
      {parentId && <input type="hidden" name="parent_id" value={parentId} />}
      <div className="flex gap-3">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-bee-600 font-display text-[15px] font-bold text-white"
          aria-hidden="true"
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <label htmlFor={parentId ? "reply-body" : "post-body"} className="sr-only">
            {parentId ? "Yanıtın" : "Gönderin"}
          </label>
          <textarea
            ref={area}
            id={parentId ? "reply-body" : "post-body"}
            name="body"
            rows={parentId ? 2 : 3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && len > 0 && left >= 0)
                e.currentTarget.form?.requestSubmit();
            }}
            placeholder={photo && !text ? "Fotoğrafa kısa bir açıklama yaz" : placeholder}
            className="block w-full resize-none bg-transparent pt-2 text-[16px] leading-relaxed text-ink outline-none placeholder:text-subtle"
          />
          {photo && (
            <div className="relative mt-2 inline-block max-w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.preview}
                alt="Seçtiğin fotoğrafın önizlemesi"
                width={photo.w}
                height={photo.h}
                className="max-h-72 w-auto max-w-full rounded-2xl border border-line object-contain"
              />
              <button
                type="button"
                onClick={() => setPhoto(null)}
                aria-label="Fotoğrafı kaldır"
                className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-ink/75 text-white hover:bg-ink"
              >
                <X size={16} {...ICON} />
              </button>
            </div>
          )}
          {(photoMsg || preparing) && (
            <p className="mt-2 flex items-start gap-1.5 text-[13px] text-muted" role="status">
              <Info size={15} {...ICON} className="mt-0.5 shrink-0" />
              {preparing ? "Fotoğraf hazırlanıyor, konum bilgisi siliniyor..." : photoMsg}
            </p>
          )}
          <div className="mt-3 flex items-center justify-end gap-3 border-t border-line pt-3">
            {!parentId && (
              <span className="mr-auto flex items-center gap-1">
                {!poll && photoRule && (
                  <>
                    <button
                      type="button"
                      onClick={() => (photoRule.ok ? fileRef.current?.click() : setPhotoMsg(photoRule.reason))}
                      disabled={preparing}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold hover:bg-bee-50 ${
                        photoRule.ok ? "text-bee-600 dark:text-bee-700" : "text-subtle"
                      }`}
                    >
                      <ImagePlus size={17} {...ICON} />
                      Fotoğraf
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      tabIndex={-1}
                      aria-hidden="true"
                      onChange={(e) => {
                        pickPhoto(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </>
                )}
                {!poll && !photo && (
                  <button
                    type="button"
                    onClick={() => setPoll(["", ""])}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-bee-600 hover:bg-bee-50 dark:text-bee-700"
                  >
                    <ChartBar size={17} {...ICON} />
                    Anket
                  </button>
                )}
              </span>
            )}
            {len > 0 && (
              <span className="flex items-center gap-2 text-[13px] font-semibold tabular-nums">
                <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" className="-rotate-90">
                  <circle cx="11" cy="11" r={r} fill="none" stroke="var(--color-line)" strokeWidth="2.5" />
                  <circle
                    cx="11"
                    cy="11"
                    r={r}
                    fill="none"
                    stroke={
                      left < 0 ? "var(--color-miss)" : left <= 20 ? "var(--color-honey-500)" : "var(--color-bee-500)"
                    }
                    strokeWidth="2.5"
                    strokeDasharray={`${c * ratio} ${c}`}
                    strokeLinecap="round"
                  />
                </svg>
                {left <= 20 && <span className={left < 0 ? "text-miss" : "text-honey-700"}>{left}</span>}
              </span>
            )}
            <button
              type="submit"
              disabled={pending || preparing || len === 0 || left < 0}
              className="btn btn-primary btn-sm px-5"
            >
              {pending ? "Gönderiliyor..." : parentId ? "Yanıtla" : "Paylaş"}
            </button>
          </div>
          {poll && (
            <div className="mt-3 space-y-2">
              <input type="hidden" name="poll" value="on" />
              {poll.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    name="poll_option"
                    value={o}
                    maxLength={40}
                    onChange={(e) => setPoll(poll.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={`${i + 1}. seçenek`}
                    aria-label={`${i + 1}. seçenek`}
                    className="input h-10 text-[15px]"
                  />
                  {poll.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setPoll(poll.filter((_, j) => j !== i))}
                      aria-label={`${i + 1}. seçeneği sil`}
                      className="btn btn-ghost btn-sm w-9 shrink-0 px-0"
                    >
                      <X size={16} {...ICON} />
                    </button>
                  )}
                </div>
              ))}
              <div className="flex gap-2">
                {poll.length < 4 && (
                  <button type="button" onClick={() => setPoll([...poll, ""])} className="btn btn-secondary btn-sm">
                    <Plus size={15} {...ICON} />
                    Seçenek ekle
                  </button>
                )}
                <button type="button" onClick={() => setPoll(null)} className="btn btn-ghost btn-sm">
                  Anketi kaldır
                </button>
              </div>
            </div>
          )}
          {!parentId && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              <input type="hidden" name="tag" value={tag} />
              {TAGS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTag(tag === t.id ? "" : t.id)}
                  aria-pressed={tag === t.id}
                  className={`h-7 rounded-full px-2.5 text-[12px] font-semibold transition-colors ${
                    tag === t.id ? "bg-bee-600 text-white" : "bg-surface-2 text-muted hover:text-ink"
                  }`}
                >
                  #{t.label}
                </button>
              ))}
            </div>
          )}
          {state.error && (
            <p className="alert alert-miss mt-3" role="alert">
              <CircleX size={16} {...ICON} className="mt-0.5 shrink-0" />
              {stripEmoji(state.error)}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
