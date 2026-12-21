import Link from "next/link";
import { Check, ChevronRight, Clock, MapPin, Plus } from "lucide-react";
import type { CourseStats, Occurrence } from "@/lib/data";
import { formatDuration, type NextClass, type WeekDay } from "@/lib/dashboard";
import { formatDateTr, hhmm, WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/time";
import type { Course } from "@/lib/types";
import { ICON } from "@/lib/ui";
import AttendanceButtons from "./AttendanceButtons";
import BeeMascot from "./BeeMascot";
import { AbsenceHoney, Hex, type HexState } from "./Hex";

/* Kartın başlık satırı: başlık solda, bağlantı sağda */
function CardHead({ title, href, link }: { title: string; href?: string; link?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="h-card">{title}</h2>
      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-0.5 text-[13px] font-bold text-bee-600 hover:underline dark:text-bee-700"
        >
          {link}
          <ChevronRight size={15} {...ICON} />
        </Link>
      )}
    </div>
  );
}

/* ---------------- Sıradaki / şu anki ders ---------------- */
export function NextClassCard({
  next,
  record,
  pausedUntil,
}: {
  next: NextClass;
  record?: Occurrence["record"];
  /** Derslere ara verildiyse bitiş günü ("15 Şubat") */
  pausedUntil?: string | null;
}) {
  if (!next) {
    return (
      <section className="card card-pad flex items-center gap-4">
        <BeeMascot mood="sleepy" size={72} animated={false} className="shrink-0" />
        <p className="text-[15px] text-muted">
          {pausedUntil
            ? `Derslere ara verdin: ${pausedUntil} sonuna kadar ders sorusu yok. Sınavlarında bol şans, Bee.`
            : "Önümüzdeki 7 günde ders yok. Yeni dönem başladıysa programını ekle, ben uyurken bile hatırlarım."}
        </p>
      </section>
    );
  }

  const { course, slot } = next;
  const now = next.kind === "now";
  const when = now
    ? `${formatDuration(next.minutesLeft)} kaldı`
    : next.kind === "today"
      ? `${formatDuration(next.minutesUntil)} sonra`
      : next.daysAhead === 1
        ? "Yarın"
        : WEEKDAYS[slot.weekday - 1];

  return (
    <section className={`card card-raised relative overflow-hidden p-5 sm:p-6 ${now ? "ring-2 ring-honey-400" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <span
          className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold ${
            now ? "bg-honey-100 text-honey-700" : "bg-bee-50 text-bee-700"
          }`}
        >
          {now && <span className="live-dot h-2 w-2 rounded-full bg-ok" />}
          {now ? "Şu an derste" : "Sıradaki ders"}
        </span>
        <span className="text-[13px] font-semibold text-muted">{when}</span>
      </div>

      <div className="mt-4 flex items-start gap-3.5">
        <span
          className="mt-1 h-11 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: course.color }}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <h2 className="font-display text-[24px] leading-[1.1] font-bold text-ink sm:text-[28px]">{course.name}</h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink tabular-nums">
              <Clock size={15} {...ICON} className="text-subtle" />
              {hhmm(slot.start_time)} – {hhmm(slot.end_time)}
            </span>
            {slot.room && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} {...ICON} className="text-subtle" />
                {slot.room}
              </span>
            )}
            {course.code && <span className="font-semibold text-subtle">{course.code}</span>}
          </p>
        </div>
      </div>

      {now && (
        <>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <div
              className="h-full rounded-full bg-gradient-to-r from-honey-500 to-honey-300"
              style={{ width: `${next.progress}%` }}
            />
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-display text-[17px] font-bold text-ink">
              {record ? "Yoklaman kayıtlı." : "Derse gittin mi?"}
            </p>
            <AttendanceButtons slotId={slot.id} courseId={course.id} date={next.date} record={record} />
          </div>
        </>
      )}
    </section>
  );
}

/* ---------------- Haftalık özet: petek ---------------- */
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
      <div className="flex items-baseline justify-between">
        <h2 className="h-card">Bu hafta</h2>
        <span className="font-display text-[26px] leading-none font-bold text-bee-600 dark:text-bee-700">
          {rate === null ? "–" : `%${rate}`}
        </span>
      </div>

      {/* Gün gün petek: her ders saati bir hücre */}
      <div className="mt-5 grid grid-cols-7 gap-1">
        {days.map((d) => (
          <div key={d.date} className="flex flex-col items-center gap-2">
            <div className="flex min-h-6 flex-col items-center justify-end gap-0.5">
              {d.items.length === 0 ? (
                <span className="mb-2 h-[3px] w-3 rounded-full bg-line-strong" aria-label="Ders yok" />
              ) : (
                d.items.map((it, i) => <Hex key={i} state={it.status as HexState} size={18} />)
              )}
            </div>
            <span
              className={`text-[12px] font-semibold ${d.isToday ? "font-bold text-bee-600 dark:text-bee-700" : "text-subtle"}`}
            >
              {WEEKDAYS_SHORT[d.weekday - 1]}
            </span>
          </div>
        ))}
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-[13px]">
        <div className="flex items-center gap-1.5">
          <Hex state="attended" size={13} />
          <dt className="text-muted">Gittin</dt>
          <dd className="ml-auto font-bold text-ink tabular-nums">{attended}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <Hex state="missed" size={13} />
          <dt className="text-muted">Gitmedin</dt>
          <dd className="ml-auto font-bold text-ink tabular-nums">{missed}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <Hex state="open" size={13} />
          <dt className="text-muted">Bekleyen</dt>
          <dd className="ml-auto font-bold text-ink tabular-nums">{open}</dd>
        </div>
      </dl>
    </section>
  );
}

/* ---------------- Bugünün programı: zaman çizelgesi ---------------- */
function OccRow({ o, showDate = false }: { o: Occurrence; showDate?: boolean }) {
  return (
    <li className="relative flex gap-3.5 py-3">
      <div className="w-11 shrink-0 pt-0.5 text-right leading-tight">
        <p className="font-display text-[15px] font-bold text-ink tabular-nums">{hhmm(o.slot.start_time)}</p>
        <p className="text-[11px] font-medium text-subtle tabular-nums">{hhmm(o.slot.end_time)}</p>
      </div>
      <span className="relative z-10 mt-1.5 shrink-0">
        <svg width="13" height="15" viewBox="0 0 24 27" aria-hidden="true">
          <path d="M12 1.5 L22.5 7.5 V19.5 L12 25.5 L1.5 19.5 V7.5 Z" fill={o.course.color} />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-ink">{o.course.name}</p>
        <p className="truncate text-[13px] text-muted">
          {showDate ? formatDateTr(o.date) : o.slot.room || "Derslik eklenmemiş"}
        </p>
        <div className="mt-2.5">
          {o.started ? (
            <AttendanceButtons slotId={o.slot.id} courseId={o.course.id} date={o.date} record={o.record} compact />
          ) : (
            <span className="badge badge-neutral">Başlamadı</span>
          )}
        </div>
      </div>
    </li>
  );
}

/* Saat sütunuyla hücre arasındaki dikey çizgi */
const RAIL =
  "relative before:absolute before:top-5 before:bottom-5 before:left-[83px] sm:before:left-[87px] before:w-[2px] before:rounded-full before:bg-line";

export function TodayCard({ todays, pending }: { todays: Occurrence[]; pending: Occurrence[] }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-baseline justify-between px-5 pt-5 sm:px-6">
        <h2 className="h-card">Bugün</h2>
        <span className="text-[13px] font-semibold text-muted">{todays.length} ders</span>
      </div>
      {todays.length === 0 ? (
        <p className="px-5 pt-2 pb-5 text-[14px] text-muted sm:px-6">Bugün ders yok. Resmî olarak dinlenme günü.</p>
      ) : (
        <ul className={`px-5 pb-2 sm:px-6 ${RAIL}`}>
          {todays.map((o) => (
            <OccRow key={o.slot.id} o={o} />
          ))}
        </ul>
      )}
      {pending.length > 0 && (
        <div className="bg-honey-50 px-5 pt-4 pb-1 sm:px-6">
          <div className="flex items-center gap-3">
            <BeeMascot mood="worried" size={46} animated={false} className="shrink-0" />
            <div>
              <p className="font-display text-[16px] font-bold text-ink">{pending.length} ders cevap bekliyor</p>
              <p className="text-[13px] text-muted">Son 7 gün. Cevaplamazsan devamsızlığın eksik sayılır.</p>
            </div>
          </div>
          <ul className={RAIL}>
            {pending.slice(0, 5).map((o) => (
              <OccRow key={`${o.slot.id}-${o.date}`} o={o} showDate />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/* ---------------- Devamsızlık: hak peteği ---------------- */
export function remainingText(s: CourseStats) {
  if (s.remaining < 0) return `${-s.remaining} ders aşıldı`;
  if (s.remaining === 0) return "Hak kalmadı";
  return `${s.remaining} hak kaldı`;
}

const LEVEL_TEXT = {
  safe: "text-muted",
  warning: "text-honey-700",
  danger: "text-miss",
} as const;

/** Dersin rengiyle yumuşak kare ve kısaltması */
export function CourseTile({ course, size = 40 }: { course: Course; size?: number }) {
  const short =
    course.name
      .split(/\s+/)
      .filter((w) => /^[A-Za-zÇĞİÖŞÜçğıöşü]/.test(w) && !["ve", "ile"].includes(w.toLocaleLowerCase("tr-TR")))
      .slice(0, 2)
      .map((w) => w.charAt(0).toLocaleUpperCase("tr-TR"))
      .join("") || "?";
  return (
    <span
      className="grid shrink-0 place-items-center rounded-[13px] font-display text-[13px] font-bold"
      style={{
        width: size,
        height: size,
        backgroundColor: `color-mix(in srgb, ${course.color} 15%, var(--surface))`,
        color: `color-mix(in srgb, ${course.color} 80%, var(--ink))`,
      }}
      aria-hidden="true"
    >
      {short}
    </span>
  );
}

export function AbsenceCard({ stats }: { stats: CourseStats[] }) {
  const order = { danger: 0, warning: 1, safe: 2 };
  const sorted = [...stats].sort((a, b) => order[a.level] - order[b.level] || a.remaining - b.remaining);
  const risky = sorted.filter((s) => s.level !== "safe").length;
  return (
    <section className="card card-pad">
      <CardHead title="Devamsızlık hakların" href="/panel/devamsizlik" link="Tümü" />
      <p className="mt-0.5 text-[13px] text-muted">
        {risky === 0 ? "Bütün derslerde rahatsın." : `${risky} derste sınıra yaklaştın.`}
      </p>
      <ul className="mt-4 space-y-4">
        {sorted.slice(0, 5).map((s) => (
          <li key={s.course.id}>
            <div className="flex items-center gap-3">
              <CourseTile course={s.course} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold text-ink">{s.course.name}</span>
                <span className={`text-[12px] font-semibold ${LEVEL_TEXT[s.level]}`}>{remainingText(s)}</span>
              </span>
            </div>
            <div className="mt-1.5 pl-[52px]">
              {s.course.absence_limit > 0 && s.course.absence_limit <= 12 ? (
                <AbsenceHoney used={s.missed} limit={s.course.absence_limit} size={15} />
              ) : (
                <span className="text-[12px] font-semibold text-muted tabular-nums">
                  {s.missed}/{s.course.absence_limit} hak kullanıldı
                </span>
              )}
            </div>
          </li>
        ))}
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
      <CardHead title="Haftan" href="/panel/program" link="Düzenle" />
      <div className="-mx-1 mt-4 overflow-x-auto px-1 pb-2">
        <div
          className="grid min-w-[560px] gap-2"
          style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: dayCount }, (_, i) => i + 1).map((d) => {
            const isToday = d === todayWeekday;
            const list = slots.filter((s) => s.weekday === d).sort((a, b) => a.start_time.localeCompare(b.start_time));
            return (
              <div key={d} className={`rounded-[16px] p-1.5 ${isToday ? "bg-bee-50" : ""}`}>
                <p className={`px-1 pb-2 text-[12px] font-bold ${isToday ? "text-bee-700" : "text-muted"}`}>
                  {WEEKDAYS_SHORT[d - 1]}
                  {isToday && <span className="ml-1 font-semibold">· bugün</span>}
                </p>
                <div className="space-y-1.5">
                  {list.length === 0 && <div className="h-10 rounded-[10px] border border-dashed border-line-strong" />}
                  {list.map((s) => (
                    <Link
                      key={s.id}
                      href={`/panel/program/${s.course.id}`}
                      className="block rounded-[10px] border-l-[3px] px-2 py-1.5 transition hover:-translate-y-0.5"
                      style={{
                        borderColor: s.course.color,
                        backgroundColor: `color-mix(in srgb, ${s.course.color} 12%, var(--surface))`,
                      }}
                    >
                      <span className="text-[11px] font-bold text-muted tabular-nums">{hhmm(s.start_time)}</span>
                      <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug font-bold text-ink">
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
    {
      done: true,
      title: "Hesabını oluşturdun",
      text: "Kovana hoş geldin.",
      href: null,
    },
    {
      done: profileDone,
      title: "Okul bilgilerini tamamla",
      text: "Üniversite, bölüm ve sınıf.",
      href: "/panel/profil",
    },
    {
      done: false,
      title: "Programını ekle",
      text: "Ekran görüntüsü, PDF ya da Excel yükle; istersen elle gir.",
      href: "/panel/program/aktar",
    },
  ];
  return (
    <section className="card card-raised overflow-hidden">
      <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <h2 className="font-display text-[28px] leading-[1.08] font-bold text-ink">
            Programını kuralım, gerisi bende.
          </h2>
          <p className="mt-2 max-w-md text-muted">
            Derslerini bir kez ekle. Ders saatinde ben sorarım, sen tek dokunuşla cevaplarsın.
          </p>
          <ol className="mt-6 space-y-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex items-center gap-3">
                <span className="relative grid h-8 w-8 shrink-0 place-items-center">
                  <Hex state={s.done ? "attended" : "upcoming"} size={30} className="absolute" />
                  <span className="relative text-[13px] font-bold text-night">
                    {s.done ? <Check size={15} strokeWidth={3} /> : i + 1}
                  </span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-[14px] font-bold ${s.done ? "text-muted line-through" : "text-ink"}`}>
                    {s.title}
                  </p>
                  <p className="text-[13px] text-muted">{s.text}</p>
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
        <BeeMascot mood="happy" size={180} className="mx-auto" />
      </div>
    </section>
  );
}
