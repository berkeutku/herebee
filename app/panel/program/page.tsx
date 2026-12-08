import Link from "next/link";
import SetupNotice from "@/components/SetupNotice";
import { loadCourses } from "@/lib/data";
import { getUser } from "@/lib/supabase/server";
import { hhmm, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/time";

export const metadata = { title: "Ders programı" };

export default async function ProgramPage() {
  const { supabase } = await getUser();

  let courses;
  try {
    courses = await loadCourses(supabase);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }

  const slots = courses.flatMap((c) => c.hb_slots.map((s) => ({ ...s, course: c })));
  // Hafta sonu dersi yoksa sadece hafta içini göster
  const dayCount = slots.some((s) => s.weekday >= 6) ? 7 : 5;
  const days = Array.from({ length: dayCount }, (_, i) => i + 1);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-bee-800">Haftalık program 📅</h1>
        <Link
          href="/panel/program/yeni"
          className="rounded-full bg-honey-400 px-5 py-2.5 font-display font-semibold shadow-[0_4px_0_#D48806]"
        >
          + Ders ekle
        </Link>
      </div>

      {courses.length === 0 ? (
        <p className="rounded-blob border-2 border-dashed border-bee-200 bg-white p-8 text-center text-foreground/70">
          Program bomboş, Bee. Sağ üstteki <b>+ Ders ekle</b> ile başla. 🐝
        </p>
      ) : (
        <>
          {/* Haftalık görünüm */}
          <section className="overflow-x-auto rounded-blob bg-white p-4 shadow-sm">
            <div className="grid min-w-[640px] gap-2" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
              {days.map((d) => (
                <div key={d}>
                  <p className="mb-2 rounded-xl bg-bee-50 py-1.5 text-center font-display font-semibold text-bee-700">
                    <span className="hidden lg:inline">{WEEKDAYS[d - 1]}</span>
                    <span className="lg:hidden">{WEEKDAYS_SHORT[d - 1]}</span>
                  </p>
                  <div className="space-y-2">
                    {slots
                      .filter((s) => s.weekday === d)
                      .sort((a, b) => a.start_time.localeCompare(b.start_time))
                      .map((s) => (
                        <Link
                          key={s.id}
                          href={`/panel/program/${s.course.id}`}
                          className="block rounded-xl p-2 text-white shadow-sm transition hover:-translate-y-0.5"
                          style={{ backgroundColor: s.course.color }}
                        >
                          <p className="text-xs font-bold opacity-90">
                            {hhmm(s.start_time)}–{hhmm(s.end_time)}
                          </p>
                          <p className="text-sm font-bold leading-tight [text-shadow:0_1px_2px_rgb(0_0_0/0.25)]">
                            {s.course.name}
                          </p>
                          {s.room && <p className="text-xs opacity-90">{s.room}</p>}
                        </Link>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Ders listesi */}
          <section>
            <h2 className="font-display text-2xl font-bold text-bee-800">Derslerin</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {courses.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/panel/program/${c.id}`}
                    className="block rounded-blob border-l-8 bg-white p-4 shadow-sm transition hover:shadow-md"
                    style={{ borderLeftColor: c.color }}
                  >
                    <p className="font-display text-lg font-semibold">
                      {c.name}
                      {c.code && <span className="ml-2 text-sm text-foreground/50">{c.code}</span>}
                    </p>
                    <p className="text-sm text-foreground/60">
                      {c.hb_slots
                        .map((s) => `${WEEKDAYS_SHORT[s.weekday - 1]} ${hhmm(s.start_time)}`)
                        .join(" · ")}
                    </p>
                    <p className="mt-1 text-xs font-bold text-bee-600">
                      Devamsızlık hakkı: {c.absence_limit} ders
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
