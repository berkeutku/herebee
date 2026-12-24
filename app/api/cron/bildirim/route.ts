import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAnswerToken } from "@/lib/answer-token";
import { missingColumn } from "@/lib/data";
import { holidayOn, isHolidayClass } from "@/lib/holidays";
import { pickIndex, messageAt, type NotifyKind } from "@/lib/messages";
import { kindLabel } from "@/lib/events";
import { recordHeartbeat } from "@/lib/heartbeat";
import { claimMessage, sendToUser } from "@/lib/notify";
import { inExamMode, readPrefs } from "@/lib/notify-prefs";
import { isPausedOn, readPauses, type Pause } from "@/lib/pause";
import { createAdminClient } from "@/lib/supabase/admin";
import { istanbulParts, shiftDate, timeToMinutes } from "@/lib/time";

// Ders başladıktan kaç dakika sonra "Derse gittin mi?" sorulsun
const DELAY_MIN = Number(process.env.NOTIFY_DELAY_MIN ?? 10);

// Günlük bildirim saat aralıkları (İstanbul saati, dakika cinsinden)
const MORNING = [7 * 60 + 30, 9 * 60 + 30]; // 07:30 - 09:30
const NUDGE = [18 * 60, 21 * 60]; // 18:00 - 21:00 (uzun süredir yok)
const WEEKLY = [19 * 60, 22 * 60]; // Pazar 19:00 - 22:00
const EVENT_EVE = [19 * 60, 22 * 60]; // Sınavdan bir gün önce 19:00 - 22:00

type SlotRow = {
  id: string;
  user_id: string;
  course_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  room: string | null;
  hb_courses: { name: string; created_at: string; archived?: boolean } | null;
};

const hm = (t: string) => t.slice(0, 5);
const info = (s: SlotRow) => `${s.hb_courses!.name} · ${hm(s.start_time)}${s.room ? ` · ${s.room}` : ""}`;
const inRange = (m: number, [a, b]: number[]) => m >= a && m < b;

/**
 * Zamanlayıcı (Supabase cron) bu adresi her dakika çağırır. Her çalışma hb_cron_heartbeat'e yazılır;
 * /api/durum bu kayda bakarak zamanlayıcının durup durmadığını söyler.
 * Her bildirim türü kendi saat aralığında ve günde bir kez gider.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  const key = request.nextUrl.searchParams.get("key");
  if (!secret || (auth !== `Bearer ${secret}` && key !== secret)) {
    return NextResponse.json({ error: "yetkisiz" }, { status: 401 });
  }

  const db = createAdminClient();
  // Test için: ?at=2026-12-08T08:00:00+03:00 ile belirli bir anı taklit et (yalnızca CRON_SECRET ile)
  const at = request.nextUrl.searchParams.get("at");
  const atDate = at ? new Date(at) : new Date();
  if (Number.isNaN(atDate.getTime())) return NextResponse.json({ error: "geçersiz at" }, { status: 400 });
  const now = istanbulParts(atDate);
  const result: Record<string, number | string> = { date: now.date, sent: 0 };
  const count = (k: string, n: number) => {
    result[k] = Number(result[k] ?? 0) + n;
    result.sent = Number(result.sent) + n;
  };

  // BOŞLUK: biten masaların sohbetini sil (supabase/12 çalışmadıysa hata sessizce geçilir)
  if (!at) await db.rpc("hb_gap_cleanup");

  // Sadece bildirim açmış kullanıcılarla ilgilen
  const { data: subRows, error: subErr } = await db.from("hb_push_subscriptions").select("user_id");
  if (subErr) return NextResponse.json({ error: subErr.message }, { status: 500 });
  const userIds = [...new Set((subRows ?? []).map((r) => r.user_id as string))];
  if (userIds.length === 0) {
    if (!at) await recordHeartbeat(db, { ...result, users: 0 });
    return NextResponse.json({ ...result, users: 0 });
  }

  const cols = "id, user_id, course_id, weekday, start_time, end_time, room";
  const first = await db
    .from("hb_slots")
    .select(`${cols}, hb_courses(name, created_at, archived)`)
    .in("user_id", userIds);
  let allSlots: unknown = first.data;
  let error = first.error;
  if (missingColumn(error)) {
    const old = await db.from("hb_slots").select(`${cols}, hb_courses(name, created_at)`).in("user_id", userIds);
    allSlots = old.data;
    error = old.error;
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // Arşivlenmiş (geçen dönemin) dersleri için bildirim gitmez
  const slots = (allSlots as unknown as SlotRow[]).filter((s) => s.hb_courses && !s.hb_courses.archived);
  // Resmi tatile denk gelen dersler için hatırlatma ve "Derse gittin mi?" gitmez
  const holiday = holidayOn(now.date);
  if (holiday) result.holiday = holiday.name;
  const todays = slots.filter(
    (s) => s.weekday === now.weekday && !isHolidayClass(now.date, timeToMinutes(s.start_time)),
  );

  // Kullanıcı tercihleri (bildirim ayarları, sınav modu)
  const metas = new Map<string, Record<string, unknown>>();
  await Promise.all(
    userIds.map(async (id) => {
      const { data } = await db.auth.admin.getUserById(id);
      metas.set(id, (data.user?.user_metadata ?? {}) as Record<string, unknown>);
    }),
  );

  // Sınav ve ödev kayıtları: bugün ve yarın (tablo yoksa boş)
  const tomorrow = shiftDate(now.date, 1).date;
  const { data: evRows } = await db
    .from("hb_events")
    .select("id, user_id, course_name, kind, on_date, at_time, place")
    .in("user_id", userIds)
    .in("on_date", [now.date, tomorrow]);
  const events = (evRows ?? []) as {
    id: string;
    user_id: string;
    course_name: string;
    kind: string;
    on_date: string;
    at_time: string | null;
    place: string | null;
  }[];

  // Derslere ara verenler: ara süresince ders bildirimleri gitmez (sınav hatırlatmaları gider)
  const pausesOf = new Map<string, Pause[]>(userIds.map((id) => [id, readPauses(metas.get(id))]));
  const pausedToday = new Set(userIds.filter((id) => isPausedOn(pausesOf.get(id) ?? [], now.date)));
  if (pausedToday.size) result.paused = pausedToday.size;
  const active = todays.filter((s) => !pausedToday.has(s.user_id));

  // ---- 3. Ders başladığında: "Derse gittin mi?" (mevcut mekanizma) ----
  await askAttendance(db, active, now, count);

  for (const userId of userIds) {
    const meta = metas.get(userId) ?? {};
    const prefs = readPrefs(meta);
    const mine = active.filter((s) => s.user_id === userId).sort((a, b) => a.start_time.localeCompare(b.start_time));

    // ---- 1, 2, 8. Ders öncesi: 15 dk, 5 dk ve günün son dersi ----
    if (prefs.pre) {
      for (const [i, s] of mine.entries()) {
        const start = timeToMinutes(s.start_time);
        let kind: NotifyKind | null = null;
        let when = "";
        if (inRange(now.minutes, [start - 15, start - 5])) {
          const isLast = i === mine.length - 1 && mine.length > 1;
          kind = isLast ? "lastClass" : "pre15";
          when = isLast ? "günün son dersi, 15 dk sonra" : "15 dk sonra";
        } else if (inRange(now.minutes, [start - 5, start])) {
          kind = "pre5";
          when = "5 dk sonra başlıyor";
        }
        if (!kind) continue;
        const title = await claimMessage(db, { userId, kind, ref: s.id, date: now.date });
        if (!title) continue;
        count(
          kind,
          await sendToUser(db, userId, { title, body: `${info(s)} · ${when}`, tag: `${kind}-${s.id}`, url: "/panel" }),
        );
      }
    }

    // ---- 4, 9, 10. Sabah: pazartesi / cuma / sınav haftası özel havuzları ----
    if (prefs.morning && mine.length > 0 && inRange(now.minutes, MORNING)) {
      const first = mine[0];
      if (timeToMinutes(first.start_time) > now.minutes) {
        const kind: NotifyKind = inExamMode(meta, now.date)
          ? "exam"
          : now.weekday === 1
            ? "monday"
            : now.weekday === 5
              ? "friday"
              : "morning";
        const title = await claimMessage(db, { userId, kind, ref: "gun", date: now.date });
        if (title) {
          const body = `Bugün ${mine.length} dersin var. İlki: ${first.hb_courses!.name} · ${hm(first.start_time)}`;
          count(kind, await sendToUser(db, userId, { title, body, tag: "herebee-sabah", url: "/panel" }));
        }
      }
    }

    // ---- 13, 14. Sınav ve ödev: bir gün önce akşam, o gün sabah ----
    if (prefs.events) {
      for (const e of events.filter((x) => x.user_id === userId)) {
        const detail = [e.at_time ? hm(e.at_time) : null, e.place].filter(Boolean).join(" · ");
        const what = `${kindLabel(e.kind)}: ${e.course_name}`;
        if (e.on_date === tomorrow && inRange(now.minutes, EVENT_EVE)) {
          const title = await claimMessage(db, { userId, kind: "eventTomorrow", ref: e.id, date: now.date });
          if (title) {
            const body = `Yarın ${what}${detail ? ` · ${detail}` : ""}`;
            count(
              "eventTomorrow",
              await sendToUser(db, userId, { title, body, tag: `ev-${e.id}`, url: "/panel/program/takvim" }),
            );
          }
        }
        const notPassed = !e.at_time || timeToMinutes(e.at_time) > now.minutes;
        if (e.on_date === now.date && inRange(now.minutes, MORNING) && notPassed) {
          const title = await claimMessage(db, { userId, kind: "eventToday", ref: e.id, date: now.date });
          if (title) {
            const body = `Bugün ${what}${detail ? ` · ${detail}` : ""}`;
            count(
              "eventToday",
              await sendToUser(db, userId, { title, body, tag: `ev-${e.id}`, url: "/panel/program/takvim" }),
            );
          }
        }
      }
    }

    const all = slots.filter((s) => s.user_id === userId);
    if (all.length === 0) continue;

    // ---- 11. Haftalık değerlendirme: pazar akşamı ----
    if (prefs.weekly && now.weekday === 7 && inRange(now.minutes, WEEKLY)) {
      const stats = await weekStats(db, userId, all, now, pausesOf.get(userId) ?? []);
      if (stats.total > 0) {
        const title = await claimMessage(db, { userId, kind: "weekly", ref: "hafta", date: now.date });
        if (title) {
          const body = `Bu hafta: ✓ ${stats.attended} gittin · ✗ ${stats.missed} kaçırdın${stats.unanswered ? ` · ${stats.unanswered} cevapsız` : ""}`;
          count(
            "weekly",
            await sendToUser(db, userId, { title, body, tag: "herebee-hafta", url: "/panel/devamsizlik" }),
          );
        }
      }
    }

    // ---- 7. Uzun süredir derse katılmayan: 7 gündür hiç "gittim" yoksa, en fazla 4 günde bir ----
    if (prefs.nudge && !pausedToday.has(userId) && inRange(now.minutes, NUDGE)) {
      const stats = await weekStats(db, userId, all, now, pausesOf.get(userId) ?? []);
      if (stats.total >= 2 && stats.attended === 0) {
        const since = new Date(Date.now() - 4 * 864e5).toISOString();
        const { data: recent } = await db
          .from("hb_notify_log")
          .select("id")
          .eq("user_id", userId)
          .eq("kind", "longAbsent")
          .gte("created_at", since)
          .limit(1);
        if (!recent?.length) {
          const title = await claimMessage(db, { userId, kind: "longAbsent", ref: "gun", date: now.date });
          if (title) {
            count(
              "longAbsent",
              await sendToUser(db, userId, {
                title,
                body: "Son 7 günde hiç “gittim” demedin. Programına bir göz at.",
                tag: "herebee-kayip",
                url: "/panel",
              }),
            );
          }
        }
      }
    }
  }

  // Test çağrıları (?at=) gerçek çalışma sayılmaz
  if (!at) await recordHeartbeat(db, { ...result, users: userIds.length });
  return NextResponse.json({ ...result, users: userIds.length });
}

/** Mevcut "Derse gittin mi?" bildirimi: ders başladıktan DELAY_MIN dakika sonra, bir kez. */
async function askAttendance(
  db: SupabaseClient,
  todays: SlotRow[],
  now: ReturnType<typeof istanbulParts>,
  count: (k: string, n: number) => void,
) {
  const due = todays.filter((s) => {
    const start = timeToMinutes(s.start_time) + DELAY_MIN;
    const end = Math.max(timeToMinutes(s.end_time), start + 1);
    return now.minutes >= start && now.minutes < end;
  });
  if (due.length === 0) return;

  const ids = due.map((s) => s.id);
  const [{ data: answered }, { data: alreadySent }] = await Promise.all([
    db.from("hb_attendance").select("slot_id").eq("class_date", now.date).in("slot_id", ids),
    db.from("hb_notifications_sent").select("slot_id").eq("class_date", now.date).in("slot_id", ids),
  ]);
  const skip = new Set([...(answered ?? []), ...(alreadySent ?? [])].map((r) => r.slot_id));

  for (const s of due) {
    if (skip.has(s.id)) continue;
    // Önce "gönderildi" kaydı: iki zamanlayıcı aynı anda çalışsa bile tek bildirim gider
    const { error: lockErr } = await db
      .from("hb_notifications_sent")
      .insert({ slot_id: s.id, class_date: now.date, user_id: s.user_id });
    if (lockErr) continue;

    // Espri havuzu: günlük tablosu yoksa bile soru mutlaka gider
    const title =
      (await claimMessage(db, { userId: s.user_id, kind: "start", ref: s.id, date: now.date })) ??
      messageAt("start", pickIndex("start"));
    const token = createAnswerToken({ u: s.user_id, s: s.id, c: s.course_id, d: now.date });
    count(
      "start",
      await sendToUser(db, s.user_id, {
        title,
        body: `${info(s)} · Derse gittin mi?`,
        tag: `${s.id}-${now.date}`,
        url: "/panel",
        token,
      }),
    );
  }
}

/** Son 7 günün (bugün dahil, bitmiş dersler) katılım özeti. */
async function weekStats(
  db: SupabaseClient,
  userId: string,
  slots: SlotRow[],
  now: ReturnType<typeof istanbulParts>,
  pauses: Pause[] = [],
) {
  const today = now.date;
  const from = shiftDate(today, -6).date;
  const { data: recs } = await db
    .from("hb_attendance")
    .select("slot_id, class_date, status")
    .eq("user_id", userId)
    .gte("class_date", from)
    .lte("class_date", today);
  const answeredKeys = new Set((recs ?? []).map((r) => `${r.slot_id}|${r.class_date}`));
  const attended = (recs ?? []).filter((r) => r.status === "attended").length;
  const missed = (recs ?? []).filter((r) => r.status === "missed").length;

  // Bu hafta olması gereken ders sayısı (ders eklenmeden önceki günler hariç)
  let total = 0;
  let unanswered = 0;
  const nowMin = now.minutes;
  for (let back = 6; back >= 0; back--) {
    const day = shiftDate(today, -back);
    if (isPausedOn(pauses, day.date)) continue;
    for (const s of slots) {
      if (s.weekday !== day.weekday) continue;
      const created = istanbulParts(new Date(s.hb_courses!.created_at)).date;
      if (day.date < created) continue;
      if (back === 0 && timeToMinutes(s.end_time) > nowMin) continue;
      if (isHolidayClass(day.date, timeToMinutes(s.start_time))) continue;
      total++;
      if (!answeredKeys.has(`${s.id}|${day.date}`)) unanswered++;
    }
  }
  return { total, attended, missed, unanswered };
}
