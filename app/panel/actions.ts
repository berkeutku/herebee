"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { insertCourse } from "@/lib/course-insert";
import { GRADES } from "@/lib/departments";
import { termOf } from "@/lib/term";
import { istanbulParts } from "@/lib/time";
import { answerReply } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/supabase/server";
import type { AttendanceStatus } from "@/lib/types";

export type CourseFormState = { error?: string };

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/** Ders ekler veya günceller; ders saatlerini formdaki listeyle değiştirir. */
export async function saveCourse(
  _prev: CourseFormState,
  formData: FormData,
): Promise<CourseFormState> {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");

  const id = String(formData.get("id") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim() || null;
  const color = String(formData.get("color") ?? "#7C3AED");
  const limit = Number(formData.get("absence_limit"));

  if (!name) return { error: "Bee, dersin bir adı olmalı." };
  if (!COLOR_RE.test(color)) return { error: "Geçersiz renk." };
  if (!Number.isInteger(limit) || limit < 0 || limit > 200)
    return { error: "Devamsızlık hakkı 0 ile 200 arasında bir sayı olmalı." };

  const days = formData.getAll("slot_day").map(Number);
  const starts = formData.getAll("slot_start").map(String);
  const ends = formData.getAll("slot_end").map(String);
  const rooms = formData.getAll("slot_room").map((r) => String(r).trim() || null);

  if (days.length === 0) return { error: "Bee, en az bir ders saati ekle." };

  const slots = [];
  for (let i = 0; i < days.length; i++) {
    const weekday = days[i];
    const start = starts[i];
    const end = ends[i];
    if (!(weekday >= 1 && weekday <= 7)) return { error: `${i + 1}. saatte gün seç.` };
    if (!TIME_RE.test(start) || !TIME_RE.test(end))
      return { error: `${i + 1}. saatte başlangıç ve bitiş saatini gir.` };
    if (end <= start) return { error: `${i + 1}. saatte bitiş, başlangıçtan sonra olmalı.` };
    slots.push({ weekday, start_time: start, end_time: end, room: rooms[i] });
  }

  let courseId = id;
  if (courseId) {
    const { error } = await supabase
      .from("hb_courses")
      .update({ name, code, color, absence_limit: limit })
      .eq("id", courseId);
    if (error) return { error: "Ders güncellenemedi: " + error.message };
  } else {
    const res = await insertCourse(supabase, { name, code, color, absence_limit: limit });
    if (!res.id) return { error: "Ders eklenemedi: " + (res.error ?? "") };
    courseId = res.id;
  }

  // Saatleri güncelle: değişmeyenleri koru (geçmiş yoklamalar bağlı kalsın),
  // silinenleri kaldır, yenileri ekle.
  const { data: existing } = await supabase
    .from("hb_slots")
    .select("id, weekday, start_time, end_time, room")
    .eq("course_id", courseId);

  const key = (s: { weekday: number; start_time: string; end_time: string; room: string | null }) =>
    `${s.weekday}|${s.start_time.slice(0, 5)}|${s.end_time.slice(0, 5)}|${s.room ?? ""}`;
  const wanted = new Map(slots.map((s) => [key(s), s]));
  const toDelete: string[] = [];
  for (const s of existing ?? []) {
    if (wanted.has(key(s))) wanted.delete(key(s));
    else toDelete.push(s.id);
  }

  if (toDelete.length) {
    const { error } = await supabase.from("hb_slots").delete().in("id", toDelete);
    if (error) return { error: "Eski saatler silinemedi: " + error.message };
  }
  if (wanted.size) {
    const { error } = await supabase
      .from("hb_slots")
      .insert([...wanted.values()].map((s) => ({ ...s, course_id: courseId })));
    if (error) return { error: "Ders saatleri kaydedilemedi: " + error.message };
  }

  revalidatePath("/panel", "layout");
  redirect("/panel/program");
}

export async function deleteCourse(formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");
  const id = String(formData.get("id") ?? "");
  if (id) await supabase.from("hb_courses").delete().eq("id", id);
  revalidatePath("/panel", "layout");
  redirect("/panel/program");
}

export type AnswerToast = { title: string; body: string; tone: "ok" | "miss" | "info" } | null;

/** "Derse gittin mi?" cevabını kaydeder ve HEREBEE mesajını döndürür. */
export async function markAttendance(formData: FormData): Promise<AnswerToast> {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");

  const slotId = String(formData.get("slot_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const date = String(formData.get("date") ?? "");
  const status = String(formData.get("status") ?? "") as AttendanceStatus;

  if (!slotId || !courseId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!["attended", "missed", "cancelled"].includes(status)) return null;

  const { error } = await supabase.from("hb_attendance").upsert(
    {
      slot_id: slotId,
      course_id: courseId,
      class_date: date,
      status,
      answered_at: new Date().toISOString(),
    },
    { onConflict: "slot_id,class_date" },
  );
  revalidatePath("/panel", "layout");
  if (error) return { title: "Bee, kaydedemedik.", body: "Bir daha dener misin?", tone: "miss" };

  if (status === "cancelled") {
    return { title: "Bee, ders yapılmadı olarak not ettik.", body: "Devamsızlığa sayılmaz.", tone: "info" };
  }
  try {
    const reply = await answerReply(createAdminClient(), { userId: user.id, courseId, slotId, date, status });
    return { title: reply.title, body: reply.body, tone: status === "attended" ? "ok" : "miss" };
  } catch {
    return status === "attended"
      ? { title: "Bee, katılım kaydedildi.", body: "Bir ders daha cepte.", tone: "ok" }
      : { title: "Bee, devamsızlık kaydedildi.", body: "Kalan hakkını Devamsızlık sekmesinde gör.", tone: "miss" };
  }
}

/** Verilen cevabı geri alır. */
export async function clearAttendance(formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");
  const id = String(formData.get("id") ?? "");
  if (id) await supabase.from("hb_attendance").delete().eq("id", id);
  revalidatePath("/panel", "layout");
}

/* ---------------- Yeni dönem ---------------- */

/** Geçen dönemin programını arşivler (yoklama geçmişi silinmez) ve yeni programı aktarmaya gönderir. */
export async function archiveProgram() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");
  const { error } = await supabase.from("hb_courses").update({ archived: true }).eq("archived", false);
  if (error) redirect("/panel?donem=hata");
  revalidatePath("/panel", "layout");
  redirect("/panel/program/aktar");
}

/** Program yeni dönemde de aynı: dersler bu döneme taşınır. */
export async function keepProgram() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");
  await supabase.from("hb_courses").update({ term: termOf(istanbulParts().date).key }).eq("archived", false);
  revalidatePath("/panel", "layout");
  redirect("/panel");
}

/** Yeni eğitim yılında sınıf onayı ("hâlâ 3. sınıf mısın?") */
export async function confirmGrade(formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");
  const grade = String(formData.get("grade") ?? "");
  if (!(GRADES as readonly string[]).includes(grade)) redirect("/panel");
  await supabase.auth.updateUser({ data: { grade, grade_term: termOf(istanbulParts().date).key } });
  revalidatePath("/panel", "layout");
  redirect("/panel");
}

/* ---------------- Geri bildirim ---------------- */

export type FeedbackState = { ok?: string; error?: string };

export async function sendFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const { supabase, user } = await getUser();
  if (!user) redirect("/giris");
  const kind = String(formData.get("kind") ?? "oneri");
  const message = String(formData.get("message") ?? "").trim();
  if (!["oneri", "hata", "diger"].includes(kind)) return { error: "Tür seç." };
  if (message.length < 3) return { error: "Biraz daha yaz, Bee." };
  if (message.length > 2000) return { error: "En fazla 2000 karakter yazabilirsin." };
  const { error } = await supabase.from("hb_feedback").insert({
    user_id: user.id,
    kind,
    message,
    page: String(formData.get("page") ?? "").slice(0, 200) || null,
    user_agent: String(formData.get("ua") ?? "").slice(0, 300) || null,
  });
  if (error) return { error: "Gönderilemedi: " + error.message };
  return { ok: "Teşekkürler Bee! Mesajın bize ulaştı." };
}
