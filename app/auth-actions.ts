"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import {
  findUserByEmail,
  hashRecoveryCode,
  issueRecoveryCode,
  lockedMinutes,
  newRecoveryCode,
  nextFail,
  RECOVERY_COOKIE,
  recoveryMeta,
  verifyRecoveryCode,
} from "@/lib/recovery";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { termOf } from "@/lib/term";
import { istanbulParts } from "@/lib/time";
import { readProfile } from "@/lib/profile";
import { botCheck, recordSignup, signupBlocked } from "@/lib/signup-guard";
import { removePhotos } from "@/lib/kampus";
import { createAdminClient } from "@/lib/supabase/admin";
import { creditInvite, findInviter } from "@/lib/invite";
import { createClient } from "@/lib/supabase/server";
import { loginEmail, normalizeUsername, USERNAME_DOMAIN, usernameError } from "@/lib/username";

export type AuthState = {
  error?: string;
  ref?: string;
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
  return "Bir şeyler ters gitti " + message;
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
  const ref = normalizeUsername(String(formData.get("ref") ?? ""));
  const back = { username, ref: ref || undefined, ...profile.value };

  const uErr = usernameError(username);
  if (uErr) return { error: uErr, ...back };
  if (profile.error) return { error: profile.error, ...back };
  if (password.length < 6) return { error: "Şifre en az 6 karakter olmalı.", ...back };
  if (password !== password2) return { error: "Şifreler birbirini tutmuyor, Bee.", ...back };

  // Sahte hesap koruması
  const bot = botCheck(formData);
  if (bot) return { error: bot, ...back };
  const blocked = await signupBlocked();
  if (blocked) return { error: blocked, ...back };

  // Hesabı sunucuda, onaylı olarak oluştur (hiç e-posta gönderilmez).
  // Şifre kurtarma kodu da şimdi üretilir; veritabanına yalnızca özeti yazılır.
  const code = newRecoveryCode();
  const admin = createAdminClient();
  // Davet bağlantısıyla geldiyse: davet eden gerçek bir hesap mı (ve kendisi değil mi)?
  const inviter = ref && ref !== username ? await findInviter(admin, ref) : null;
  const { error: createErr } = await admin.auth.admin.createUser({
    email: `${username}@${USERNAME_DOMAIN}`,
    password,
    email_confirm: true,
    user_metadata: {
      username,
      ...profile.value,
      grade_term: termOf(istanbulParts().date).key,
      ...(inviter ? { invited_by: inviter.username } : {}),
    },
    app_metadata: { hb_recovery: hashRecoveryCode(code), hb_recovery_at: new Date().toISOString() },
  });
  if (createErr) return { error: trError(createErr.message), ...back };
  await recordSignup();
  if (inviter) await creditInvite(admin, inviter);

  // Hemen giriş yap
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: `${username}@${USERNAME_DOMAIN}`,
    password,
  });
  if (error) return { error: trError(error.message), ...back };
  await showRecoveryCodeOnce(code);
  redirect("/panel/kurtarma");
}

/** Kodu bir kez göstermek için kısa ömürlü, yalnızca sunucunun okuyabildiği bir çereze koyar. */
async function showRecoveryCodeOnce(code: string) {
  (await cookies()).set(RECOVERY_COOKIE, code, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15,
  });
}

/** Kurtarma kodu ekranında "Kaydettim": kod çerezden silinir, bir daha gösterilmez. */
export async function confirmRecoverySaved() {
  (await cookies()).delete(RECOVERY_COOKIE);
  redirect("/panel");
}

/** Giriş yapmış kullanıcı için yeni kurtarma kodu (eskisi geçersiz olur). */
export async function regenerateRecoveryCode() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");
  const code = await issueRecoveryCode(createAdminClient(), user.id);
  await showRecoveryCodeOnce(code);
  redirect("/panel/kurtarma");
}

export type ResetState = { error?: string; username?: string };

/** Şifremi unuttum: kullanıcı adı + kurtarma kodu ile yeni şifre. Başarılı olunca yeni kod verilir. */
export async function resetPassword(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const code = String(formData.get("code") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const password2 = String(formData.get("password2") ?? "");
  const back = { username };
  if (!username || !code) return { error: "Kullanıcı adını ve kurtarma kodunu yaz, Bee.", ...back };
  if (password.length < 6) return { error: "Yeni şifre en az 6 karakter olmalı.", ...back };
  if (password !== password2) return { error: "Yeni şifreler birbirini tutmuyor, Bee.", ...back };

  const wrong = "Kullanıcı adı veya kurtarma kodu hatalı.";
  const admin = createAdminClient();
  const user = await findUserByEmail(admin, loginEmail(username));
  if (!user) return { error: wrong, ...back };
  const meta = recoveryMeta(user);
  const locked = lockedMinutes(meta);
  if (locked) return { error: `Çok fazla yanlış deneme. ${locked} dakika sonra tekrar dene.`, ...back };
  if (!meta.hb_recovery) {
    return {
      error: "Bu hesap için kurtarma kodu oluşturulmamış. Şifreni hatırlıyorsan giriş yapıp Profil'den kod oluştur.",
      ...back,
    };
  }
  if (!verifyRecoveryCode(code, meta.hb_recovery)) {
    await admin.auth.admin.updateUserById(user.id, { app_metadata: { hb_reset_fail: nextFail(meta) } });
    return { error: wrong, ...back };
  }

  // Doğru: şifreyi değiştir, kullanılan kodu iptal edip yenisini ver, giriş yap
  const newCode = await issueRecoveryCode(admin, user.id, { password });
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: user.email!, password });
  if (error) return { error: trError(error.message), ...back };
  await showRecoveryCodeOnce(newCode);
  redirect("/panel/kurtarma?sifirlandi=1");
}

export type DeleteState = { error?: string };

/** Hesabı ve tüm verileri kalıcı olarak siler (ders, saat, yoklama, bildirim kayıtları). */
export async function deleteAccount(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "")
    .trim()
    .toLocaleUpperCase("tr-TR");
  if (confirm !== "SİL") return { error: "Onay için kutuya SİL yaz." };
  if (!password) return { error: "Şifreni yaz." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) redirect("/giris");

  // Şifreyi, mevcut oturuma dokunmayan ayrı bir istemciyle doğrula
  const check = createPlainClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: pwErr } = await check.auth.signInWithPassword({ email: user.email, password });
  if (pwErr) return { error: "Şifre hatalı." };

  // Kampüs fotoğrafları tablo değil dosya olduğu için ayrıca silinir
  const admin = createAdminClient();
  const { data: pics } = await admin
    .from("hb_posts")
    .select("image_path,thumb_path")
    .eq("user_id", user.id)
    .not("image_path", "is", null);
  await removePhotos((pics ?? []).flatMap((r) => [r.image_path as string, r.thumb_path as string]));

  // Kullanıcı silinince bağlı tüm tablolar (on delete cascade) kendiliğinden temizlenir
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: "Hesap silinemedi: " + error.message };
  await supabase.auth.signOut().catch(() => {});
  redirect("/giris?silindi=1");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
