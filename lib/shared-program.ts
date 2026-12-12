import "server-only";
import { createAdminClient } from "./supabase/admin";
import { istanbulParts } from "./time";
import { termOf } from "./term";
import { missingColumn } from "./data";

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
  created_by?: string | null;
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

// Kaç "yanlış" bildirimiyle program önerilmekten çıkar
const HIDE_AT = 3;

/**
 * Kullanıcının sınıfı için bu dönem paylaşılmış program (yoksa null).
 * "Yanlış" diye gizlenmiş programlar ve bu kullanıcının yanlış diye bildirdiği program gösterilmez.
 */
export async function findClassProgram(meta: Meta, userId?: string): Promise<SharedProgram | null> {
  const key = classKey(meta);
  if (!key) return null;
  const db = createAdminClient();
  const base = (cols: string) =>
    db
      .from("hb_shared_programs")
      .select(cols)
      .eq("university", key.university)
      .eq("department", key.department)
      .eq("grade", key.grade)
      .eq("term", key.term)
      .limit(1);

  const first = await base("id, term, courses, course_count, use_count, updated_at, created_by, hidden");
  if (missingColumn(first.error)) {
    // 08 numaralı SQL henüz çalıştırılmadıysa: gizleme olmadan eski davranış
    const old = await base("id, term, courses, course_count, use_count, updated_at");
    if (old.error) return tableMissing(old.error) ? null : Promise.reject(new Error(old.error.message));
    return ((old.data?.[0] as unknown) as SharedProgram | undefined) ?? null;
  }
  if (first.error) {
    if (tableMissing(first.error)) return null;
    throw new Error(first.error.message);
  }
  const row = (first.data?.[0] as unknown) as (SharedProgram & { hidden?: boolean }) | undefined;
  if (!row || row.hidden) return null;

  if (userId) {
    const { data: mine } = await db
      .from("hb_shared_program_reports")
      .select("program_id")
      .eq("program_id", row.id)
      .eq("user_id", userId)
      .limit(1);
    if (mine?.length) return null;
  }
  return row;
}

/**
 * "Bu program yanlış": sınıf arkadaşının bildirimi.
 * Gizlenme kuralı: 3 bildirim; ya da en az 2 bildirim ve bildirenler programı kullananlar kadar;
 * ya da programı paylaşan kişinin kendisi bildirdiyse hemen.
 */
export async function reportClassProgram(userId: string, meta: Meta, programId: string) {
  const program = await findClassProgram(meta, userId);
  if (!program || program.id !== programId) return "ignored" as const;
  const db = createAdminClient();
  const { error } = await db
    .from("hb_shared_program_reports")
    .upsert({ program_id: programId, user_id: userId }, { onConflict: "program_id,user_id", ignoreDuplicates: true });
  if (error) return "error" as const;

  const { count } = await db
    .from("hb_shared_program_reports")
    .select("user_id", { count: "exact", head: true })
    .eq("program_id", programId);
  const reports = count ?? 1;
  const hide =
    program.created_by === userId || reports >= HIDE_AT || (reports >= 2 && reports >= (program.use_count ?? 0));
  await db.from("hb_shared_programs").update({ report_count: reports, hidden: hide }).eq("id", programId);
  return hide ? ("hidden" as const) : ("reported" as const);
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
    .select("*")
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
  // "Yanlış" diye gizlenmiş program yenisiyle değiştirilir; sayaçlar ve bildirimler sıfırlanır
  if (row.hidden) {
    await admin.from("hb_shared_program_reports").delete().eq("program_id", row.id);
    const { error: e } = await admin
      .from("hb_shared_programs")
      .update({ ...payload, created_by: userId, hidden: false, report_count: 0, use_count: 0 })
      .eq("id", row.id);
    return e ? ("error" as const) : ("updated" as const);
  }
  if (row.created_by !== userId && row.use_count > 0) return "kept" as const;
  const { error: e } = await admin.from("hb_shared_programs").update({ ...payload, created_by: userId }).eq("id", row.id);
  return e ? ("error" as const) : ("updated" as const);
}

export async function countClassProgramUse(id: string, current: number) {
  await createAdminClient().from("hb_shared_programs").update({ use_count: (current ?? 0) + 1 }).eq("id", id);
}
