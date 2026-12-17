import "server-only";
import { createAdminClient } from "./supabase/admin";
import { readPrefs } from "./notify-prefs";
import { sendToUser } from "./notify";
import { istanbulParts } from "./time";

/**
 * Kampüs bildirimi (yanıt ya da beğeni). Kişi Kampüs bildirimlerini kapattıysa gönderilmez.
 * Aynı (kişi, tür, ref, gün) için bir kez gider: beğenide bir gönderi için günde en fazla bir bildirim.
 */
export async function notifyKampus(
  toUserId: string,
  kind: "kampusReply" | "kampusLike",
  ref: string,
  msg: { title: string; body: string; url: string },
) {
  try {
    const db = createAdminClient();
    const { data } = await db.auth.admin.getUserById(toUserId);
    if (!readPrefs(data.user?.user_metadata).kampus) return;
    const { error } = await db
      .from("hb_notify_log")
      .insert({ user_id: toUserId, kind, ref, sent_on: istanbulParts().date, msg_index: 0 });
    if (error) return; // zaten gönderilmiş ya da günlük tablosu yok
    await sendToUser(db, toUserId, { ...msg, tag: `${kind}-${ref}` });
  } catch (e) {
    console.error("[kampus] bildirim gönderilemedi:", (e as Error).message);
  }
}

/** Bildirimde gösterilecek kısa alıntı */
export const snippet = (s: string, n = 90) => {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? one.slice(0, n - 1) + "…" : one;
};
