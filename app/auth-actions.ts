"use server";

import { redirect } from "next/navigation";
import { readProfile } from "@/lib/profile";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { loginEmail, normalizeUsername, USERNAME_DOMAIN, usernameError } from "@/lib/username";

export type AuthState = {
  error?: string;
  username?: string;
  university?: string;
  department?: string;
  grade?: string;
};

function trError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login") || m.includes("invalid credentials"))
    return "Kullanıcı adı veya şifre hatalı, Bee. Bir daha dene.";
  if (m.includes("already") || m.includes("exists")) return "Bu kullanıcı adı kapılmış, Bee. Başka bir tane dene.";
  if (m.includes("password")) return "Şifre en az 6 karakter olmalı.";
  if (m.includes("rate limit")) return "Çok hızlısın Bee. Biraz bekle, sonra tekrar dene.";
  return "Bir şeyler ters gitti 😵 " + message;
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "Kullanıcı adı ve şifre lazım, Bee.", username };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: loginEmail(username),
    password,
  });
  if (error) return { error: trError(error.message), username };
  redirect("/panel");
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const password = String(formData.get("password") ?? "");
  const password2 = String(formData.get("password2") ?? "");
  const profile = readProfile(formData);
  const back = { username, ...profile.value };

  const uErr = usernameError(username);
  if (uErr) return { error: uErr, ...back };
  if (profile.error) return { error: profile.error, ...back };
  if (password.length < 6) return { error: "Şifre en az 6 karakter olmalı.", ...back };
  if (password !== password2) return { error: "Şifreler birbirini tutmuyor, Bee.", ...back };

  // Hesabı sunucuda, onaylı olarak oluştur (hiç e-posta gönderilmez)
  const admin = createAdminClient();
  const { error: createErr } = await admin.auth.admin.createUser({
    email: `${username}@${USERNAME_DOMAIN}`,
    password,
    email_confirm: true,
    user_metadata: { username, ...profile.value },
  });
  if (createErr) return { error: trError(createErr.message), ...back };

  // Hemen giriş yap
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: `${username}@${USERNAME_DOMAIN}`,
    password,
  });
  if (error) return { error: trError(error.message), ...back };
  redirect("/panel");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
