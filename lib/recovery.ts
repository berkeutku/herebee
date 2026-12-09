import "server-only";
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";

// Şifre kurtarma kodu: e-posta olmadan şifre sıfırlamanın tek yolu.
// Kod yalnızca bir kez, oluşturulduğu anda gösterilir; veritabanında sadece özeti (scrypt) tutulur.
// Özet, kullanıcının değiştiremediği app_metadata'da saklanır.

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // karışan harfler (0/O, 1/I/L) yok
export const RECOVERY_COOKIE = "hb_rc";
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

export function newRecoveryCode() {
  const chars = Array.from({ length: 16 }, () => ALPHABET[randomInt(ALPHABET.length)]);
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join("")).join("-");
}

const normalize = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function hashRecoveryCode(code: string) {
  const salt = randomBytes(16);
  const hash = scryptSync(normalize(code), salt, 32);
  return `s1$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyRecoveryCode(code: string, stored: string | undefined) {
  if (!stored) return false;
  const [v, saltHex, hashHex] = stored.split("$");
  if (v !== "s1" || !saltHex || !hashHex) return false;
  const want = Buffer.from(hashHex, "hex");
  const got = scryptSync(normalize(code), Buffer.from(saltHex, "hex"), want.length);
  return timingSafeEqual(want, got);
}

export type RecoveryMeta = {
  hb_recovery?: string;
  hb_recovery_at?: string;
  hb_reset_fail?: { n: number; until?: string } | null;
};

export function recoveryMeta(user: Pick<User, "app_metadata"> | null | undefined): RecoveryMeta {
  return (user?.app_metadata ?? {}) as RecoveryMeta;
}

/** Yeni bir kod üretir, özetini kaydeder ve kodu döndürür (yalnızca bir kez gösterilmek üzere). */
export async function issueRecoveryCode(admin: SupabaseClient, userId: string, extra: Record<string, unknown> = {}) {
  const code = newRecoveryCode();
  const { error } = await admin.auth.admin.updateUserById(userId, {
    ...extra,
    app_metadata: { hb_recovery: hashRecoveryCode(code), hb_recovery_at: new Date().toISOString(), hb_reset_fail: null },
  });
  if (error) throw new Error(error.message);
  return code;
}

/** Kullanıcı adının iç adresinden hesabı bulur (sayfa sayfa). */
export async function findUserByEmail(admin: SupabaseClient, email: string): Promise<User | null> {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
  return null;
}

/** Çok fazla yanlış denemede hesabı bir süre kilitler (kaba kuvvet denemelerine karşı). */
export function lockedMinutes(meta: RecoveryMeta) {
  const until = meta.hb_reset_fail?.until ? Date.parse(meta.hb_reset_fail.until) : 0;
  return until > Date.now() ? Math.ceil((until - Date.now()) / 60000) : 0;
}

export function nextFail(meta: RecoveryMeta): RecoveryMeta["hb_reset_fail"] {
  const n = (lockedMinutes(meta) ? 0 : (meta.hb_reset_fail?.n ?? 0)) + 1;
  return n >= MAX_FAILS ? { n: 0, until: new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() } : { n };
}
