import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { istanbulParts } from "./time";
import { termOf } from "./term";

/**
 * Yeni ders ekler; bu dönemin anahtarını (term) yazar.
 * Veritabanında isteğe bağlı sütunlar (instructor, term) henüz yoksa onlarsız tekrar dener.
 */
export async function insertCourse(
  supabase: SupabaseClient,
  row: { name: string; code: string | null; color: string; absence_limit: number; instructor?: string | null },
) {
  const optional: Record<string, unknown> = { term: termOf(istanbulParts().date).key };
  if (row.instructor !== undefined) optional.instructor = row.instructor;
  const base = { name: row.name, code: row.code, color: row.color, absence_limit: row.absence_limit };
  for (;;) {
    const res = await supabase.from("hb_courses").insert({ ...base, ...optional }).select("id").single();
    if (!res.error) return { id: res.data.id as string, error: null };
    const missing = Object.keys(optional).find((k) => new RegExp(`\\b${k}\\b`, "i").test(res.error.message));
    if (!missing) return { id: null, error: res.error.message };
    delete optional[missing];
  }
}
