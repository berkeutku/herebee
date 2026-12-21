"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DEFAULT_PREFS, type NotifyPrefs } from "@/lib/notify-prefs";
import { daysBetween, endPause, MAX_PAUSE_DAYS, nextTermEve, readPauses, trDate, withPause } from "@/lib/pause";
import { readProfile } from "@/lib/profile";
import { termOf } from "@/lib/term";
import { istanbulParts, shiftDate } from "@/lib/time";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { error?: string; ok?: string };

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { value, error } = readProfile(formData);
  if (error) return { error };

  // Sınıf bu dönem için onaylanmış sayılır (yeni dönem hatırlatması tekrar sorulmaz)
  const { error: upErr } = await supabase.auth.updateUser({
    data: { ...value, grade_term: termOf(istanbulParts().date).key },
  });
  if (upErr) return { error: "Kaydedemedik Bee: " + upErr.message };

  revalidatePath("/panel", "layout");
  return { ok: "Bilgilerin güncellendi, Bee." };
}

export async function changePassword(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) redirect("/giris");

  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const next2 = String(formData.get("next2") ?? "");
  if (next.length < 6) return { error: "Yeni şifre en az 6 karakter olmalı." };
  if (next !== next2) return { error: "Yeni şifreler birbirini tutmuyor, Bee." };

  // Mevcut şifreyi doğrula
  const { error: authErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: current,
  });
  if (authErr) return { error: "Mevcut şifren hatalı, Bee." };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) {
    const m = error.message.toLowerCase();
    if (m.includes("different")) return { error: "Yeni şifre eskisinden farklı olmalı." };
    return { error: "Şifre değiştirilemedi: " + error.message };
  }
  return { ok: "Şifren değişti. Bu sefer unutma, Bee." };
}

export async function updateNotifyPrefs(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const notif = Object.fromEntries(
    (Object.keys(DEFAULT_PREFS) as (keyof NotifyPrefs)[]).map((k) => [k, formData.get(k) === "on"]),
  ) as NotifyPrefs;

  // Sınav haftası modu 7 gün açık kalır, sonra kendiliğinden kapanır
  const exam = formData.get("exam") === "on";
  const today = istanbulParts().date;
  const current = String(user.user_metadata?.exam_until ?? "");
  const exam_until = exam ? (current >= today ? current : shiftDate(today, 6).date) : null;

  const { error } = await supabase.auth.updateUser({ data: { notif, exam_until } });
  if (error) return { error: "Kaydedemedik Bee: " + error.message };
  revalidatePath("/panel", "layout");
  return { ok: exam ? "Kaydedildi. Sınav modu açık, kolay gelsin Bee." : "Bildirim ayarların kaydedildi." };
}

/** Derslere ara ver: final haftası ya da dönem arası */
export async function setPause(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const today = istanbulParts().date;
  const mode = String(formData.get("mode") ?? "");
  let until = "";
  if (mode === "2w") until = shiftDate(today, 13).date;
  else if (mode === "term") until = nextTermEve(today);
  else until = String(formData.get("until") ?? "");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) return { error: "Bir bitiş tarihi seç, Bee." };
  if (until < today) return { error: "Bitiş tarihi bugünden önce olamaz." };
  if (daysBetween(today, until) > MAX_PAUSE_DAYS) return { error: "En fazla 5 aylık ara verebilirsin." };

  const pauses = withPause(readPauses(user.user_metadata), today, until);
  const { error } = await supabase.auth.updateUser({ data: { pauses } });
  if (error) return { error: "Kaydedemedik Bee: " + error.message };
  revalidatePath("/panel", "layout");
  return { ok: `Ara verildi. ${trDate(until)} sonuna kadar ders bildirimi yok, sınav hatırlatmaları devam.` };
}

/** Arayı erken bitir: bugünden itibaren dersler yeniden sayılır */
export async function stopPause(): Promise<ProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const pauses = endPause(readPauses(user.user_metadata), istanbulParts().date);
  const { error } = await supabase.auth.updateUser({ data: { pauses } });
  if (error) return { error: "Kaydedemedik Bee: " + error.message };
  revalidatePath("/panel", "layout");
  return { ok: "Ara bitti. Dersler ve bildirimler yeniden açık, hoş geldin Bee." };
}
