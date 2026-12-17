"use client";

import { useActionState, useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { addEvent, type EventState } from "@/app/panel/program/takvim/actions";
import { ICON, stripEmoji } from "@/lib/ui";

const KINDS = [
  { id: "vize", label: "Vize" },
  { id: "final", label: "Final" },
  { id: "butunleme", label: "Bütünleme" },
  { id: "quiz", label: "Quiz" },
  { id: "odev", label: "Ödev" },
  { id: "proje", label: "Proje" },
  { id: "diger", label: "Diğer" },
];

/** Sınav / ödev ekleme formu */
export default function EventForm({
  courses,
  today,
  canShare,
}: {
  courses: string[];
  today: string;
  canShare: boolean;
}) {
  const [state, action, pending] = useActionState<EventState, FormData>(addEvent, {});
  const [course, setCourse] = useState(courses[0] ?? "");
  const [kind, setKind] = useState("vize");
  const [formKey, setFormKey] = useState(0);
  const [lastOk, setLastOk] = useState<number | undefined>(undefined);
  if (state.ok && state.ok !== lastOk) {
    setLastOk(state.ok);
    setFormKey((k) => k + 1); // formu temizle
  }
  const other = course === "__diger" || courses.length === 0;

  return (
    <form key={formKey} action={action} className="card card-pad space-y-4">
      <h2 className="h-card">Yeni ekle</h2>

      <div>
        <span className="label">Ne var?</span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tür">
          {KINDS.map((k) => (
            <label
              key={k.id}
              className={`inline-flex h-9 cursor-pointer items-center rounded-full px-3.5 text-[14px] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-bee-400 ${
                kind === k.id ? "bg-bee-600 text-white" : "bg-surface-2 text-muted hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name="kind"
                value={k.id}
                checked={kind === k.id}
                onChange={() => setKind(k.id)}
                className="sr-only"
              />
              {k.label}
            </label>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ev-course" className="label">
            Ders
          </label>
          {courses.length > 0 && (
            <select
              id="ev-course"
              name={other ? undefined : "course"}
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="input"
            >
              {courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__diger">Listede yok, yazacağım</option>
            </select>
          )}
          {other && (
            <input
              id={courses.length ? "ev-course-other" : "ev-course"}
              name="course_other"
              placeholder="Ders adı"
              maxLength={120}
              required
              className={`input ${courses.length ? "mt-2" : ""}`}
            />
          )}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <div>
            <label htmlFor="ev-date" className="label">
              Tarih
            </label>
            <input id="ev-date" type="date" name="date" min={today} required className="input" />
          </div>
          <div>
            <label htmlFor="ev-time" className="label">
              Saat
            </label>
            <input id="ev-time" type="time" name="time" className="input w-[118px]" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ev-place" className="label">
            Yer <span className="font-normal text-subtle">(isteğe bağlı)</span>
          </label>
          <input id="ev-place" name="place" maxLength={120} placeholder="B-202, Moodle..." className="input" />
        </div>
        <div>
          <label htmlFor="ev-note" className="label">
            Not <span className="font-normal text-subtle">(sadece sen görürsün)</span>
          </label>
          <input id="ev-note" name="note" maxLength={200} placeholder="1-5. haftalar" className="input" />
        </div>
      </div>

      {canShare && (
        <label className="flex cursor-pointer items-start gap-3 rounded-[14px] bg-surface-2 px-4 py-3">
          <input type="checkbox" name="share" defaultChecked className="mt-1 size-4 accent-bee-600" />
          <span className="text-[14px]">
            <span className="font-semibold text-ink">Sınıf arkadaşlarımla paylaş</span>
            <span className="block text-muted">
              Aynı bölüm ve sınıftakiler tek dokunuşla takvimine ekleyebilir. Senin adın görünmez, notun paylaşılmaz.
            </span>
          </span>
        </label>
      )}

      {state.error && (
        <p className="alert alert-miss" role="alert">
          <CircleX size={16} {...ICON} className="mt-0.5 shrink-0" />
          {stripEmoji(state.error)}
        </p>
      )}
      {state.ok && !pending && (
        <p className="alert alert-ok" role="status">
          <CircleCheck size={16} {...ICON} className="mt-0.5 shrink-0" />
          Takvimine eklendi. Bir gün önce ve o sabah hatırlatırım.
        </p>
      )}
      <button disabled={pending} className="btn btn-primary w-full sm:w-auto">
        {pending ? "Ekleniyor..." : "Takvime ekle"}
      </button>
    </form>
  );
}
