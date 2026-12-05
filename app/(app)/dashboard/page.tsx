import Link from "next/link";
import Bee from "@/components/Bee";
import AttendanceButtons from "@/components/AttendanceButtons";
import { createClient } from "@/lib/supabase/server";
import type { AttendanceStatus, Course } from "@/lib/types";
import { istanbulDate, istanbulNow, shortTime, toMinutes } from "@/lib/time";

export default async function DashboardPage() {
  const supabase = await createClient();
  const today = istanbulDate();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("courses")
    .select("id, name, instructor, classroom, course_type, absence_limit, schedules(id, day_of_week, start_time, end_time)");

  const courses = (data ?? []) as unknown as Course[];

  const { data: todayRows } = await supabase
    .from("attendance")
    .select("schedule_id, status")
    .eq("lesson_date", today);

  const { data: missedRows } = await supabase.from("attendance").select("course_id").eq("status", "gelmedi");

  const todayStatus = new Map<string, AttendanceStatus>(
    (todayRows ?? []).map((r) => [r.schedule_id as string, r.status as AttendanceStatus])
  );

  const missedByCourse = new Map<string, number>();
  (missedRows ?? []).forEach((r) => {
    const id = r.course_id as string;
    missedByCourse.set(id, (missedByCourse.get(id) ?? 0) + 1);
  });

  const warnings = courses
    .map((c) => ({ course: c, remaining: c.absence_limit - (missedByCourse.get(c.id) ?? 0) }))
    .filter((w) => w.remaining <= 1 && (missedByCourse.get(w.course.id) ?? 0) > 0);

  const { day, minutes } = istanbulNow();

  const todayLessons = courses
    .flatMap((course) =>
      course.schedules
        .filter((s) => s.day_of_week === day)
        .map((schedule) => ({ course, schedule }))
    )
    .sort((a, b) => toMinutes(a.schedule.start_time) - toMinutes(b.schedule.start_time));

  const upcoming = todayLessons.find((l) => toMinutes(l.schedule.end_time) > minutes);
  const attendedToday = todayLessons.filter((l) => todayStatus.get(l.schedule.id) === "geldi").length;

  const firstName = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0];
  const dateText = new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-8">
      <section className="flex items-center gap-5 rounded-3xl bg-buzz p-6 text-white shadow-lg">
        <div className="float hidden sm:block">
          <Bee size={100} />
        </div>
        <div>
          <p className="text-sm font-bold text-white/80">{dateText}</p>
          <h1 className="font-heading text-3xl font-bold">
            Bugün nasıl uçuyoruz{firstName ? `, ${firstName}` : ""}? 🐝
          </h1>
          <p className="mt-1 text-white/85">
            {courses.length === 0
              ? "Başlamak için ilk dersini ekle."
              : todayLessons.length === 0
              ? "Bugün dersin yok, tadını çıkar!"
              : `Bugün ${todayLessons.length} dersin var, ${attendedToday} tanesine katıldın.`}
          </p>
        </div>
      </section>

      {warnings.length > 0 && (
        <section className="rounded-3xl border-2 border-honey bg-honey/20 p-5">
          <p className="font-heading text-lg font-bold text-navy">Buzz alarm! 🐝</p>
          <ul className="mt-1 space-y-1 text-sm text-navy">
            {warnings.map(({ course, remaining }) => (
              <li key={course.id}>
                <Link href={`/dersler/${course.id}`} className="font-bold text-buzz hover:underline">
                  {course.name}
                </Link>{" "}
                {remaining < 0
                  ? "dersinde devamsızlık sınırını aştın. Hocanla veya bölümünle konuşmak iyi olabilir."
                  : remaining === 0
                  ? "dersinde devamsızlık hakkın bitti. Bundan sonraki derslere dikkat."
                  : "dersinde sadece 1 devamsızlık hakkın kaldı."}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl bg-cream p-5 shadow-sm">
          <p className="text-sm font-bold text-navy/60">Toplam ders</p>
          <p className="font-heading text-4xl font-bold text-buzz">{courses.length}</p>
        </div>
        <div className="rounded-3xl bg-cream p-5 shadow-sm">
          <p className="text-sm font-bold text-navy/60">Bugünkü ders</p>
          <p className="font-heading text-4xl font-bold text-buzz">{todayLessons.length}</p>
        </div>
        <div className="rounded-3xl bg-cream p-5 shadow-sm">
          <p className="text-sm font-bold text-navy/60">Sıradaki ders</p>
          {upcoming ? (
            <>
              <p className="font-heading text-xl font-bold text-navy">{upcoming.course.name}</p>
              <p className="text-sm text-navy/70">{shortTime(upcoming.schedule.start_time)}</p>
            </>
          ) : (
            <p className="font-heading text-xl font-bold text-navy/50">Yok</p>
          )}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-2xl font-bold text-navy">Bugünün dersleri</h2>
          <Link href="/dersler/yeni" className="rounded-full bg-honey px-4 py-2 text-sm font-bold text-navy hover:scale-105">
            + Ders ekle
          </Link>
        </div>

        {todayLessons.length === 0 ? (
          <div className="rounded-3xl bg-cream p-8 text-center text-navy/70">
            {courses.length === 0 ? (
              <>
                Henüz ders eklemedin.{" "}
                <Link href="/dersler/yeni" className="font-bold text-buzz">
                  İlk dersini ekle
                </Link>
              </>
            ) : (
              "Bugün için ders yok."
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {todayLessons.map(({ course, schedule }) => {
              const finished = toMinutes(schedule.end_time) <= minutes;
              const started = toMinutes(schedule.start_time) <= minutes;
              const ongoing = started && !finished;
              const status = todayStatus.get(schedule.id) ?? null;

              return (
                <li key={schedule.id} className="rounded-2xl bg-cream p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="font-heading text-lg font-bold text-buzz">
                        {shortTime(schedule.start_time)}
                        <span className="block text-xs font-normal text-navy/50">{shortTime(schedule.end_time)}</span>
                      </div>
                      <div>
                        <Link href={`/dersler/${course.id}`} className="font-bold text-navy hover:text-buzz">
                          {course.name}
                        </Link>
                        <p className="text-sm text-navy/60">
                          {[course.classroom, course.instructor].filter(Boolean).join(" • ") || "—"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={
                        "rounded-full px-3 py-1 text-xs font-bold " +
                        (finished
                          ? "bg-navy/10 text-navy/60"
                          : ongoing
                          ? "bg-honey text-navy"
                          : "bg-lavender text-buzz")
                      }
                    >
                      {finished ? "Bitti" : ongoing ? "Şimdi" : "Sırada"}
                    </span>
                  </div>

                  {started && (
                    <div className="mt-3 border-t border-navy/10 pt-3">
                      <p className="mb-2 text-sm font-bold text-navy">
                        {status === "geldi"
                          ? "Harika! Bir ders daha cebinde. 🐝"
                          : status === "gelmedi"
                          ? "Olsun, bir sonraki derste görüşürüz!"
                          : "Hey! Derse gittin mi?"}
                      </p>
                      <AttendanceButtons
                        courseId={course.id}
                        scheduleId={schedule.id}
                        lessonDate={today}
                        current={status}
                      />
                      {!status && (
                        <p className="mt-2 text-xs text-navy/50">
                          Sonra da yanıtlayabilirsin. Yanıtlamazsan devamsızlık sayılmaz.
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}