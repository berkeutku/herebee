import "server-only";
import { createAdminClient } from "./supabase/admin";
import { istanbulParts } from "./time";
import { termOf } from "./term";

// Sınıf programı paylaşımı: aynı üniversite + bölüm + sınıf + dönem için tek bir ders listesi.
// Yalnızca ders bilgileri paylaşılır; kimin paylaştığı kimseye gösterilmez.

export type SharedSlot = { weekday: number; start: string; end: string; room: string | null };
export type SharedCourse = {
  name: string;
  code: string | null;
  instructor: string | null;
  absence_limit: number;
  slots: SharedSlot[];
};
export type SharedProgram = {
  id: string;
  term: string;
  courses: SharedCourse[];
  course_count: number;
  use_count: number;
  updated_at: string;
};

type Meta = Record<string, unknown> | null | undefined;

/** Paylaşım anahtarı: okul bilgileri eksikse paylaşım yapılmaz */
export function classKey(meta: Meta) {
  const university = String(meta?.university ?? "").trim();
  const department = String(meta?.department ?? "").trim();
  const grade = String(meta?.grade ?? "").trim();
  if (!university || !department || !grade) return null;
  return { university, department, grade, term: termOf(istanbulParts().date).key };
}

const tableMissing = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /hb_shared_programs/.test(e.message ?? ""));

/** Kullanıcının sınıfı için bu dönem paylaşılmış program (yoksa null) */
export async function findClassProgram(meta: Meta): Promise<SharedProgram | null> {
  const key = classKey(meta);
  if (!key) return null;
  const { data, error } = await createAdminClient()
    .from("hb_shared_programs")
    .select("id, term, courses, course_count, use_count, updated_at")
    .eq("university", key.university)
    .eq("department", key.department)
    .eq("grade", key.grade)
    .eq("term", key.term)
    .limit(1);
  if (error) {
    if (tableMissing(error)) return null;
    throw new Error(error.message);
  }
  return (data?.[0] as SharedProgram | undefined) ?? null;
}

/**
 * Kullanıcının aktardığı programı sınıfı için yayınlar.
 * Başkası paylaşmış ve en az bir kişi kullanmışsa üzerine yazılmaz (kötü niyetli değişikliğe karşı).
 */
export async function publishClassProgram(userId: string, meta: Meta, courses: SharedCourse[]) {
  const key = classKey(meta);
  if (!key || courses.length === 0) return "skipped" as const;
  const admin = createAdminClient();
  const { data: rows, error } = await admin
    .from("hb_shared_programs")
    .select("id, created_by, use_count")
    .eq("university", key.university)
    .eq("department", key.department)
    .eq("grade", key.grade)
    .eq("term", key.term)
    .limit(1);
  if (error) return tableMissing(error) ? ("skipped" as const) : ("error" as const);
  const row = rows?.[0];
  const payload = { courses, course_count: courses.length, updated_at: new Date().toISOString() };
  if (!row) {
    const { error: e } = await admin.from("hb_shared_programs").insert({ ...key, ...payload, created_by: userId });
    return e ? ("error" as const) : ("created" as const);
  }
  if (row.created_by !== userId && row.use_count > 0) return "kept" as const;
  const { error: e } = await admin.from("hb_shared_programs").update({ ...payload, created_by: userId }).eq("id", row.id);
  return e ? ("error" as const) : ("updated" as const);
}

export async function countClassProgramUse(id: string, current: number) {
  await createAdminClient().from("hb_shared_programs").update({ use_count: (current ?? 0) + 1 }).eq("id", id);
}
