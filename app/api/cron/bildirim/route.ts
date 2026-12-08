import { NextResponse, type NextRequest } from "next/server";
import { createAnswerToken } from "@/lib/answer-token";
import { sendPush, type PushSub } from "@/lib/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { istanbulParts, timeToMinutes } from "@/lib/time";

// Ders başladıktan kaç dakika sonra "Derse gittin mi?" sorulsun
const DELAY_MIN = Number(process.env.NOTIFY_DELAY_MIN ?? 10);

type SlotRow = {
  id: string;
  user_id: string;
  course_id: string;
  start_time: string;
  end_time: string;
  room: string | null;
  hb_courses: { name: string; created_at: string } | null;
};

/**
 * Zamanlayıcı bu adresi birkaç dakikada bir çağırır.
 * Şu an devam eden ve henüz sorulmamış derslerin sahiplerine bildirim gönderir.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  const key = request.nextUrl.searchParams.get("key");
  if (!secret || (auth !== `Bearer ${secret}` && key !== secret)) {
    return NextResponse.json({ error: "yetkisiz" }, { status: 401 });
  }

  const db = createAdminClient();
  const now = istanbulParts();

  const { data: slots, error } = await db
    .from("hb_slots")
    .select("id, user_id, course_id, start_time, end_time, room, hb_courses(name, created_at)")
    .eq("weekday", now.weekday);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Şu an "sorma aralığında" olan dersler: başlangıç + gecikme <= şimdi < bitiş
  const due = (slots as unknown as SlotRow[]).filter((s) => {
    if (!s.hb_courses) return false;
    const start = timeToMinutes(s.start_time) + DELAY_MIN;
    const end = Math.max(timeToMinutes(s.end_time), start + 1);
    return now.minutes >= start && now.minutes < end;
  });

  const result = { date: now.date, checked: due.length, sent: 0, skipped: 0, removedDevices: 0 };
  if (due.length === 0) return NextResponse.json(result);

  const slotIds = due.map((s) => s.id);
  const [{ data: answered }, { data: alreadySent }] = await Promise.all([
    db.from("hb_attendance").select("slot_id").eq("class_date", now.date).in("slot_id", slotIds),
    db.from("hb_notifications_sent").select("slot_id").eq("class_date", now.date).in("slot_id", slotIds),
  ]);
  const skip = new Set([...(answered ?? []), ...(alreadySent ?? [])].map((r) => r.slot_id));

  for (const slot of due) {
    if (skip.has(slot.id)) {
      result.skipped++;
      continue;
    }

    // Önce "gönderildi" kaydı: iki zamanlayıcı aynı anda çalışsa bile tek bildirim gider
    const { error: lockErr } = await db
      .from("hb_notifications_sent")
      .insert({ slot_id: slot.id, class_date: now.date, user_id: slot.user_id });
    if (lockErr) {
      result.skipped++;
      continue;
    }

    const { data: subs } = await db
      .from("hb_push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", slot.user_id);

    const token = createAnswerToken({ u: slot.user_id, s: slot.id, c: slot.course_id, d: now.date });
    const course = slot.hb_courses!.name;
    const time = slot.start_time.slice(0, 5);

    for (const sub of (subs ?? []) as PushSub[]) {
      const r = await sendPush(sub, {
        title: "Derse gittin mi? 🐝",
        body: `${course} · ${time}${slot.room ? ` · ${slot.room}` : ""}`,
        tag: `${slot.id}-${now.date}`,
        url: "/panel",
        token,
      });
      if (r === "ok") result.sent++;
      if (r === "gone") {
        await db.from("hb_push_subscriptions").delete().eq("id", sub.id);
        result.removedDevices++;
      }
    }
  }

  return NextResponse.json(result);
}
