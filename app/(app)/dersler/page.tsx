import Link from "next/link";
import DeleteCourseButton from "@/components/DeleteCourseButton";
import { createClient } from "@/lib/supabase/server";
import type { Course } from "@/lib/types";
import { DAY_NAMES, shortTime } from "@/lib/time";

export default async function CoursesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("courses")
    .select("id, name, instructor, classroom, course_type, absence_limit, schedules(id, day_of_week, start_time, end_time)")
    .order("created_at", { ascending: true });

  const { data: missedRows } = await supabase.from("attendance").select("course_id").eq("status", "gelmedi");

  const missedByCourse = new Map<string, number>();
  (missedRows ?? []).forEach((r) => {
    const id = r.course_id as string;
    missedByCourse.set(id, (missedByCourse.get(id) ?? 0) + 1);
  });

  const courses = (data ?? []) as unknown as Course[];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-heading text-3xl font-bold text-navy">Derslerim</h1>
        <Link href="/dersler/yeni" className="rounded-full bg-honey px-5 py-2 font-bold text-navy shadow hover:scale-105">
          + Ders ekle
        </Link>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-3xl bg-cream p-10 text-center text-navy/70">
          Henüz ders yok. Sağ üstten ilk dersini ekle.
        </div>
      ) : (
        <ul className="space-y-4">
          {courses.map((course) => {
            const slots = [...course.schedules].sort(
              (a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time)
            );
            const missed = missedByCourse.get(course.id) ?? 0;
            return (
              <li key={course.id} className="rounded-3xl bg-cream p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link href={`/dersler/${course.id}`} className="font-heading text-xl font-semibold text-navy hover:text-buzz">
                      {course.name}
                    </Link>
                    <p className="text-sm text-navy/60">
                      {[course.instructor, course.classroom].filter(Boolean).join(" • ") || "—"}
                    </p>
                  </div>
                  <DeleteCourseButton id={course.id} name={course.name} />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-buzz px-3 py-1 text-xs font-bold text-white">
                    {course.course_type === "teorik" ? "Teorik" : "Uygulama"}
                  </span>
                  <span className="rounded-full bg-honey/40 px-3 py-1 text-xs font-bold text-navy">
                    Devamsızlık: {missed} / {course.absence_limit}
                  </span>
                  {slots.map((s) => (
                    <span key={s.id} className="rounded-full bg-lavender px-3 py-1 text-xs font-bold text-buzz">
                      {DAY_NAMES[s.day_of_week]} {shortTime(s.start_time)}–{shortTime(s.end_time)}
                    </span>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}