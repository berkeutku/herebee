"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; info?: string; email?: string; name?: string };

function trError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-posta veya şifre hatalı.";
  if (m.includes("email not confirmed"))
    return "E-postanı henüz onaylamadın. Gelen kutunu kontrol et.";
  if (m.includes("already registered")) return "Bu e-posta ile zaten bir hesap var.";
  if (m.includes("password")) return "Şifre en az 6 karakter olmalı.";
  if (m.includes("rate limit")) return "Çok fazla deneme yapıldı, biraz bekleyip tekrar dene.";
  return "Bir şeyler ters gitti: " + message;
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "E-posta ve şifre gerekli.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: trError(error.message), email };
  redirect("/panel");
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!name || !email || !password) return { error: "Tüm alanları doldur.", email, name };
  if (password.length < 6) return { error: "Şifre en az 6 karakter olmalı.", email, name };

  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });
  if (error) return { error: trError(error.message), email, name };

  // E-posta onayı kapalıysa oturum hemen açılır
  if (data.session) redirect("/panel");
  return {
    info: "Hesabın oluşturuldu! E-postana gelen onay bağlantısına tıkla, sonra giriş yap.",
    email,
    name,
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
