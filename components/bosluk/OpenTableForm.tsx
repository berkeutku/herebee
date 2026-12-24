"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { openTable } from "@/app/panel/bosluk/actions";
import { ACTIVITIES, PLACES } from "@/lib/gaps";
import { showToast } from "../Toast";
import ActivityIcon from "./ActivityIcon";

const chip = (on: boolean) =>
  `inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-bee-400 ${
    on ? "bg-bee-600 text-white" : "bg-surface-2 text-muted hover:text-ink"
  }`;

/** Masa aç: ne yapılacak, nerede, kaç kişi */
export default function OpenTableForm({ gapFrom }: { gapFrom: number }) {
  const router = useRouter();
  const [activity, setActivity] = useState<string>("kahve");
  const [place, setPlace] = useState<string>(PLACES[0]);
  const [seats, setSeats] = useState(4);
  const [pending, start] = useTransition();

  const group = <V extends string | number>(
    legend: string,
    name: string,
    options: { id: V; label: string }[],
    value: V,
    set: (v: V) => void,
    icons = false,
  ) => (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.id} className={chip(value === o.id)}>
            <input type="radio" name={name} checked={value === o.id} onChange={() => set(o.id)} className="sr-only" />
            {icons && <ActivityIcon id={String(o.id)} size={16} />}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <form
      className="card card-pad space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await openTable({ gapFrom, activity, place, seats });
          showToast(
            r.error
              ? { title: r.error, tone: "miss" }
              : { title: "Masan açıldı", body: "Biri oturunca haber veririm.", tone: "ok" },
          );
          router.refresh();
        });
      }}
    >
      <h2 className="h-card">Masa aç</h2>
      {group(
        "Ne yapıyoruz?",
        "activity",
        ACTIVITIES.map((a) => ({ id: a.id as string, label: a.label })),
        activity,
        setActivity,
        true,
      )}
      {group(
        "Nerede?",
        "place",
        PLACES.map((p) => ({ id: p as string, label: p })),
        place,
        setPlace,
      )}
      {group(
        "Seninle birlikte kaç kişi?",
        "seats",
        [2, 3, 4].map((n) => ({ id: n, label: `${n} kişi` })),
        seats,
        setSeats,
      )}
      <button disabled={pending} className="btn btn-primary btn-lg w-full sm:w-auto">
        {pending ? "Açılıyor..." : "Masayı aç"}
      </button>
    </form>
  );
}
