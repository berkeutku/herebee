"use client";

import { useActionState, useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { ICON } from "@/lib/ui";
import { saveCourse, type CourseFormState } from "@/app/panel/actions";
import { WEEKDAYS } from "@/lib/time";
import type { Course } from "@/lib/types";

const COLORS = ["#6D45D9", "#F5B521", "#E8577E", "#2F80ED", "#1F9D61", "#F2994A", "#5B6CF0", "#D9434B", "#14A3A3", "#8A8395"];

const input = "input";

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

      <section className="card card-pad">
        <h2 className="h-card">Ders bilgileri</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="label">Ders adı</span>
            <input name="name" required defaultValue={course?.name} placeholder="Örn. Veri Tabanı Yönetimi" className={input} />
          </label>
          <label className="block">
            <span className="label">
              Ders kodu <span className="font-normal text-subtle">(isteğe bağlı)</span>
            </span>
            <input name="code" defaultValue={course?.code ?? ""} placeholder="Örn. YBS301" className={input} />
          </label>
          <label className="block">
            <span className="label">Devamsızlık hakkı</span>
            <input
              name="absence_limit"
              type="number"
              inputMode="numeric"
              min={0}
              max={200}
              required
              defaultValue={course?.absence_limit ?? 4}
              className={input}
            />
            <span className="hint">Kaç derse gelmeyebilirsin? Haftada bir olan 14 haftalık derste %30 sınır yaklaşık 4.</span>
          </label>
          <div className="sm:col-span-2">
            <span className="label">Renk</span>
            <input type="hidden" name="color" value={color} />
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Renk ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 transition ${
                    color === c ? "ring-2 ring-ink" : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check size={14} strokeWidth={3} className="text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="card card-pad">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="h-card">Ders saatleri</h2>
            <p className="mt-0.5 text-sm text-muted">Haftada birden fazla günse her biri için satır ekle.</p>
          </div>
          <button type="button" onClick={addRow} className="btn btn-secondary btn-sm shrink-0">
            <Plus size={14} {...ICON} />
            Saat ekle
          </button>
        </div>

        <ul className="mt-4 space-y-3">
          {rows.map((row, i) => (
            <li
              key={row.key}
              className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-background/60 p-3 sm:grid-cols-[1.4fr_1fr_1fr_1.3fr_auto] sm:items-end"
            >
              <label className="col-span-2 block sm:col-span-1">
                <span className="label text-xs">Gün</span>
                <select
                  name="slot_day"
                  value={row.weekday}
                  onChange={(e) => update(row.key, { weekday: Number(e.target.value) })}
                  className={input}
                >
                  {WEEKDAYS.map((d, idx) => (
                    <option key={d} value={idx + 1}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label text-xs">Başlangıç</span>
                <input type="time" name="slot_start" required value={row.start} onChange={(e) => update(row.key, { start: e.target.value })} className={input} />
              </label>
              <label className="block">
                <span className="label text-xs">Bitiş</span>
                <input type="time" name="slot_end" required value={row.end} onChange={(e) => update(row.key, { end: e.target.value })} className={input} />
              </label>
              <label className="col-span-2 block sm:col-span-1">
                <span className="label text-xs">Derslik</span>
                <input name="slot_room" value={row.room} placeholder="Örn. B-204" onChange={(e) => update(row.key, { room: e.target.value })} className={input} />
              </label>
              <button
                type="button"
                onClick={() => removeRow(row.key)}
                disabled={rows.length === 1}
                aria-label={`${i + 1}. saati sil`}
                className="btn btn-ghost col-span-2 h-11 text-miss hover:bg-miss-soft hover:text-miss sm:col-span-1 sm:w-11 sm:px-0"
              >
                <Trash2 size={16} {...ICON} />
                <span className="sm:sr-only">Bu saati sil</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {state.error && <p className="alert alert-miss">{state.error}</p>}

      <div className="flex justify-end">
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full sm:w-auto">
          {pending ? "Kaydediliyor..." : course ? "Değişiklikleri kaydet" : "Dersi ekle"}
        </button>
      </div>
    </form>
  );
}
