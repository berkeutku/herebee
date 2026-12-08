import Link from "next/link";
import { ArrowRight, Check, Clock, MapPin, Plus, TriangleAlert } from "lucide-react";
import type { CourseStats, Occurrence } from "@/lib/data";
import { formatDuration, type NextClass, type WeekDay } from "@/lib/dashboard";
import { formatDateTr, hhmm, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/time";
import type { Course } from "@/lib/types";
import { ICON } from "@/lib/ui";
import AttendanceButtons from "./AttendanceButtons";
import BeeMascot from "./BeeMascot";

/* ---------------- Sıradaki / şu anki ders ---------------- */
export function NextClassCard({ next, record }: { next: NextClass; record?: Occurrence["record"] }) {
  if (!next) {
    return (
      <section className="card card-pad flex items-center gap-5">
        <BeeMascot mood="sleepy" size={96} animated={false} className="shrink-0" />
        <div>
          <p className="eyebrow">Sıradaki ders</p>
          <h2 className="mt-1 font-display text-xl font-bold text-ink">Önümüzdeki 7 günde ders yok</h2>
          <p className="mt-1 text-sm text-muted">Program boş görünüyor. Yeni dönem başladıysa derslerini ekle.</p>
        </div>
      </section>
    );
  }

  const { course, slot } = next;
  const when =
    next.kind === "now"
      ? `${formatDuration(next.minutesLeft)} kaldı`
      : next.kind === "today"
        ? `${formatDuration(next.minutesUntil)} sonra başlıyor`
        : next.daysAhead === 1
          ? `Yarın ${hhmm(slot.start_time)}`
          : `${WEEKDAYS[slot.weekday - 1]} ${hhmm(slot.start_time)}`;

  return (
    <section className="card relative overflow-hidden">
      <span className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: course.color }} aria-hidden="true" />
      <div className="card-pad">
        <div className="flex items-center justify-between gap-3">
          {next.kind === "now" ? (
            <span className="badge badge-ok">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-ok" />
              Şu an derste
            </span>
          ) : (
            <span className="badge bg-honey-100 text-honey-700">Sıradaki ders</span>
          )}
          <span className="text-sm font-semibold text-muted">{when}</span>
        </div>

        <h2 className="mt-3 font-display text-2xl leading-tight font-bold text-ink sm:text-[28px]">{course.name}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={15} {...ICON} />
            {hhmm(slot.start_time)} – {hhmm(slot.end_time)}
          </span>
          {slot.room && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} {...ICON} />
              {slot.room}
            </span>
          )}
          {course.code && <span className="font-medium text-subtle">{course.code}</span>}
        </div>

        {next.kind === "now" && (
          <>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
              <div className="h-full rounded-full bg-bee-600 transition-all" style={{ width: `${next.progress}%` }} />
            </div>
            <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-ink">{record ? "Yoklaman kayıtlı." : "Derse gittin mi?"}</p>
              <AttendanceButtons slotId={slot.id} courseId={course.id} date={next.date} record={record} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* ---------------- Haftalık istatistik ---------------- */
const DOT: Record<WeekDay["items"][number]["status"], string> = {
  attended: "bg-ok",
  missed: "bg-miss",
  cancelled: "bg-black/25",
  open: "border-2 border-honey-500 bg-transparent",
  upcoming: "bg-black/[0.08]",
};

export function WeekStatsCard({
  attended,
  missed,
  open,
  rate,
  days,
}: {
  attended: number;
  missed: number;
  open: number;
  rate: number | null;
  days: WeekDay[];
}) {
  return (
    <section className="card card-pad flex flex-col">
      <p className="eyebrow">Bu hafta</p>
      <div className="mt-2 flex items-end gap-2">
        <span className="font-display text-4xl leading-none font-bold text-ink">{rate === null ? "–" : `%${rate}`}</span>
        <span className="pb-1 text-sm text-muted">katılım</span>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-ok-soft px-2 py-2.5">
          <dt className="text-[11px] font-semibold text-ok">Gittin</dt>
          <dd className="font-display text-lg font-bold text-ok">{attended}</dd>
        </div>
        <div className="rounded-xl bg-miss-soft px-2 py-2.5">
          <dt className="text-[11px] font-semibold text-miss">Gitmedin</dt>
          <dd className="font-display text-lg font-bold text-miss">{missed}</dd>
        </div>
        <div className="rounded-xl bg-honey-50 px-2 py-2.5">
          <dt className="text-[11px] font-semibold text-honey-700">Cevapsız</dt>
          <dd className="font-display text-lg font-bold text-honey-700">{open}</dd>
        </div>
      </dl>
      <div className="mt-auto grid grid-cols-7 gap-1 pt-5">
        {days.map((d) => (
          <div key={d.date} className="flex flex-col items-center gap-1.5">
            <span className={`text-[11px] font-semibold ${d.isToday ? "text-bee-700" : "text-subtle"}`}>
              {WEEKDAYS_SHORT[d.weekday - 1]}
            </span>
            <div className="flex min-h-4 flex-wrap justify-center gap-0.5">
              {d.items.length === 0 ? (
                <span className="h-1 w-3 rounded-full bg-black/[0.06]" />
              ) : (
                d.items.map((it, i) => <span key={i} className={`h-2 w-2 rounded-full ${DOT[it.status]}`} />)
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Bugünün programı ---------------- */
function OccRow({ o, showDate = false }: { o: Occurrence; showDate?: boolean }) {
  return (
    <li className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="w-12 shrink-0 text-right leading-tight">
          <p className="font-display text-sm font-bold text-ink">{hhmm(o.slot.start_time)}</p>
          <p className="text-xs text-subtle">{hhmm(o.slot.end_time)}</p>
        </div>
        <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: o.course.color }} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{o.course.name}</p>
          <p className="truncate text-xs text-muted">
            {showDate ? formatDateTr(o.date) : o.slot.room || "Derslik eklenmemiş"}
          </p>
        </div>
      </div>
      <div className="pl-[60px] sm:pl-0">
        {o.started ? (
          <AttendanceButtons slotId={o.slot.id} courseId={o.course.id} date={o.date} record={o.record} compact />
        ) : (
          <span className="badge badge-neutral">Başlamadı</span>
        )}
      </div>
    </li>
  );
}

export function TodayCard({ todays, pending }: { todays: Occurrence[]; pending: Occurrence[] }) {
  return (
    <section className="card">
      <div className="flex items-center justify-between px-5 pt-5 sm:px-6">
        <h2 className="h-card">Bugünün programı</h2>
        <span className="text-sm text-muted">{todays.length} ders</span>
      </div>
      {todays.length === 0 ? (
        <p className="px-5 pt-2 pb-5 text-sm text-muted sm:px-6">Bugün ders yok. Gerçek bir dinlenme günü.</p>
      ) : (
        <ul className="divide-y divide-line px-5 sm:px-6">
          {todays.map((o) => (
            <OccRow key={o.slot.id} o={o} />
          ))}
        </ul>
      )}
      {pending.length > 0 && (
        <div className="border-t border-line bg-honey-50/60 px-5 pt-4 pb-1 sm:px-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-honey-700">
            <TriangleAlert size={16} {...ICON} />
            Cevap bekleyen {pending.length} ders
          </div>
          <p className="mt-0.5 text-xs text-muted">Son 7 gün. Devamsızlığın doğru sayılması için cevapla.</p>
          <ul className="divide-y divide-honey-200/60">
            {pending.slice(0, 5).map((o) => (
              <OccRow key={`${o.slot.id}-${o.date}`} o={o} showDate />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/* ---------------- Devamsızlık durumu ---------------- */
const LEVEL = {
  safe: { bar: "bg-ok", badge: "badge-ok" },
  warning: { bar: "bg-honey-500", badge: "badge-warn" },
  danger: { bar: "bg-miss", badge: "badge-miss" },
} as const;

export function remainingText(s: CourseStats) {
  if (s.remaining < 0) return `${-s.remaining} ders aşıldı`;
  if (s.remaining === 0) return "Hak kalmadı";
  return `${s.remaining} hak kaldı`;
}

export function AbsenceCard({ stats }: { stats: CourseStats[] }) {
  const order = { danger: 0, warning: 1, safe: 2 };
  const sorted = [...stats].sort((a, b) => order[a.level] - order[b.level] || a.remaining - b.remaining);
  const risky = sorted.filter((s) => s.level !== "safe").length;
  return (
    <section className="card card-pad">
      <div className="flex items-center justify-between">
        <h2 className="h-card">Devamsızlık</h2>
        <Link href="/panel/devamsizlik" className="inline-flex items-center gap-1 text-sm font-semibold text-bee-700 hover:text-bee-800">
          Tümü <ArrowRight size={14} {...ICON} />
        </Link>
      </div>
      <p className="mt-0.5 text-sm text-muted">
        {risky === 0 ? "Bütün derslerde rahatsın." : `${risky} derste sınıra yaklaştın.`}
      </p>
      <ul className="mt-4 space-y-4">
        {sorted.slice(0, 5).map((s) => {
          const pct =
            s.course.absence_limit > 0 ? Math.min(100, (s.missed / s.course.absence_limit) * 100) : s.missed > 0 ? 100 : 0;
          return (
            <li key={s.course.id}>
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.course.color }} />
                  <span className="truncate text-sm font-semibold text-ink">{s.course.name}</span>
                </span>
                <span className={`badge ${LEVEL[s.level].badge}`}>{remainingText(s)}</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
                  <div className={`h-full rounded-full ${LEVEL[s.level].bar}`} style={{ width: `${pct}%` }} />
                </div>
                <span className="w-10 text-right text-xs font-medium text-muted tabular-nums">
                  {s.missed}/{s.course.absence_limit}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------------- Haftalık program (kompakt) ---------------- */
export function WeekGridCard({ courses, todayWeekday }: { courses: Course[]; todayWeekday: number }) {
  const slots = courses.flatMap((c) => c.hb_slots.map((s) => ({ ...s, course: c })));
  const dayCount = slots.some((s) => s.weekday >= 6) ? 7 : 5;
  return (
    <section className="card card-pad">
      <div className="flex items-center justify-between">
        <h2 className="h-card">Haftalık program</h2>
        <Link href="/panel/program" className="inline-flex items-center gap-1 text-sm font-semibold text-bee-700 hover:text-bee-800">
          Düzenle <ArrowRight size={14} {...ICON} />
        </Link>
      </div>
      <div className="-mx-1 mt-4 overflow-x-auto px-1 pb-1">
        <div className="grid min-w-[560px] gap-2" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
          {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => {
            const isToday = d === todayWeekday;
            const list = slots.filter((s) => s.weekday === d).sort((a, b) => a.start_time.localeCompare(b.start_time));
            return (
              <div key={d} className={`rounded-xl p-1.5 ${isToday ? "bg-bee-50" : ""}`}>
                <p className={`px-1 pb-2 text-xs font-semibold ${isToday ? "text-bee-700" : "text-muted"}`}>
                  {WEEKDAYS_SHORT[d - 1]}
                  {isToday && <span className="ml-1 font-medium">· bugün</span>}
                </p>
                <div className="space-y-1.5">
                  {list.length === 0 && <div className="h-10 rounded-lg border border-dashed border-line" />}
                  {list.map((s) => (
                    <Link
                      key={s.id}
                      href={`/panel/program/${s.course.id}`}
                      className="block rounded-lg border border-line bg-surface px-2 py-1.5 transition hover:border-bee-200"
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: s.course.color }} />
                        <span className="text-[11px] font-medium text-muted tabular-nums">{hhmm(s.start_time)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-snug font-semibold text-ink">
                        {s.course.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------------- İlk kurulum ---------------- */
export function Onboarding({ profileDone }: { profileDone: boolean }) {
  const steps = [
    { done: true, title: "Hesabını oluşturdun", text: "Kovaya hoş geldin.", href: null },
    {
      done: profileDone,
      title: "Okul bilgilerini tamamla",
      text: "Üniversite, bölüm ve sınıf.",
      href: "/panel/profil",
    },
    {
      done: false,
      title: "Programını ekle",
      text: "Ekran görüntüsünü, PDF'ini veya Excel'ini yükle ya da elle gir.",
      href: "/panel/program/aktar",
    },
  ];
  return (
    <section className="card overflow-hidden">
      <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <p className="eyebrow">Başlangıç</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-ink">Programını kuralım, gerisi bizde.</h2>
          <p className="mt-1.5 max-w-md text-muted">
            Derslerini bir kez ekle. Ders saatinde HEREBEE sorar, sen tek dokunuşla cevaplarsın.
          </p>
          <ol className="mt-6 space-y-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    s.done ? "bg-ok text-white" : "border border-line bg-surface text-muted"
                  }`}
                >
                  {s.done ? <Check size={14} strokeWidth={2.5} /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${s.done ? "text-muted line-through decoration-black/20" : "text-ink"}`}>
                    {s.title}
                  </p>
                  <p className="text-xs text-muted">{s.text}</p>
                </div>
                {!s.done && s.href && (
                  <Link href={s.href} className={`btn btn-sm ${i === 2 ? "btn-primary" : "btn-secondary"}`}>
                    {i === 2 && <Plus size={14} {...ICON} />}
                    {i === 2 ? "Programı aktar" : "Tamamla"}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </div>
        <BeeMascot mood="happy" size={170} className="mx-auto hidden sm:block" />
      </div>
    </section>
  );
}

