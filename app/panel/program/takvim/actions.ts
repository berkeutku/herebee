"use server";

import { revalidatePath } from "next/cache";
import { classKey, courseKey, db, KINDS, tableMissing } from "@/lib/events";
import { getUser } from "@/lib/supabase/server";
import { istanbulParts } from "@/lib/time";

export type EventState = { error?: string; ok?: number };

const refresh = () => {
  revalidatePath("/panel/program/takvim");
  revalidatePath("/panel");
};

const clean = (v: FormDataEntryValue | null, max: number) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Yeni sınav / ödev. "Sınıfımla paylaş" açıksa sınıf listesine de eklenir. */
export async function addEvent(_prev: EventState, formData: FormData): Promise<EventState> {
  const { user } = await getUser();
  if (!user) return { error: "Oturumun kapanmış. Tekrar giriş yap." };

  const course = clean(formData.get("course"), 120) || clean(formData.get("course_other"), 120);
  const kind = String(formData.get("kind") ?? "");
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const place = clean(formData.get("place"), 120) || null;
  const note = clean(formData.get("note"), 200) || null;
  const share = formData.get("share") === "on";

  if (!course) return { error: "Ders adını seç ya da yaz." };
  if (!KINDS.some((k) => k.id === kind)) return { error: "Türünü seç: vize, final, ödev..." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Tarihi seç." };
  if (time && !/^\d{2}:\d{2}$/.test(time)) return { error: "Saat geçersiz." };
  const today = istanbulParts().date;
  if (date < today) return { error: "Geçmiş bir tarih ekleyemezsin." };
  if (date > `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`)
    return { error: "Bir yıldan uzak bir tarih ekleyemezsin." };

  const d = db();
  const { count } = await d.from("hb_events").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= 300) return { error: "Takvimin dolu. Eski kayıtları sil." };

  // Sınıfla paylaş: aynı ders + tür + tarih zaten varsa onu kullan
  let classId: string | null = null;
  const key = share ? classKey(user.user_metadata) : null;
  if (key) {
    const row = {
      ...key,
      course_name: course,
      course_key: courseKey(course),
      kind,
      on_date: date,
      at_time: time || null,
      place,
      created_by: user.id,
    };
    const ins = await d.from("hb_class_events").insert(row).select("id").maybeSingle();
    if (ins.data) classId = ins.data.id as string;
    else if (ins.error?.code === "23505") {
      const { data: ex } = await d
        .from("hb_class_events")
        .select("id")
        .eq("university", key.university)
        .eq("department", key.department)
        .eq("grade", key.grade)
        .eq("term", key.term)
        .eq("course_key", row.course_key)
        .eq("kind", kind)
        .eq("on_date", date)
        .maybeSingle();
      classId = (ex?.id as string) ?? null;
    }
  }

  const { error } = await d.from("hb_events").insert({
    user_id: user.id,
    course_name: course,
    kind,
    on_date: date,
    at_time: time || null,
    place,
    note,
    class_event_id: classId,
  });
  if (error) {
    return {
      error: tableMissing(error)
        ? "Takvim tabloları henüz kurulmamış (supabase/10 dosyası)."
        : "Kaydedilemedi. Biraz sonra tekrar dene.",
    };
  }
  refresh();
  return { ok: Date.now() };
}

/** Kendi kaydını sil */
export async function deleteEvent(id: string) {
  const { user } = await getUser();
  if (!user || !/^[0-9a-f-]{36}$/i.test(id)) return;
  await db().from("hb_events").delete().eq("id", id).eq("user_id", user.id);
  refresh();
}

/** Sınıfından paylaşılan tarihi takvimine ekle */
export async function addFromClass(classEventId: string): Promise<{ error?: string }> {
  const { user } = await getUser();
  if (!user) return { error: "Oturumun kapanmış." };
  const key = classKey(user.user_metadata);
  if (!key) return { error: "Profilinde üniversite, bölüm ve sınıf seçili olmalı." };
  const d = db();
  const { data: c } = await d
    .from("hb_class_events")
    .select("id,university,department,grade,term,course_name,kind,on_date,at_time,place,use_count")
    .eq("id", classEventId)
    .maybeSingle();
  // Başka bir sınıfın kaydı eklenemez
  if (!c || c.university !== key.university || c.department !== key.department || c.grade !== key.grade) {
    return { error: "Bu kayıt bulunamadı." };
  }
  const { data: ex } = await d
    .from("hb_events")
    .select("id")
    .eq("user_id", user.id)
    .eq("class_event_id", c.id)
    .maybeSingle();
  if (!ex) {
    await d.from("hb_events").insert({
      user_id: user.id,
      course_name: c.course_name,
      kind: c.kind,
      on_date: c.on_date,
      at_time: c.at_time,
      place: c.place,
      class_event_id: c.id,
    });
    await d
      .from("hb_class_events")
      .update({ use_count: Number(c.use_count ?? 0) + 1 })
      .eq("id", c.id);
  }
  refresh();
  return {};
}

/** "Bu tarih yanlış": üç bildirimde öneri listesinden çıkar */
export async function reportClassEvent(classEventId: string): Promise<{ error?: string }> {
  const { user } = await getUser();
  if (!user) return { error: "Oturumun kapanmış." };
  const d = db();
  const { error } = await d.from("hb_class_event_reports").insert({ event_id: classEventId, user_id: user.id });
  if (error && error.code !== "23505") return { error: "Bildirilemedi." };
  const { count } = await d
    .from("hb_class_event_reports")
    .select("event_id", { count: "exact", head: true })
    .eq("event_id", classEventId);
  await d
    .from("hb_class_events")
    .update({ report_count: count ?? 0 })
    .eq("id", classEventId);
  refresh();
  return {};
}
