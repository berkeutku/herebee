import Link from "next/link";
import { notFound } from "next/navigation";
import AttendanceButtons from "@/components/AttendanceButtons";
import { createClient } from "@/lib/supabase/server";
import type { Attendance, Course } from "@/lib/types";
import { DAY_NAMES, formatDate, shortTime } from "@/lib/time";

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("courses")
    .select("id, name, instructor, classroom, course_type, absence_limit, schedules(id, day_of_week, start_time, end_time)")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const course = data as unknown as Course;

  const { data: rows } = await supabase
    .from("attendance")
    .select("id, course_id, schedule_id, lesson_date, status, edited")
    .eq("course_id", id)
    .order("lesson_date", { ascending: false });

  const records = (rows ?? []) as Attendance[];
  const slotById = new Map(course.schedules.map((s) => [s.id, s]));

  const attended = records.filter((r) => r.status === "geldi").length;
  const missed = records.filter((r) => r.status === "gelmedi").length;
  const answered = attended + missed;
  const rate = answered === 0 ? null : Math.round((attended / answered) * 100);
  const remaining = course.absence_limit - missed;
  const usedPercent = course.absence_limit === 0 ? 100 : Math.min(100, Math.round((missed / course.absence_limit) * 100));

  return (
    <div className="space-y-6">
      <Link href="/dersler" className="text-sm font-bold text-buzz hover:underline">
        ← Derslerim
      </Link>

      <div>
        <h1 className="font-heading text-3xl font-bold text-navy">{course.name}</h1>
        <p className="text-navy/60">
          {[course.instructor, course.classroom].filter(Boolean).join(" • ") || "—"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[...course.schedules]
            .sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time))
            .map((s) => (
              <span key={s.id} className="rounded-full bg-lavender px-3 py-1 text-xs font-bold text-buzz">
                {DAY_NAMES[s.day_of_week]} {shortTime(s.start_time)}–{shortTime(s.end_time)}
              </span>
            ))}
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-3xl bg-cream p-5 shadow-sm">
          <p className="text-sm font-bold text-navy/60">Katıldığın</p>
          <p className="font-heading text-4xl font-bold text-success">{attended}</p>
        </div>
        <div className="rounded-3xl bg-cream p-5 shadow-sm">
          <p className="text-sm font-bold text-navy/60">Devamsızlık</p>
          <p className="font-heading text-4xl font-bold text-navy">{missed}</p>
        </div>
        <div className="rounded-3xl bg-cream p-5 shadow-sm">
          <p className="text-sm font-bold text-navy/60">Kalan hak</p>
          <p className="font-heading text-4xl font-bold text-buzz">{Math.max(remaining, 0)}</p>
        </div>
        <div className="rounded-3xl bg-cream p-5 shadow-sm">
          <p className="text-sm font-bold text-navy/60">Katılım oranı</p>
          <p className="font-heading text-4xl font-bold text-buzz">{rate === null ? "—" : `%${rate}`}</p>
        </div>
      </section>

      <section className="rounded-3xl bg-cream p-5 shadow-sm">
        <div className="mb-2 flex justify-between text-sm font-bold text-navy">
          <span>Devamsızlık sınırı</span>
          <span>
            {missed} / {course.absence_limit}
          </span>
        </div>
        <div className="h-4 overflow-hidden rounded-full bg-lavender">
          <div
            className={"h-full rounded-full " + (usedPercent >= 100 ? "bg-red-500" : usedPercent >= 75 ? "bg-honey" : "bg-buzz")}
            style={{ width: `${usedPercent}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-navy/70">
          {remaining < 0
            ? "Devamsızlık sınırını aştın. Hocanla veya bölümünle konuşmak iyi olabilir."
            : remaining === 0
            ? "Buzz alarm! Devamsızlık hakkın bitti."
            : remaining === 1
            ? "Dikkat, sadece 1 devamsızlık hakkın kaldı."
            : `${remaining} devamsızlık hakkın kaldı.`}
        </p>
        <p className="mt-1 text-xs text-navy/40">
          Sınır değeri ders eklerken senin girdiğin sayıdır. Okulunun yönetmeliğini kontrol etmeyi unutma.
        </p>
      </section>

      <section>
        <h2 className="mb-3 font-heading text-2xl font-bold text-navy">Geçmiş kayıtlar</h2>
        {records.length === 0 ? (
          <div className="rounded-3xl bg-cream p-8 text-center text-navy/70">
            Henüz kayıt yok. Ders başladığında panelden yoklamanı verebilirsin.
          </div>
        ) : (
          <ul className="space-y-3">
            {records.map((r) => {
              const slot = slotById.get(r.schedule_id);
              return (
                <li key={r.id} className="rounded-2xl bg-cream p-4 shadow-sm">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-navy">{formatDate(r.lesson_date)}</p>
                      <p className="text-sm text-navy/60">
                        {slot ? `${shortTime(slot.start_time)}–${shortTime(slot.end_time)}` : ""}
                        {r.edited ? " • düzenlendi" : ""}
                      </p>
                    </div>
                    <span
                      className={
                        "rounded-full px-3 py-1 text-xs font-bold " +
                        (r.status === "geldi" ? "bg-success/20 text-green-700" : "bg-navy/10 text-navy")
                      }
                    >
                      {r.status === "geldi" ? "Katıldın" : "Katılmadın"}
                    </span>
                  </div>
                  <AttendanceButtons
                    courseId={r.course_id}
                    scheduleId={r.schedule_id}
                    lessonDate={r.lesson_date}
                    current={r.status}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}