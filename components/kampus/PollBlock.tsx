"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { votePoll } from "@/app/panel/kampus/actions";
import type { Poll } from "@/lib/kampus";
import { ICON } from "@/lib/ui";
import { showToast } from "../Toast";

/** Anket: oy vermeden önce seçenekler, verince (ya da kendi anketinse) sonuçlar */
export default function PollBlock({
  postId,
  poll,
  voted,
  own,
}: {
  postId: string;
  poll: Poll;
  voted?: number;
  own: boolean;
}) {
  const [mine, setMine] = useState<number | undefined>(voted);
  const [counts, setCounts] = useState(poll.counts);
  const [pending, start] = useTransition();
  const total = counts.reduce((a, b) => a + b, 0);
  const showResults = mine !== undefined || own;

  const vote = (i: number) => {
    setMine(i);
    setCounts(counts.map((c, j) => (j === i ? c + 1 : c)));
    start(async () => {
      const r = await votePoll(postId, i);
      if (r.error) {
        showToast({ title: r.error, tone: "miss" });
        setMine(undefined);
        setCounts(poll.counts);
      } else if (r.counts) setCounts(r.counts);
    });
  };

  return (
    <div className="mt-3 space-y-2" aria-busy={pending}>
      {poll.options.map((o, i) => {
        const pct = total ? Math.round((counts[i] / total) * 100) : 0;
        return showResults ? (
          <div key={i} className="relative overflow-hidden rounded-[12px] bg-surface-2">
            <div
              className={`absolute inset-y-0 left-0 rounded-[12px] transition-[width] duration-500 ${mine === i ? "bg-honey-300/70" : "bg-bee-100 dark:bg-bee-500/25"}`}
              style={{ width: `${pct}%` }}
            />
            <div className="relative flex h-10 items-center justify-between gap-3 px-3.5 text-[14px]">
              <span className="flex min-w-0 items-center gap-1.5 font-semibold text-ink">
                <span className="truncate">{o}</span>
                {mine === i && <Check size={15} {...ICON} className="shrink-0 text-honey-700" />}
              </span>
              <span className="shrink-0 font-bold text-ink tabular-nums">%{pct}</span>
            </div>
          </div>
        ) : (
          <button
            key={i}
            type="button"
            onClick={() => vote(i)}
            disabled={pending}
            className="flex h-10 w-full items-center rounded-[12px] px-3.5 text-left text-[14px] font-semibold text-bee-700 ring-[1.5px] ring-bee-300 transition-colors hover:bg-bee-50 dark:text-bee-700"
          >
            {o}
          </button>
        );
      })}
      <p className="text-[12px] text-subtle">
        {total} oy{!showResults && " · oy verince sonuçları görürsün"}
      </p>
    </div>
  );
}
