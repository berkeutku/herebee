import Link from "next/link";
import AttendanceButtons from "@/components/AttendanceButtons";
import BeeMascot from "@/components/BeeMascot";
import PushToggle from "@/components/PushToggle";
import SetupNotice from "@/components/SetupNotice";
import { courseStats, loadAttendance, loadCourses, occurrences } from "@/lib/data";
import { dailyTagline, greeting } from "@/lib/copy";
import { getUser } from "@/lib/supabase/server";
import { formatDateTr, hhmm, istanbulParts } from "@/lib/time";

export const metadata = { title: "Bugün" };

export default async function TodayPage() {
  const { supabase, user } = await getUser();
  const meta = user?.user_metadata ?? {};

  let courses, attendance;
  try {
    [courses, attendance] = await Promise.all([loadCourses(supabase), loadAttendance(supabase)]);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }

  const nowParts = istanbulParts();
  const today = nowParts.date;
  const occ = occurrences(courses, attendance, 7);
  const todays = occ.filter((o) => o.date === today);
  const pending = occ.filter((o) => o.date !== today && !o.record);
  const risky = courseStats(courses, attendance).filter((s) => s.level !== "safe");

  return (
    <div className="space-y-8">
      <section className="flex items-center gap-4 rounded-blob bg-bee-600 p-5 text-white shadow-lg">
        <BeeMascot size={72} />
        <div>
          <p className="text-sm font-semibold text-bee-100">{formatDateTr(today)}</p>
          <h1 className="font-display text-2xl font-bold">{greeting(nowParts.minutes)}</h1>
          <p className="mt-0.5 font-semibold text-bee-100">{dailyTagline(today)}</p>
        </div>
      </section>

      {(!meta.department || !meta.grade) && (
        <Link
          href="/panel/profil"
          className="block rounded-blob border-2 border-bee-200 bg-bee-50 p-4 font-semibold text-bee-800 hover:bg-bee-100"
        >
          🎓 Bee, bölümün ve sınıfın eksik. Profilini tamamla → <span className="underline">Profil</span>
        </Link>
      )}

      <PushToggle />

      {courses.length === 0 ? (
        <section className="rounded-blob border-2 border-dashed border-bee-200 bg-white p-8 text-center">
          <h2 className="font-display text-2xl font-bold text-bee-800">Burası fazla sessiz, Bee 🦗</h2>
          <p className="mt-2 text-foreground/70">
            Ders programını ekle. Ders saatinde “Derse gittin mi?” diye biz dürteriz.
          </p>
          <Link
            href="/panel/program/yeni"
            className="mt-5 inline-block rounded-full bg-honey-400 px-6 py-3 font-display text-lg font-semibold shadow-[0_4px_0_#D48806]"
          >
            İlk dersi ekle 🐝
          </Link>
        </section>
      ) : (
        <>
          {risky.length > 0 && (
            <section className="space-y-2">
              {risky.map((s) => (
                <div
                  key={s.course.id}
                  className={`rounded-2xl px-4 py-3 font-semibold ${
                    s.level === "danger" ? "bg-miss/10 text-miss" : "bg-honey-100 text-honey-600"
                  }`}
                >
                  {s.level === "danger"
                    ? s.remaining < 0
                      ? `🚨 ${s.course.name}: devamsızlık sınırını ${-s.remaining} ders aştın. Hocayla konuşma vakti.`
                      : `🚨 ${s.course.name}: devamsızlık hakkın bitti. Bir daha gitmezsen kalırsın, Bee.`
                    : `👀 ${s.course.name}: sadece ${s.remaining} devamsızlık hakkın kaldı. Dikkatli ol, Bee.`}
                </div>
              ))}
            </section>
          )}

          <section>
            <h2 className="font-display text-2xl font-bold text-bee-800">Bugünün görevleri</h2>
            {todays.length === 0 ? (
              <p className="mt-3 rounded-blob bg-white p-5 text-foreground/70 shadow-sm">
                Bugün ders yok. Resmî olarak dinlenme günü, Bee. 🍯
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {todays.map((o) => (
                  <li
                    key={o.slot.id}
                    className="flex flex-col gap-3 rounded-blob border-l-8 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                    style={{ borderLeftColor: o.course.color }}
                  >
                    <div>
                      <p className="font-display text-lg font-semibold">{o.course.name}</p>
                      <p className="text-sm text-foreground/60">
                        {hhmm(o.slot.start_time)} – {hhmm(o.slot.end_time)}
                        {o.slot.room ? ` · ${o.slot.room}` : ""}
                      </p>
                    </div>
                    {o.started ? (
                      <div className="flex flex-col gap-1 sm:items-end">
                        {!o.record && (
                          <span className="text-sm font-bold text-bee-700">Bee, derse gittin mi?</span>
                        )}
                        <AttendanceButtons
                          slotId={o.slot.id}
                          courseId={o.course.id}
                          date={o.date}
                          record={o.record}
                        />
                      </div>
                    ) : (
                      <span className="self-start rounded-full bg-bee-50 px-3 py-1.5 text-sm font-bold text-bee-600 sm:self-auto">
                        ⏳ {hhmm(o.slot.start_time)}&apos;da başlıyor
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {pending.length > 0 && (
            <section>
              <h2 className="font-display text-2xl font-bold text-bee-800">Cevapsız kalanlar 👻</h2>
              <p className="text-sm text-foreground/60">Son 7 günde cevaplamadığın dersler. Sayılması için cevapla.</p>
              <ul className="mt-3 space-y-3">
                {pending.map((o) => (
                  <li
                    key={`${o.slot.id}-${o.date}`}
                    className="flex flex-col gap-3 rounded-blob border-l-8 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                    style={{ borderLeftColor: o.course.color }}
                  >
                    <div>
                      <p className="font-display text-lg font-semibold">{o.course.name}</p>
                      <p className="text-sm text-foreground/60">
                        {formatDateTr(o.date)} · {hhmm(o.slot.start_time)}
                      </p>
                    </div>
                    <AttendanceButtons slotId={o.slot.id} courseId={o.course.id} date={o.date} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
