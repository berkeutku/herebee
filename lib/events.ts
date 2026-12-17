import "server-only";
import { createAdminClient } from "./supabase/admin";
import { istanbulParts } from "./time";
import { termOf } from "./term";

// Sınav ve ödev takvimi. Kişisel kayıtlar hb_events'te; sınıfla paylaşılanlar hb_class_events'te
// (aynı üniversite, bölüm, sınıf ve dönem). Tüm erişim sunucuda, kullanıcı kimliğiyle süzülerek yapılır.

export const KINDS = [
  { id: "vize", label: "Vize" },
  { id: "final", label: "Final" },
  { id: "butunleme", label: "Bütünleme" },
  { id: "quiz", label: "Quiz" },
  { id: "odev", label: "Ödev teslimi" },
  { id: "proje", label: "Proje teslimi" },
  { id: "diger", label: "Diğer" },
] as const;
export type EventKind = (typeof KINDS)[number]["id"];
export const kindLabel = (k: string) => KINDS.find((x) => x.id === k)?.label ?? "Etkinlik";
/** Sınav mı (ödev/proje teslimi değil)? */
export const isExam = (k: string) => ["vize", "final", "butunleme", "quiz"].includes(k);

export type CalEvent = {
  id: string;
  course_name: string;
  kind: EventKind;
  on_date: string;
  at_time: string | null;
  place: string | null;
  note: string | null;
  class_event_id: string | null;
};
export type ClassEvent = Omit<CalEvent, "note" | "class_event_id"> & { use_count: number };

export const db = () => createAdminClient();

export const tableMissing = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /hb_events|hb_class_events/.test(e.message ?? ""));

/** Aynı dersi farklı yazımlarla iki kez eklememek için anahtar */
export const courseKey = (name: string) =>
  name
    .toLocaleLowerCase("tr-TR")
    .replace(/[^a-z0-9çğıöşü]+/g, " ")
    .trim();

/** Sınıf anahtarı (okul bilgisi eksikse paylaşım yok) */
export function classKey(meta: Record<string, unknown> | null | undefined) {
  const university = String(meta?.university ?? "").trim();
  const department = String(meta?.department ?? "").trim();
  const grade = String(meta?.grade ?? "").trim();
  if (!university || !department || !grade) return null;
  return { university, department, grade, term: termOf(istanbulParts().date).key };
}

/** Kişinin tüm kayıtları (tarihe göre) */
export async function loadMyEvents(userId: string) {
  const { data, error } = await db()
    .from("hb_events")
    .select("id,course_name,kind,on_date,at_time,place,note,class_event_id")
    .eq("user_id", userId)
    .order("on_date", { ascending: true })
    .limit(300);
  if (error) throw new Error(tableMissing(error) ? "TAKVIM_SQL" : error.message);
  return (data ?? []) as CalEvent[];
}

/** Önümüzdeki n gün içindeki kayıtlar (Bugün ekranı için). Tablo yoksa boş döner. */
export async function loadUpcoming(userId: string, days = 14) {
  const today = istanbulParts().date;
  const until = new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);
  const { data } = await db()
    .from("hb_events")
    .select("id,course_name,kind,on_date,at_time,place,note,class_event_id")
    .eq("user_id", userId)
    .gte("on_date", today)
    .lte("on_date", until)
    .order("on_date", { ascending: true })
    .limit(20);
  return ((data ?? []) as CalEvent[]).sort(
    (a, b) => a.on_date.localeCompare(b.on_date) || (a.at_time ?? "99").localeCompare(b.at_time ?? "99"),
  );
}

/** Sınıfından paylaşılan, henüz takvimine eklemediğin yaklaşan tarihler */
export async function loadClassSuggestions(meta: Record<string, unknown>, mine: CalEvent[]) {
  const key = classKey(meta);
  if (!key) return [];
  const today = istanbulParts().date;
  const { data } = await db()
    .from("hb_class_events")
    .select("id,course_name,course_key,kind,on_date,at_time,place,use_count,report_count")
    .eq("university", key.university)
    .eq("department", key.department)
    .eq("grade", key.grade)
    .eq("term", key.term)
    .gte("on_date", today)
    .order("on_date", { ascending: true })
    .limit(60);
  const have = new Set(mine.map((e) => `${courseKey(e.course_name)}|${e.kind}|${e.on_date}`));
  const linked = new Set(mine.map((e) => e.class_event_id).filter(Boolean));
  return ((data ?? []) as (ClassEvent & { course_key: string; report_count: number })[]).filter(
    (c) => c.report_count < 3 && !linked.has(c.id) && !have.has(`${c.course_key}|${c.kind}|${c.on_date}`),
  );
}

/** "Bugün", "Yarın", "3 gün kaldı" */
export function countdown(date: string, today = istanbulParts().date) {
  const d = Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400_000);
  if (d < 0) return { days: d, text: "Geçti" };
  if (d === 0) return { days: 0, text: "Bugün" };
  if (d === 1) return { days: 1, text: "Yarın" };
  return { days: d, text: `${d} gün kaldı` };
}
