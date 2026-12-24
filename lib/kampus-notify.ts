import "server-only";
import { createAdminClient } from "./supabase/admin";
import { readPrefs } from "./notify-prefs";
import { sendToUser } from "./notify";
import { istanbulParts } from "./time";

/**
 * Kampüs bildirimi (yanıt ya da beğeni). Kişi Kampüs bildirimlerini kapattıysa gönderilmez.
 * Aynı (kişi, tür, ref, gün) için bir kez gider: beğenide bir gönderi için günde en fazla bir bildirim.
 */
export const notifyKampus = (toUserId: string, kind: "kampusReply" | "kampusLike", ref: string, msg: Msg) =>
  notifyOnce("kampus", toUserId, kind, ref, msg);

/** BOŞLUK bildirimi: masana biri oturdu ya da masada yeni mesaj var */
export const notifyGap = (toUserId: string, kind: "gapJoin" | "gapMessage", ref: string, msg: Msg) =>
  notifyOnce("bosluk", toUserId, kind, ref, msg);

type Msg = { title: string; body: string; url: string };

async function notifyOnce(pref: "kampus" | "bosluk", toUserId: string, kind: string, ref: string, msg: Msg) {
  try {
    const db = createAdminClient();
    const { data } = await db.auth.admin.getUserById(toUserId);
    if (!readPrefs(data.user?.user_metadata)[pref]) return;
    const { error } = await db
      .from("hb_notify_log")
      .insert({ user_id: toUserId, kind, ref, sent_on: istanbulParts().date, msg_index: 0 });
    if (error) return; // zaten gönderilmiş ya da günlük tablosu yok
    await sendToUser(db, toUserId, { ...msg, tag: `${kind}-${ref}` });
  } catch (e) {
    console.error(`[${pref}] bildirim gönderilemedi:`, (e as Error).message);
  }
}

/** Bildirimde gösterilecek kısa alıntı */
export const snippet = (s: string, n = 90) => {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? one.slice(0, n - 1) + "…" : one;
};
