import Link from "next/link";
import AttendanceButtons from "@/components/AttendanceButtons";
import SetupNotice from "@/components/SetupNotice";
import { courseStats, loadAttendance, loadCourses } from "@/lib/data";
import { getUser } from "@/lib/supabase/server";
import { formatDateTr, hhmm } from "@/lib/time";

export const metadata = { title: "Devamsızlık" };

const LEVEL = {
  safe: { bar: "bg-ok", text: "text-ok", label: "Rahatsın 😎" },
  warning: { bar: "bg-honey-400", text: "text-honey-600", label: "Dikkat 👀" },
  danger: { bar: "bg-miss", text: "text-miss", label: "Kırmızı alarm 🚨" },
} as const;

export default async function AbsencePage() {
  const { supabase } = await getUser();

  let courses, attendance;
  try {
    [courses, attendance] = await Promise.all([loadCourses(supabase), loadAttendance(supabase)]);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }

  const stats = courseStats(courses, attendance);
  const slotById = new Map(courses.flatMap((c) => c.hb_slots.map((s) => [s.id, s])));

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold text-bee-800">Devamsızlık radarı 📡</h1>

      {stats.length === 0 ? (
        <p className="rounded-blob border-2 border-dashed border-bee-200 bg-white p-8 text-center text-foreground/70">
          Radar boş, Bee. Önce <Link href="/panel/program/yeni" className="font-bold text-bee-600 underline">ders ekle</Link>,
          cevapların burada sayılsın.
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {stats.map((s) => {
            const l = LEVEL[s.level];
            const pct =
              s.course.absence_limit > 0
                ? Math.min(100, Math.round((s.missed / s.course.absence_limit) * 100))
                : s.missed > 0 ? 100 : 0;
            const history = attendance.filter((a) => a.course_id === s.course.id);
            return (
              <li key={s.course.id} className="rounded-blob bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: s.course.color }} />
                    <h2 className="font-display text-lg font-semibold">{s.course.name}</h2>
                  </div>
                  <span className={`text-sm font-bold ${l.text}`}>{l.label}</span>
                </div>

                <p className="mt-3 font-display text-3xl font-bold">
                  {s.missed}
                  <span className="text-lg text-foreground/50"> / {s.course.absence_limit} devamsızlık</span>
                </p>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-foreground/10">
                  <div className={`h-full rounded-full ${l.bar}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-sm text-foreground/70">
                  {s.remaining >= 0
                    ? `${s.remaining} hakkın kaldı`
                    : `Sınırı ${-s.remaining} ders aştın`}{" "}
                  · {s.attended} kez oradaydın
                  {s.cancelled > 0 ? ` · ${s.cancelled} ders yapılmadı` : ""}
                </p>

                {history.length > 0 && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-bold text-bee-600">
                      Geçmiş ({history.length})
                    </summary>
                    <ul className="mt-2 divide-y divide-bee-50">
                      {history.map((a) => {
                        const slot = a.slot_id ? slotById.get(a.slot_id) : undefined;
                        return (
                          <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                            <span className="text-sm">
                              {formatDateTr(a.class_date)}
                              {slot ? ` · ${hhmm(slot.start_time)}` : ""}
                            </span>
                            <AttendanceButtons
                              slotId={a.slot_id ?? ""}
                              courseId={a.course_id}
                              date={a.class_date}
                              record={a}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
