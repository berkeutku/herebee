import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPushToUser } from "@/lib/push";
import { istanbulDate, istanbulNow, toMinutes } from "@/lib/time";

type Row = {
  id: string;
  start_time: string;
  end_time: string;
  courses: { id: string; name: string; user_id: string; classroom: string | null };
};

type Settings = {
  user_id: string;
  reminder_enabled: boolean;
  reminder_minutes: number;
  start_enabled: boolean;
};

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { day, minutes } = istanbulNow();
  const today = istanbulDate();

  const { data, error } = await admin
    .from("schedules")
    .select("id, start_time, end_time, courses!inner(id, name, user_id, classroom)")
    .eq("day_of_week", day);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = (data ?? []) as unknown as Row[];
  if (rows.length === 0) return NextResponse.json({ checked: 0, created: 0, pushed: 0 });

  const userIds = [...new Set(rows.map((r) => r.courses.user_id))];

  const { data: settingsData } = await admin
    .from("notification_settings")
    .select("user_id, reminder_enabled, reminder_minutes, start_enabled")
    .in("user_id", userIds);
  const settingsByUser = new Map(((settingsData ?? []) as unknown as Settings[]).map((s) => [s.user_id, s]));

  const { data: answeredData } = await admin
    .from("attendance")
    .select("schedule_id")
    .eq("lesson_date", today)
    .in("user_id", userIds);
  const answered = new Set(((answeredData ?? []) as unknown as { schedule_id: string }[]).map((a) => a.schedule_id));

  let created = 0;
  let pushed = 0;

  for (const row of rows) {
    const userId = row.courses.user_id;
    const settings = settingsByUser.get(userId) ?? {
      reminder_enabled: true,
      reminder_minutes: 10,
      start_enabled: true,
    };
    const start = toMinutes(row.start_time);
    const end = toMinutes(row.end_time);

    const candidates: { type: "hatirlatma" | "yoklama"; title: string; body: string; tag: string }[] = [];

    if (settings.reminder_enabled && minutes >= start - settings.reminder_minutes && minutes < start) {
      const left = start - minutes;
      candidates.push({
        type: "hatirlatma",
        title: "Buzz! 🐝",
        body: `${row.courses.name} dersin ${left} dakika sonra başlıyor${
          row.courses.classroom ? ` (${row.courses.classroom})` : ""
        }.`,
        tag: `hatirlatma-${row.id}`,
      });
    }

    if (
      settings.start_enabled &&
      minutes >= start &&
      minutes < Math.min(start + 20, end) &&
      !answered.has(row.id)
    ) {
      candidates.push({
        type: "yoklama",
        title: "Hey! Derse gittin mi? 🐝",
        body: `${row.courses.name} dersi başladı. Tek dokunuşla yanıtla.`,
        tag: `yoklama-${row.id}`,
      });
    }

    for (const c of candidates) {
      const { data: inserted, error: insertError } = await admin
        .from("notifications")
        .upsert(
          {
            user_id: userId,
            course_id: row.courses.id,
            schedule_id: row.id,
            lesson_date: today,
            type: c.type,
            title: c.title,
            body: c.body,
          },
          { onConflict: "schedule_id,lesson_date,type", ignoreDuplicates: true }
        )
        .select("id");

      // Daha önce gönderilmişse hiçbir satır dönmez, tekrar gönderme
      if (insertError || !inserted || inserted.length === 0) continue;

      created++;
      pushed += await sendPushToUser(userId, {
        title: c.title,
        body: c.body,
        url: "/dashboard",
        tag: c.tag,
      });
    }
  }

  return NextResponse.json({ checked: rows.length, created, pushed });
}