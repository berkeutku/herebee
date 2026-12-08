"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

export type ImportSlot = { weekday: number; start: string; end: string; room: string | null };
export type ImportCourse = {
  name: string;
  code: string | null;
  instructor: string | null;
  absence_limit: number;
  existingId: string | null; // mevcut derse eklenecekse
  slots: ImportSlot[];
};
export type ImportResult = { ok?: { created: number; slotsAdded: number; skipped: number }; error?: string };

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLORS = ["#6D45D9", "#F5B521", "#E8577E", "#2F80ED", "#1F9D61", "#F2994A", "#5B6CF0", "#D9434B", "#14A3A3", "#8A8395"];
const key = (s: { weekday: number; start_time?: string; end_time?: string; start?: string; end?: string }) =>
  `${s.weekday}|${(s.start_time ?? s.start ?? "").slice(0, 5)}|${(s.end_time ?? s.end ?? "").slice(0, 5)}`;

/**
 * Önizlemede kullanıcının onayladığı dersleri kaydeder.
 * Sunucu tarafında tekrar doğrular ve aynı saati iki kez eklemez.
 * Yüklenen dosya buraya gelmez; sadece onaylanan ders bilgileri gelir.
 */
export async function saveImportedCourses(courses: ImportCourse[]): Promise<ImportResult> {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");
  if (!Array.isArray(courses) || courses.length === 0) return { error: "Kaydedilecek ders seçmedin." };
  if (courses.length > 40) return { error: "Tek seferde en fazla 40 ders aktarılabilir." };

  // Doğrulama
  for (const [i, c] of courses.entries()) {
    const label = c.name?.trim() || `${i + 1}. ders`;
    if (!c.name?.trim() || c.name.length > 120) return { error: `${label}: ders adı eksik.` };
    if (!Number.isInteger(c.absence_limit) || c.absence_limit < 0 || c.absence_limit > 200)
      return { error: `${label}: devamsızlık hakkı 0-200 arasında olmalı.` };
    if (!c.slots?.length) return { error: `${label}: en az bir ders saati gerekli.` };
    for (const s of c.slots) {
      if (!(s.weekday >= 1 && s.weekday <= 7)) return { error: `${label}: gün eksik.` };
      if (!TIME_RE.test(s.start) || !TIME_RE.test(s.end)) return { error: `${label}: saat eksik ya da hatalı.` };
      if (s.end <= s.start) return { error: `${label}: bitiş saati başlangıçtan sonra olmalı.` };
    }
  }

  const { data: existing } = await supabase.from("hb_courses").select("id, hb_slots(weekday, start_time, end_time)");
  const existingMap = new Map((existing ?? []).map((c) => [c.id as string, c]));
  let colorIndex = existing?.length ?? 0;

  let created = 0;
  let slotsAdded = 0;
  let skipped = 0;

  for (const c of courses) {
    let courseId = c.existingId && existingMap.has(c.existingId) ? c.existingId : null;
    const have = new Set(
      courseId ? ((existingMap.get(courseId)?.hb_slots ?? []) as { weekday: number; start_time: string; end_time: string }[]).map(key) : [],
    );

    if (!courseId) {
      const base = {
        name: c.name.trim().slice(0, 120),
        code: c.code?.trim().slice(0, 20) || null,
        color: COLORS[colorIndex++ % COLORS.length],
        absence_limit: c.absence_limit,
      };
      let res = await supabase
        .from("hb_courses")
        .insert({ ...base, instructor: c.instructor?.trim().slice(0, 120) || null })
        .select("id")
        .single();
      // instructor sütunu henüz eklenmemişse onsuz kaydet
      if (res.error && /instructor/i.test(res.error.message)) {
        res = await supabase.from("hb_courses").insert(base).select("id").single();
      }
      if (res.error || !res.data) return { error: `${c.name}: ders kaydedilemedi (${res.error?.message ?? ""}).` };
      courseId = res.data.id as string;
      created++;
    }

    const toInsert = [];
    for (const s of c.slots) {
      const k = key(s);
      if (have.has(k)) {
        skipped++;
        continue;
      }
      have.add(k);
      toInsert.push({ course_id: courseId, weekday: s.weekday, start_time: s.start, end_time: s.end, room: s.room?.trim().slice(0, 40) || null });
    }
    if (toInsert.length) {
      const { error } = await supabase.from("hb_slots").insert(toInsert);
      if (error) return { error: `${c.name}: ders saatleri kaydedilemedi (${error.message}).` };
      slotsAdded += toInsert.length;
    }
  }

  revalidatePath("/panel", "layout");
  return { ok: { created, slotsAdded, skipped } };
}
