"use client";

import { useActionState, useState } from "react";
import { saveCourse, type CourseFormState } from "@/app/panel/actions";
import { WEEKDAYS } from "@/lib/time";
import type { Course } from "@/lib/types";

const COLORS = ["#7C3AED", "#FBC02D", "#EC4899", "#0EA5E9", "#10B981", "#F97316", "#6366F1", "#EF4444"];

const input =
  "w-full rounded-2xl border-2 border-bee-100 bg-white px-3 py-2.5 outline-none transition focus:border-bee-500";

type SlotRow = { key: number; weekday: number; start: string; end: string; room: string };

export default function CourseForm({ course, index = 0 }: { course?: Course; index?: number }) {
  const [state, action, pending] = useActionState<CourseFormState, FormData>(saveCourse, {});
  const [color, setColor] = useState(course?.color ?? COLORS[index % COLORS.length]);
  const [rows, setRows] = useState<SlotRow[]>(
    course?.hb_slots.length
      ? course.hb_slots.map((s, i) => ({
          key: i,
          weekday: s.weekday,
          start: s.start_time.slice(0, 5),
          end: s.end_time.slice(0, 5),
          room: s.room ?? "",
        }))
      : [{ key: 0, weekday: 1, start: "09:00", end: "10:50", room: "" }],
  );

  const update = (key: number, patch: Partial<SlotRow>) =>
    setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const addRow = () =>
    setRows((r) => [
      ...r,
      { ...(r[r.length - 1] ?? { weekday: 1, start: "09:00", end: "10:50", room: "" }), key: Date.now() },
    ]);
  const removeRow = (key: number) => setRows((r) => r.filter((row) => row.key !== key));

  return (
    <form action={action} className="space-y-6">
      {course && <input type="hidden" name="id" value={course.id} />}

      <div className="grid gap-4 rounded-blob bg-white p-5 shadow-sm sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-sm font-bold text-bee-800">Ders adı *</span>
          <input name="name" required defaultValue={course?.name} placeholder="Örn. Veri Tabanı Yönetimi" className={input} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-bold text-bee-800">Ders kodu</span>
          <input name="code" defaultValue={course?.code ?? ""} placeholder="Örn. YBS301" className={input} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-bold text-bee-800">Devamsızlık sınırı (ders sayısı) *</span>
          <input
            name="absence_limit"
            type="number"
            min={0}
            max={200}
            required
            defaultValue={course?.absence_limit ?? 4}
            className={input}
          />
          <span className="mt-1 block text-xs text-foreground/60">
            En fazla kaç kez gelmeyebilirsin? İpucu: haftada 1 kez olan 14 haftalık derste %30 sınır ≈ 4.
          </span>
        </label>
        <div className="sm:col-span-2">
          <span className="mb-2 block text-sm font-bold text-bee-800">Renk</span>
          <input type="hidden" name="color" value={color} />
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Renk ${c}`}
                onClick={() => setColor(c)}
                className={`h-9 w-9 rounded-full border-4 transition ${
                  color === c ? "scale-110 border-foreground" : "border-white shadow"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-blob bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-bee-800">Ders saatleri</h2>
          <button
            type="button"
            onClick={addRow}
            className="rounded-full bg-bee-50 px-4 py-2 text-sm font-bold text-bee-700 hover:bg-bee-100"
          >
            + Saat ekle
          </button>
        </div>
        <p className="text-sm text-foreground/60">
          Ders haftada birden fazla günse her biri için ayrı satır ekle, Bee.
        </p>

        <ul className="mt-4 space-y-3">
          {rows.map((row, i) => (
            <li key={row.key} className="grid grid-cols-2 gap-2 rounded-2xl bg-bee-50/60 p-3 sm:grid-cols-[1.3fr_1fr_1fr_1.3fr_auto] sm:items-end">
              <label className="col-span-2 block sm:col-span-1">
                <span className="mb-1 block text-xs font-bold text-bee-800">Gün</span>
                <select
                  name="slot_day"
                  value={row.weekday}
                  onChange={(e) => update(row.key, { weekday: Number(e.target.value) })}
                  className={input}
                >
                  {WEEKDAYS.map((d, idx) => (
                    <option key={d} value={idx + 1}>{d}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-bee-800">Başlangıç</span>
                <input type="time" name="slot_start" required value={row.start} onChange={(e) => update(row.key, { start: e.target.value })} className={input} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-bee-800">Bitiş</span>
                <input type="time" name="slot_end" required value={row.end} onChange={(e) => update(row.key, { end: e.target.value })} className={input} />
              </label>
              <label className="col-span-2 block sm:col-span-1">
                <span className="mb-1 block text-xs font-bold text-bee-800">Derslik</span>
                <input name="slot_room" value={row.room} placeholder="Örn. B-204" onChange={(e) => update(row.key, { room: e.target.value })} className={input} />
              </label>
              <button
                type="button"
                onClick={() => removeRow(row.key)}
                disabled={rows.length === 1}
                aria-label={`${i + 1}. saati sil`}
                className="col-span-2 rounded-2xl px-3 py-2.5 text-sm font-bold text-miss hover:bg-miss/10 disabled:opacity-30 sm:col-span-1"
              >
                Sil
              </button>
            </li>
          ))}
        </ul>
      </div>

      {state.error && (
        <p className="rounded-2xl bg-miss/10 px-4 py-3 font-semibold text-miss">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-bee-600 py-3 font-display text-lg font-semibold text-white shadow-[0_4px_0_#5B21B6] hover:bg-bee-700 disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {pending ? "Bzzz, kaydediliyor..." : course ? "Değişiklikleri kaydet" : "Dersi ekle"}
      </button>
    </form>
  );
}
