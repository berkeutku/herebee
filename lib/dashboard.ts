// Dashboard için türetilmiş görünüm verileri.
// Devamsızlık hesaplarının kendisi lib/data.ts'te; burada yalnızca gösterim için özetler var.
import type { Occurrence } from "./data";
import type { Course, Slot } from "./types";
import { istanbulParts, shiftDate, timeToMinutes } from "./time";

export type NextClass =
  | { kind: "now"; slot: Slot; course: Course; date: string; progress: number; minutesLeft: number }
  | { kind: "today"; slot: Slot; course: Course; date: string; minutesUntil: number }
  | { kind: "later"; slot: Slot; course: Course; date: string; daysAhead: number }
  | null;

/** Şu an süren ders, yoksa bugünün sıradaki dersi, yoksa önümüzdeki 7 günün ilk dersi. */
export function findNextClass(courses: Course[]): NextClass {
  const now = istanbulParts();
  const all = courses.flatMap((course) => course.hb_slots.map((slot) => ({ slot, course })));
  const today = all
    .filter((x) => x.slot.weekday === now.weekday)
    .sort((a, b) => a.slot.start_time.localeCompare(b.slot.start_time));

  for (const x of today) {
    const s = timeToMinutes(x.slot.start_time);
    const e = timeToMinutes(x.slot.end_time);
    if (now.minutes >= s && now.minutes < e) {
      return {
        kind: "now",
        ...x,
        date: now.date,
        progress: Math.round(((now.minutes - s) / Math.max(1, e - s)) * 100),
        minutesLeft: e - now.minutes,
      };
    }
  }
  const upcoming = today.find((x) => timeToMinutes(x.slot.start_time) > now.minutes);
  if (upcoming) {
    return {
      kind: "today",
      ...upcoming,
      date: now.date,
      minutesUntil: timeToMinutes(upcoming.slot.start_time) - now.minutes,
    };
  }
  for (let ahead = 1; ahead <= 7; ahead++) {
    const day = shiftDate(now.date, ahead);
    const first = all
      .filter((x) => x.slot.weekday === day.weekday)
      .sort((a, b) => a.slot.start_time.localeCompare(b.slot.start_time))[0];
    if (first) return { kind: "later", ...first, date: day.date, daysAhead: ahead };
  }
  return null;
}

export type WeekDay = {
  date: string;
  weekday: number;
  isToday: boolean;
  items: { status: "attended" | "missed" | "cancelled" | "open" | "upcoming" }[];
};

/** Bu haftanın (Pazartesi'den bugüne) katılım özeti ve gün gün durum. */
export function weekSummary(occ: Occurrence[], courses: Course[]) {
  const now = istanbulParts();
  const monday = shiftDate(now.date, -(now.weekday - 1)).date;
  const thisWeek = occ.filter((o) => o.date >= monday && o.started);

  const attended = thisWeek.filter((o) => o.record?.status === "attended").length;
  const missed = thisWeek.filter((o) => o.record?.status === "missed").length;
  const open = thisWeek.filter((o) => !o.record).length;
  const rate = attended + missed > 0 ? Math.round((attended / (attended + missed)) * 100) : null;

  const days: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const d = shiftDate(monday, i);
    const isFuture = d.date > now.date;
    const slots = courses.flatMap((c) => c.hb_slots).filter((s) => s.weekday === d.weekday);
    const items = slots.map((s) => {
      if (isFuture) return { status: "upcoming" as const };
      const o = occ.find((x) => x.slot.id === s.id && x.date === d.date);
      if (!o || !o.started) return { status: "upcoming" as const };
      return { status: (o.record?.status ?? "open") as WeekDay["items"][number]["status"] };
    });
    days.push({ date: d.date, weekday: d.weekday, isToday: d.date === now.date, items });
  }
  return { attended, missed, open, rate, days };
}

/** "45 dk" / "1 sa 20 dk" */
export function formatDuration(min: number) {
  if (min < 60) return `${min} dk`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} sa ${m} dk` : `${h} sa`;
}
