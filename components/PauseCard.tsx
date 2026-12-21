"use client";

import { useActionState, useState } from "react";
import { CalendarRange, Coffee, Play } from "lucide-react";
import { setPause, stopPause, type ProfileState } from "@/app/panel/profil/actions";
import { ICON } from "@/lib/ui";

/** "Derslere ara ver" kartı: profilde her zaman, Bugün ekranında final mevsiminde ve ara sürerken. */
export default function PauseCard({
  active,
  today,
  maxDate,
  termEve,
  termEveLabel,
  activeLabel,
  suggest = false,
}: {
  active: { until: string } | null;
  today: string;
  maxDate: string;
  termEve: string;
  termEveLabel: string;
  activeLabel: string | null;
  /** Bugün ekranında öneri olarak gösteriliyor */
  suggest?: boolean;
}) {
  const [state, start, pending] = useActionState<ProfileState, FormData>(setPause, {});
  const [stopState, stop, stopping] = useActionState<ProfileState>(stopPause, {});
  const [pick, setPick] = useState(false);
  const message = stopState.ok || stopState.error ? stopState : state;

  if (active) {
    return (
      <section id="ara" className="card scroll-mt-24 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-honey-100 text-honey-700">
            <Coffee size={18} {...ICON} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="h-card">Derslere ara verdin</h2>
            <p className="mt-1 text-sm text-muted">
              <b className="text-ink">{activeLabel}</b> sonuna kadar “Derse gittin mi?” sorulmaz, bu günler devamsızlığa
              yazılmaz. Sınav ve ödev hatırlatmaları açık.
            </p>
          </div>
        </div>
        <form action={stop} className="mt-4">
          <button className="btn btn-secondary w-full sm:w-auto" disabled={stopping}>
            <Play size={16} {...ICON} />
            {stopping ? "Açılıyor…" : "Dersler başladı, arayı bitir"}
          </button>
        </form>
        {message.ok && <p className="alert alert-ok mt-3">{message.ok}</p>}
        {message.error && <p className="alert alert-miss mt-3">{message.error}</p>}
      </section>
    );
  }

  return (
    <section id="ara" className="card scroll-mt-24 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-bee-50 text-bee-600 dark:text-bee-700">
          <CalendarRange size={18} {...ICON} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="h-card">{suggest ? "Finaller geliyor, derslere ara ver" : "Derslere ara ver"}</h2>
          <p className="mt-1 text-sm text-muted">
            Final haftası ya da dönem arası: ders bildirimleri susar, o günler devamsızlığa yazılmaz. Sınav
            hatırlatmaları gitmeye devam eder.
          </p>
        </div>
      </div>
      <form action={start} className="mt-4">
        <div className="grid gap-2 sm:flex sm:flex-wrap">
          <button name="mode" value="2w" className="btn btn-secondary" disabled={pending}>
            2 hafta
          </button>
          <button name="mode" value="term" className="btn btn-secondary" disabled={pending}>
            Yeni döneme kadar ({termEveLabel})
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setPick((v) => !v)}
            aria-expanded={pick}
            aria-controls="ara-tarih"
          >
            Tarih seç
          </button>
        </div>
        {pick && (
          <div id="ara-tarih" className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="flex-1">
              <span className="label">Ara şu güne kadar (dahil)</span>
              <input
                type="date"
                name="until"
                className="input"
                min={today}
                max={maxDate}
                defaultValue={termEve}
                required
              />
            </label>
            <button name="mode" value="date" className="btn btn-primary" disabled={pending}>
              Ara ver
            </button>
          </div>
        )}
      </form>
      {message.ok && <p className="alert alert-ok mt-3">{message.ok}</p>}
      {message.error && <p className="alert alert-miss mt-3">{message.error}</p>}
    </section>
  );
}
