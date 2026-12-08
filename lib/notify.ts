import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isStreakMilestone, messageAt, pickIndex, type NotifyKind } from "./messages";
import { sendPush, type PushMessage, type PushSub } from "./push";

/** Bu kullanıcıya bu kategoride en son gönderilen mesaj sıraları (tekrarı önlemek için). */
async function recentIndexes(db: SupabaseClient, userId: string, kind: NotifyKind) {
  const { data } = await db
    .from("hb_notify_log")
    .select("msg_index")
    .eq("user_id", userId)
    .eq("kind", kind)
    .order("created_at", { ascending: false })
    .limit(6);
  return (data ?? []).map((r) => r.msg_index as number);
}

/**
 * Kategoriden tekrar etmeyen bir mesaj seçer ve günlüğe yazar.
 * Aynı (kullanıcı, kategori, ref, gün) için ikinci kez çağrılırsa null döner:
 * böylece zamanlayıcı her dakika çalışsa bile bildirim bir kez gider.
 */
export async function claimMessage(
  db: SupabaseClient,
  opts: { userId: string; kind: NotifyKind; ref: string; date: string },
): Promise<string | null> {
  const index = pickIndex(opts.kind, await recentIndexes(db, opts.userId, opts.kind));
  const { error } = await db.from("hb_notify_log").insert({
    user_id: opts.userId,
    kind: opts.kind,
    ref: opts.ref,
    sent_on: opts.date,
    msg_index: index,
  });
  if (error) {
    // 23505 = zaten gönderilmiş. Diğer hatalar (ör. tablo yok) da güvenli tarafta kalıp göndermez.
    if (error.code !== "23505") console.error("[notify] günlük yazılamadı:", error.message);
    return null;
  }
  return messageAt(opts.kind, index);
}

/** Günlüğe yazmadan (kilit gerektirmeyen yerler için) tekrar etmeyen mesaj seçer. */
export async function softPick(
  db: SupabaseClient,
  opts: { userId: string; kind: NotifyKind; ref: string; date: string },
) {
  const index = pickIndex(opts.kind, await recentIndexes(db, opts.userId, opts.kind));
  // Günlüğe yazmayı dene (rotasyon için); çakışma veya tablo yoksa önemli değil.
  await db.from("hb_notify_log").upsert(
    { user_id: opts.userId, kind: opts.kind, ref: opts.ref, sent_on: opts.date, msg_index: index },
    { onConflict: "user_id,kind,ref,sent_on" },
  );
  return messageAt(opts.kind, index);
}

/** Kullanıcının tüm cihazlarına bildirim gönderir, geçersiz cihazları temizler. */
export async function sendToUser(db: SupabaseClient, userId: string, msg: PushMessage) {
  const { data: subs } = await db
    .from("hb_push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", userId);
  let sent = 0;
  for (const sub of (subs ?? []) as PushSub[]) {
    const r = await sendPush(sub, msg);
    if (r === "ok") sent++;
    if (r === "gone") await db.from("hb_push_subscriptions").delete().eq("id", sub.id);
  }
  return sent;
}

/**
 * "Derse gittin mi?" cevabından sonra gösterilecek mesaj.
 * Gittiyse: katılım veya (seri eşiğindeyse) akademik başarı.
 * Gitmediyse: devamsızlık artışı + kalan hak bilgisi.
 */
export async function answerReply(
  db: SupabaseClient,
  opts: { userId: string; courseId: string; slotId: string; date: string; status: "attended" | "missed" },
): Promise<{ title: string; body: string; kind: NotifyKind }> {
  const [{ data: course }, { data: recs }] = await Promise.all([
    db.from("hb_courses").select("name, absence_limit").eq("id", opts.courseId).maybeSingle(),
    db
      .from("hb_attendance")
      .select("course_id, status, class_date, answered_at")
      .eq("user_id", opts.userId)
      .order("class_date", { ascending: false })
      .order("answered_at", { ascending: false })
      .limit(200),
  ]);
  const name = course?.name ?? "Ders";
  const ref = `${opts.slotId}`;

  if (opts.status === "attended") {
    let streak = 0;
    for (const r of recs ?? []) {
      if (r.status === "cancelled") continue;
      if (r.status !== "attended") break;
      streak++;
    }
    if (isStreakMilestone(streak)) {
      const title = await softPick(db, { userId: opts.userId, kind: "success", ref, date: opts.date });
      return { kind: "success", title, body: `🔥 Üst üste ${streak} derse katıldın. ${name} ✓` };
    }
    const title = await softPick(db, { userId: opts.userId, kind: "attended", ref, date: opts.date });
    return { kind: "attended", title, body: `${name} · katılım kaydedildi ✓` };
  }

  const missed = (recs ?? []).filter((r) => r.course_id === opts.courseId && r.status === "missed").length;
  const limit = course?.absence_limit ?? 0;
  const left = limit - missed;
  const info =
    left < 0
      ? `⚠️ ${name}: sınırı ${-left} ders aştın.`
      : left === 0
        ? `⚠️ ${name}: devamsızlık hakkın bitti.`
        : `${name} · devamsızlık ${missed}/${limit} · ${left} hakkın kaldı`;
  const title = await softPick(db, { userId: opts.userId, kind: "missed", ref, date: opts.date });
  return { kind: "missed", title, body: info };
}
