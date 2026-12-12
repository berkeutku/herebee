"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { insertCourse } from "@/lib/course-insert";
import { countClassProgramUse, findClassProgram, publishClassProgram, reportClassProgram } from "@/lib/shared-program";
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
export type ImportResult = {
  ok?: { created: number; slotsAdded: number; skipped: number; shared?: "created" | "updated" | "kept" | "skipped" | "error" };
  error?: string;
};

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLORS = ["#6D45D9", "#F5B521", "#E8577E", "#2F80ED", "#1F9D61", "#F2994A", "#5B6CF0", "#D9434B", "#14A3A3", "#8A8395"];
const key = (s: { weekday: number; start_time?: string; end_time?: string; start?: string; end?: string }) =>
  `${s.weekday}|${(s.start_time ?? s.start ?? "").slice(0, 5)}|${(s.end_time ?? s.end ?? "").slice(0, 5)}`;

/**
 * Önizlemede kullanıcının onayladığı dersleri kaydeder.
 * Sunucu tarafında tekrar doğrular ve aynı saati iki kez eklemez.
 * Yüklenen dosya buraya gelmez; sadece onaylanan ders bilgileri gelir.
 */
export async function saveImportedCourses(courses: ImportCourse[], opts: { share?: boolean } = {}): Promise<ImportResult> {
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

  const stored = await storeCourses(supabase, courses);
  if (stored.error) return { error: stored.error };

  // Sınıf arkadaşlarıyla paylaş: yalnızca ders bilgileri, kimin paylaştığı gösterilmez
  let shared: NonNullable<ImportResult["ok"]>["shared"] = "skipped";
  if (opts.share) {
    shared = await publishClassProgram(
      user.id,
      user.user_metadata,
      courses.map((c) => ({
        name: c.name.trim().slice(0, 120),
        code: c.code?.trim().slice(0, 20) || null,
        instructor: c.instructor?.trim().slice(0, 120) || null,
        absence_limit: c.absence_limit,
        slots: c.slots.map((s) => ({ weekday: s.weekday, start: s.start, end: s.end, room: s.room?.trim().slice(0, 40) || null })),
      })),
    );
  }

  revalidatePath("/panel", "layout");
  return { ok: { ...stored.ok!, shared } };
}

/** Dersleri kaydeder (aynı ders saati iki kez eklenmez). Önizleme ve sınıf programı ortak kullanır. */
async function storeCourses(supabase: SupabaseClient, courses: ImportCourse[]): Promise<ImportResult> {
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
      const res = await insertCourse(supabase, {
        name: c.name.trim().slice(0, 120),
        code: c.code?.trim().slice(0, 20) || null,
        color: COLORS[colorIndex++ % COLORS.length],
        absence_limit: c.absence_limit,
        instructor: c.instructor?.trim().slice(0, 120) || null,
      });
      if (!res.id) return { error: `${c.name}: ders kaydedilemedi (${res.error ?? ""}).` };
      courseId = res.id;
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

  return { ok: { created, slotsAdded, skipped } };
}

/** "Sınıfının programı hazır": paylaşılmış programı kullanıcının programına ekler. */
export async function addClassProgram(programId: string) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");
  // Yalnızca kendi sınıfının programı eklenebilir
  const program = await findClassProgram(user.user_metadata, user.id);
  if (!program || program.id !== programId) redirect("/panel");
  const res = await storeCourses(
    supabase,
    program.courses.map((c) => ({ ...c, existingId: null })),
  );
  if (res.error) redirect(`/panel?sinif=hata`);
  await countClassProgramUse(program.id, program.use_count);
  revalidatePath("/panel", "layout");
  redirect("/panel?sinif=eklendi");
}

/** "Bu program yanlış": kart bu kullanıcıya bir daha gösterilmez; yeterince bildirim gelirse kimseye gösterilmez. */
export async function reportClassProgramAction(programId: string, formData: FormData) {
  const { user } = await getUser();
  if (!user) redirect("/giris");
  await reportClassProgram(user.id, user.user_metadata, programId);
  const from = String(formData.get("from") ?? "");
  revalidatePath("/panel", "layout");
  redirect(`${from === "aktar" ? "/panel/program/aktar" : "/panel"}?sinif=bildirildi`);
}
