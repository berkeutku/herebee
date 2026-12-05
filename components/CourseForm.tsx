"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { DAY_NAMES } from "@/lib/time";

type Slot = { day: number; start: string; end: string };

const inputCls =
  "w-full rounded-xl border border-navy/15 bg-white px-3 py-2 text-navy outline-none focus:border-buzz focus:ring-2 focus:ring-buzz/20";

export default function CourseForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [instructor, setInstructor] = useState("");
  const [classroom, setClassroom] = useState("");
  const [courseType, setCourseType] = useState("teorik");
  const [absenceLimit, setAbsenceLimit] = useState("4");
  const [slots, setSlots] = useState<Slot[]>([{ day: 1, start: "09:00", end: "09:50" }]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateSlot(index: number, patch: Partial<Slot>) {
    setSlots(slots.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  function addSlot() {
    setSlots([...slots, { day: 1, start: "09:00", end: "09:50" }]);
  }

  function removeSlot(index: number) {
    setSlots(slots.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Ders adını yaz.");
      return;
    }
    if (slots.length === 0) {
      setError("En az bir ders saati ekle.");
      return;
    }
    if (slots.some((s) => !s.start || !s.end || s.end <= s.start)) {
      setError("Her ders saatinde bitiş, başlangıçtan sonra olmalı.");
      return;
    }
    const limit = parseInt(absenceLimit, 10);
    if (Number.isNaN(limit) || limit < 0) {
      setError("Devamsızlık hakkı 0 veya daha büyük bir sayı olmalı.");
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const { data: course, error: courseError } = await supabase
      .from("courses")
      .insert({
        name: name.trim(),
        instructor: instructor.trim() || null,
        classroom: classroom.trim() || null,
        course_type: courseType,
        absence_limit: limit,
      })
      .select("id")
      .single();

    if (courseError || !course) {
      setError("Ders kaydedilemedi: " + (courseError?.message ?? "bilinmeyen hata"));
      setSaving(false);
      return;
    }

    const { error: slotError } = await supabase.from("schedules").insert(
      slots.map((s) => ({
        course_id: course.id,
        day_of_week: s.day,
        start_time: s.start,
        end_time: s.end,
      }))
    );

    if (slotError) {
      await supabase.from("courses").delete().eq("id", course.id);
      setError("Ders saatleri kaydedilemedi: " + slotError.message);
      setSaving(false);
      return;
    }

    router.push("/dersler");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl bg-cream p-6 shadow-lg md:p-8">
      <div>
        <label className="mb-1 block text-sm font-bold text-navy">Ders adı *</label>
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Örn: Veri Tabanı Yönetimi" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-bold text-navy">Öğretim görevlisi</label>
          <input className={inputCls} value={instructor} onChange={(e) => setInstructor(e.target.value)} placeholder="İsteğe bağlı" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold text-navy">Derslik</label>
          <input className={inputCls} value={classroom} onChange={(e) => setClassroom(e.target.value)} placeholder="Örn: B-204" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-bold text-navy">Ders türü</label>
          <select className={inputCls} value={courseType} onChange={(e) => setCourseType(e.target.value)}>
            <option value="teorik">Teorik</option>
            <option value="uygulama">Uygulama</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold text-navy">Devamsızlık hakkı (ders sayısı)</label>
          <input
            type="number"
            min={0}
            className={inputCls}
            value={absenceLimit}
            onChange={(e) => setAbsenceLimit(e.target.value)}
          />
          <p className="mt-1 text-xs text-navy/50">Okulunun yönetmeliğine göre kendin gir.</p>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-bold text-navy">Haftalık ders saatleri</label>
        <div className="space-y-3">
          {slots.map((slot, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2">
              <select className={inputCls} value={slot.day} onChange={(e) => updateSlot(i, { day: parseInt(e.target.value, 10) })}>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>
                    {DAY_NAMES[d]}
                  </option>
                ))}
              </select>
              <input type="time" className={inputCls} value={slot.start} onChange={(e) => updateSlot(i, { start: e.target.value })} />
              <input type="time" className={inputCls} value={slot.end} onChange={(e) => updateSlot(i, { end: e.target.value })} />
              <button
                type="button"
                onClick={() => removeSlot(i)}
                className="rounded-full px-2 py-1 text-lg font-bold text-red-500 hover:bg-red-50"
                aria-label="Bu saati kaldır"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addSlot} className="mt-3 text-sm font-bold text-buzz hover:underline">
          + Bir ders saati daha ekle
        </button>
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm font-bold text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-full bg-buzz py-3 font-heading text-lg font-semibold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
      >
        {saving ? "Kaydediliyor..." : "Dersi kaydet"}
      </button>
    </form>
  );
}