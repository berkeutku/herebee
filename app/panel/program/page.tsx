import Link from "next/link";
import { CalendarClock, ChevronRight, Clock, MapPin, Plus, ScanLine } from "lucide-react";
import BeeMascot from "@/components/BeeMascot";
import { CourseTile } from "@/components/dashboard";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import { loadCourses } from "@/lib/data";
import { getClient } from "@/lib/supabase/server";
import { hhmm, istanbulParts, timeToMinutes, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/time";
import { ICON } from "@/lib/ui";
import { AbsenceHoney } from "@/components/Hex";

export const metadata = { title: "Ders programı" };

const PX_PER_MIN = 1.1;
const PAD = 12; // ilk/son saat etiketi kesilmesin

export default async function ProgramPage() {
  const supabase = await getClient();

  let courses;
  try {
    courses = await loadCourses(supabase);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }

  const today = istanbulParts().weekday;
  const slots = courses.flatMap((c) => c.hb_slots.map((s) => ({ ...s, course: c })));
  // Hafta sonu dersi yoksa sadece hafta içini göster
  const dayCount = slots.some((s) => s.weekday >= 6) ? 7 : 5;
  const days = Array.from({ length: dayCount }, (_, i) => i + 1);

  const addButton = (
    <>
      <Link href="/panel/program/aktar" className="btn btn-secondary">
        <ScanLine size={16} {...ICON} />
        İçe aktar
      </Link>
      <Link href="/panel/program/yeni" className="btn btn-primary">
        <Plus size={16} {...ICON} />
        Ders ekle
      </Link>
    </>
  );
  const heroButtons = (
    <>
      <Link href="/panel/program/takvim" className="btn btn-glass">
        <CalendarClock size={16} {...ICON} />
        Sınavlar
      </Link>
      <Link href="/panel/program/aktar" className="btn btn-glass">
        <ScanLine size={16} {...ICON} />
        İçe aktar
      </Link>
      <Link href="/panel/program/yeni" className="btn btn-primary">
        <Plus size={16} {...ICON} />
        Ders ekle
      </Link>
    </>
  );

  if (courses.length === 0) {
    return (
      <>
        <PageHeader title="Program" description="Haftalık ders programın burada görünecek." />
        <section className="card card-raised flex flex-col items-center px-6 py-12 text-center">
          <BeeMascot mood="sleepy" size={150} />
          <h2 className="mt-4 font-display text-[24px] leading-tight font-bold text-ink">Kovan şimdilik bomboş</h2>
          <p className="mt-1 max-w-sm text-muted">
            Ders programının ekran görüntüsünü, PDF&apos;ini veya Excel dosyasını yükle ya da dersleri tek tek ekle.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">{addButton}</div>
        </section>
      </>
    );
  }

  // Takvim saat aralığı
  const startMin = Math.floor(Math.min(...slots.map((s) => timeToMinutes(s.start_time))) / 60) * 60;
  const endMin = Math.ceil(Math.max(...slots.map((s) => timeToMinutes(s.end_time))) / 60) * 60;
  const hours = Array.from({ length: (endMin - startMin) / 60 + 1 }, (_, i) => startMin / 60 + i);
  const height = (endMin - startMin) * PX_PER_MIN + PAD * 2;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Program"
        description={`${courses.length} ders, haftada ${slots.length} saat dilimi.`}
        actions={heroButtons}
        bee={{
          mood: "cool",
          say: "Programın bende. Saatinde gelir, tek soru sorarım.",
        }}
      />

      {/* Masaüstü: saat ölçekli haftalık takvim */}
      <section className="card hidden overflow-hidden md:block">
        <div
          className="grid border-b border-line"
          style={{
            gridTemplateColumns: `56px repeat(${dayCount}, minmax(0, 1fr))`,
          }}
        >
          <div />
          {days.map((d) => (
            <div
              key={d}
              className={`border-l border-line px-3 py-3 font-display text-[15px] font-bold ${d === today ? "text-bee-600 dark:text-bee-700" : "text-ink"}`}
            >
              {WEEKDAYS[d - 1]}
            </div>
          ))}
        </div>
        <div
          className="grid"
          style={{
            gridTemplateColumns: `56px repeat(${dayCount}, minmax(0, 1fr))`,
          }}
        >
          <div className="relative" style={{ height }}>
            {hours.map((h) => (
              <span
                key={h}
                className="absolute right-2 -translate-y-1/2 text-[11px] font-medium text-subtle tabular-nums"
                style={{ top: (h * 60 - startMin) * PX_PER_MIN + PAD }}
              >
                {String(h).padStart(2, "0")}:00
              </span>
            ))}
          </div>
          {days.map((d) => (
            <div
              key={d}
              className={`relative border-l border-line ${d === today ? "bg-bee-50/60" : ""}`}
              style={{ height }}
            >
              {hours.map((h) => (
                <div
                  key={h}
                  className="absolute inset-x-0 border-t border-line/70"
                  style={{ top: (h * 60 - startMin) * PX_PER_MIN + PAD }}
                />
              ))}
              {slots
                .filter((s) => s.weekday === d)
                .map((s) => {
                  const top = (timeToMinutes(s.start_time) - startMin) * PX_PER_MIN + PAD;
                  const h = Math.max(36, (timeToMinutes(s.end_time) - timeToMinutes(s.start_time)) * PX_PER_MIN - 3);
                  return (
                    <Link
                      key={s.id}
                      href={`/panel/program/${s.course.id}`}
                      className="absolute inset-x-1.5 overflow-hidden rounded-[12px] border-l-[3px] px-2.5 py-1.5 text-ink transition hover:-translate-y-0.5"
                      style={{
                        top: top + 1.5,
                        height: h,
                        borderColor: s.course.color,
                        backgroundColor: `color-mix(in srgb, ${s.course.color} 14%, var(--surface))`,
                      }}
                    >
                      <p className="line-clamp-2 text-[13px] leading-tight font-bold">{s.course.name}</p>
                      <p className="mt-0.5 truncate text-[11px] font-semibold text-muted tabular-nums">
                        {hhmm(s.start_time)}–{hhmm(s.end_time)}
                        {s.room ? ` · ${s.room}` : ""}
                      </p>
                    </Link>
                  );
                })}
            </div>
          ))}
        </div>
      </section>

      {/* Mobil: gün gün liste */}
      <section className="space-y-3 md:hidden">
        {days.map((d) => {
          const list = slots.filter((s) => s.weekday === d).sort((a, b) => a.start_time.localeCompare(b.start_time));
          return (
            <div key={d} className="card overflow-hidden">
              <p
                className={`flex items-center justify-between px-4 pt-3.5 pb-1 font-display text-[16px] font-bold ${
                  list.length ? "" : "pb-3.5"
                } ${d === today ? "text-bee-600 dark:text-bee-700" : "text-ink"}`}
              >
                {WEEKDAYS[d - 1]}
                <span
                  className={`font-sans text-[12px] font-semibold ${d === today ? "rounded-full bg-bee-50 px-2 py-0.5 text-bee-700" : "text-muted"}`}
                >
                  {d === today ? "bugün · " : ""}
                  {list.length ? `${list.length} ders` : "ders yok"}
                </span>
              </p>
              {list.length > 0 && (
                <ul className="divide-y divide-line">
                  {list.map((s) => (
                    <li key={s.id}>
                      <Link href={`/panel/program/${s.course.id}`} className="flex items-center gap-3 px-4 py-3">
                        <span className="w-12 shrink-0 font-display text-[15px] font-bold text-ink tabular-nums">
                          {hhmm(s.start_time)}
                        </span>
                        <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: s.course.color }} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-bold text-ink">{s.course.name}</span>
                          <span className="block text-[13px] text-muted tabular-nums">
                            {hhmm(s.end_time)}&apos;e kadar
                            {s.room ? ` · ${s.room}` : ""}
                          </span>
                        </span>
                        <ChevronRight size={16} {...ICON} className="text-subtle" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      {/* Ders listesi */}
      <section>
        <h2 className="mb-3 font-display text-[20px] font-bold text-ink">Derslerin</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <li key={c.id}>
              <Link
                href={`/panel/program/${c.id}`}
                className="card group flex h-full flex-col p-4 transition hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-3">
                    <CourseTile course={c} />
                    <span className="min-w-0">
                      <span className="block truncate font-display text-[16px] font-bold text-ink">{c.name}</span>
                      {c.code && <span className="block text-xs font-medium text-subtle">{c.code}</span>}
                    </span>
                  </span>
                  <ChevronRight
                    size={16}
                    {...ICON}
                    className="shrink-0 text-subtle transition group-hover:translate-x-0.5 group-hover:text-ink"
                  />
                </div>
                <div className="mt-3 space-y-1 pl-[52px] text-sm text-muted">
                  {c.hb_slots.map((s) => (
                    <p key={s.id} className="flex items-center gap-1.5">
                      <Clock size={13} {...ICON} />
                      {WEEKDAYS_SHORT[s.weekday - 1]} {hhmm(s.start_time)}–{hhmm(s.end_time)}
                      {s.room && (
                        <>
                          <MapPin size={13} {...ICON} className="ml-1.5" />
                          {s.room}
                        </>
                      )}
                    </p>
                  ))}
                </div>
                <div className="mt-auto flex items-center gap-2 pt-3 pl-[52px] text-[12px] font-semibold text-muted">
                  <AbsenceHoney used={0} limit={c.absence_limit} size={13} />
                  <span>{c.absence_limit} devamsızlık hakkı</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
