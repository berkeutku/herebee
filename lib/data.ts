import type { SupabaseClient } from "@supabase/supabase-js";
import type { Attendance, Course, Slot } from "./types";
import { isHolidayClass } from "./holidays";
import { istanbulParts, shiftDate, timeToMinutes } from "./time";

const SLOT_COLS = "hb_slots(id, course_id, weekday, start_time, end_time, room)";

/** Sütun henüz eklenmemiş mi (06 SQL çalıştırılmadıysa) */
export const missingColumn = (e: { message?: string; code?: string } | null) =>
  !!e && (e.code === "42703" || /column .* does not exist/i.test(e.message ?? ""));

/** Bu dönemin (arşivlenmemiş) dersleri */
export async function loadCourses(supabase: SupabaseClient) {
  const first = await supabase
    .from("hb_courses")
    .select(`id, name, code, color, absence_limit, created_at, term, ${SLOT_COLS}`)
    .eq("archived", false)
    .order("name");
  let data: unknown = first.data;
  let error = first.error;
  if (missingColumn(error)) {
    // Dönem sütunları yoksa eski davranış: tüm dersler
    const old = await supabase
      .from("hb_courses")
      .select(`id, name, code, color, absence_limit, created_at, ${SLOT_COLS}`)
      .order("name");
    data = old.data;
    error = old.error;
  }
  if (error) throw new Error(error.message);
  const courses = (data ?? []) as Course[];
  courses.forEach((c) => c.hb_slots.sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time)));
  return courses;
}

export async function loadAttendance(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("hb_attendance")
    .select("id, course_id, slot_id, class_date, status")
    .order("class_date", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Attendance[];
}

export type Occurrence = {
  slot: Slot;
  course: Course;
  date: string;
  record?: Attendance;
  started: boolean;
};

/**
 * Son `daysBack` gün + bugün içindeki ders oturumlarını çıkarır.
 * Ders eklenmeden önceki günler sayılmaz.
 */
export function occurrences(
  courses: Course[],
  attendance: Attendance[],
  daysBack: number,
  /** Ara verilen günler: o günlerin dersleri hiç yapılmamış sayılır */
  skipDay: (date: string) => boolean = () => false,
) {
  const now = istanbulParts();
  const recordMap = new Map(attendance.map((a) => [`${a.slot_id}|${a.class_date}`, a]));
  const result: Occurrence[] = [];

  for (let back = daysBack; back >= 0; back--) {
    const day = shiftDate(now.date, -back);
    if (skipDay(day.date)) continue;
    for (const course of courses) {
      const createdDate = istanbulParts(new Date(course.created_at)).date;
      if (day.date < createdDate) continue;
      for (const slot of course.hb_slots) {
        if (slot.weekday !== day.weekday) continue;
        // Resmi tatile denk gelen ders yapılmamış sayılır: listede ve hesaplarda yer almaz
        if (isHolidayClass(day.date, timeToMinutes(slot.start_time))) continue;
        const started = back > 0 || timeToMinutes(slot.start_time) <= now.minutes;
        result.push({
          slot,
          course,
          date: day.date,
          record: recordMap.get(`${slot.id}|${day.date}`),
          started,
        });
      }
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date) || a.slot.start_time.localeCompare(b.slot.start_time));
}

export type CourseStats = {
  course: Course;
  attended: number;
  missed: number;
  cancelled: number;
  remaining: number;
  level: "safe" | "warning" | "danger";
};

export function courseStats(courses: Course[], attendance: Attendance[]): CourseStats[] {
  return courses.map((course) => {
    const recs = attendance.filter((a) => a.course_id === course.id);
    const attended = recs.filter((r) => r.status === "attended").length;
    const missed = recs.filter((r) => r.status === "missed").length;
    const cancelled = recs.filter((r) => r.status === "cancelled").length;
    const remaining = course.absence_limit - missed;
    const level =
      remaining < 0 || (course.absence_limit > 0 && remaining === 0)
        ? "danger"
        : remaining <= Math.max(1, Math.floor(course.absence_limit * 0.25))
          ? "warning"
          : "safe";
    return { course, attended, missed, cancelled, remaining, level };
  });
}
