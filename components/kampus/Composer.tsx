"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CircleX } from "lucide-react";
import { createPost, type ComposeState } from "@/app/panel/kampus/actions";
import { ICON, stripEmoji } from "@/lib/ui";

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
  const area = useRef<HTMLTextAreaElement>(null);
  const len = [...text].length;
  const left = MAX - len;

  // Başarılı gönderiden sonra kutuyu boşalt
  const [lastOk, setLastOk] = useState<number | undefined>(undefined);
  if (state.ok && state.ok !== lastOk) {
    setLastOk(state.ok);
    setText("");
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
          <div className="mt-2 flex items-center justify-end gap-3 border-t border-line pt-3">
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
