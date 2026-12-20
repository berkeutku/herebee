import "server-only";
import QRCode from "qrcode";
import type { SupabaseClient } from "@supabase/supabase-js";
import { findUserByEmail } from "./recovery";
import { SITE_URL } from "./site";
import { normalizeUsername, USERNAME_DOMAIN, usernameError } from "./username";

// Davet bağlantısı: herebee.vercel.app/davet/kullaniciadi
// Bağlantıyla açılan kayıt formu davet edenin üniversite ve bölümünü hazır getirir.
// Kayıt olan kişinin hesabına yalnızca davet edenin kullanıcı adı yazılır (invited_by),
// davet edenin hesabında da kaç kişinin geldiği sayılır (hb_invites).

export type Inviter = {
  id: string;
  username: string;
  university: string;
  department: string;
  invites: number;
};

export function inviteUrl(username: string) {
  return `${SITE_URL}/davet/${encodeURIComponent(username)}`;
}

/** Davet bağlantısının karekodu (SVG). Harici servis kullanmaz, sunucuda üretilir. */
export function inviteQrSvg(url: string) {
  return QRCode.toString(url, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#211D2B", light: "#FFFFFF" },
  });
}

/** Bağlantıdaki kullanıcı adının gerçekten bir hesaba ait olup olmadığına bakar. */
export async function findInviter(admin: SupabaseClient, raw: string | undefined | null): Promise<Inviter | null> {
  const username = normalizeUsername(String(raw ?? ""));
  if (!username || usernameError(username)) return null;
  const user = await findUserByEmail(admin, `${username}@${USERNAME_DOMAIN}`).catch(() => null);
  if (!user) return null;
  const m = (user.user_metadata ?? {}) as Record<string, unknown>;
  const a = (user.app_metadata ?? {}) as Record<string, unknown>;
  return {
    id: user.id,
    username: String(m.username ?? username),
    university: String(m.university ?? ""),
    department: String(m.department ?? ""),
    invites: Number(a.hb_invites ?? 0) || 0,
  };
}

/** Davetle gelen yeni hesap davet edenin sayacına eklenir. Hata olursa kayıt yine de tamamlanır. */
export async function creditInvite(admin: SupabaseClient, inviter: Inviter) {
  await admin.auth.admin
    .updateUserById(inviter.id, { app_metadata: { hb_invites: inviter.invites + 1 } })
    .catch(() => null);
}
