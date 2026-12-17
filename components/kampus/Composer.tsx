"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ChartBar, CircleX, Plus, X } from "lucide-react";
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
}: {
  initial: string;
  parentId?: string;
  placeholder?: string;
  /** Doluysa kutu kapalıdır ve bu açıklama gösterilir (susturulmuş hesap gibi) */
  disabledReason?: string | null;
}) {
  const [state, action, pending] = useActionState<ComposeState, FormData>(createPost, {});
  const [text, setText] = useState("");
  const [tag, setTag] = useState("");
  const [poll, setPoll] = useState<string[] | null>(null);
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
    <form action={action} className={parentId ? "" : "card p-4 sm:p-5"}>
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
            placeholder={placeholder}
            className="block w-full resize-none bg-transparent pt-2 text-[16px] leading-relaxed text-ink outline-none placeholder:text-subtle"
          />
          <div className="mt-3 flex items-center justify-end gap-3 border-t border-line pt-3">
            {!parentId && !poll && (
              <button
                type="button"
                onClick={() => setPoll(["", ""])}
                className="mr-auto inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-bee-600 hover:bg-bee-50 dark:text-bee-700"
              >
                <ChartBar size={17} {...ICON} />
                Anket
              </button>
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
            <button type="submit" disabled={pending || len === 0 || left < 0} className="btn btn-primary btn-sm px-5">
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
