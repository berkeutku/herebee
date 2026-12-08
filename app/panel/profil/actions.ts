"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readProfile } from "@/lib/profile";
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

  const { error: upErr } = await supabase.auth.updateUser({ data: value });
  if (upErr) return { error: "Kaydedilemedi: " + upErr.message };

  revalidatePath("/panel", "layout");
  return { ok: "Bilgilerin güncellendi. 🐝" };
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
  if (next !== next2) return { error: "Yeni şifreler aynı değil." };

  // Mevcut şifreyi doğrula
  const { error: authErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: current,
  });
  if (authErr) return { error: "Mevcut şifren hatalı." };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) {
    const m = error.message.toLowerCase();
    if (m.includes("different")) return { error: "Yeni şifre eskisinden farklı olmalı." };
    return { error: "Şifre değiştirilemedi: " + error.message };
  }
  return { ok: "Şifren değiştirildi." };
}
