import Link from "next/link";
import { Plus } from "lucide-react";
import AttendanceButtons from "@/components/AttendanceButtons";
import BeeMascot from "@/components/BeeMascot";
import { CourseTile, remainingText } from "@/components/dashboard";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import TermSummaryCard from "@/components/TermSummaryCard";
import { buildTermSummary } from "@/lib/term-summary";
import { courseStats, loadAttendance, loadCourses } from "@/lib/data";
import { getClient } from "@/lib/supabase/server";
import { formatDateTr, hhmm, istanbulParts } from "@/lib/time";
import { ICON } from "@/lib/ui";
import { AbsenceHoney, Hex } from "@/components/Hex";

export const metadata = { title: "Devamsızlık" };

const LEVEL = {
  safe: { bar: "bg-ok", badge: "badge-ok", label: "Rahat" },
  warning: { bar: "bg-honey-500", badge: "badge-warn", label: "Dikkat" },
  danger: { bar: "bg-miss", badge: "badge-miss", label: "Sınırda" },
} as const;

export default async function AbsencePage() {
  const supabase = await getClient();

  let courses, attendance;
  try {
    [courses, attendance] = await Promise.all([loadCourses(supabase), loadAttendance(supabase)]);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }

  const stats = courseStats(courses, attendance);
  const slotById = new Map(courses.flatMap((c) => c.hb_slots.map((s) => [s.id, s])));

  if (stats.length === 0) {
    return (
      <>
        <PageHeader title="Devamsızlık" description="Ders bazında devamsızlık ve kalan hakların." />
        <section className="card card-raised flex flex-col items-center px-6 py-12 text-center">
          <BeeMascot mood="sleepy" size={150} />
          <h2 className="mt-4 font-display text-[24px] leading-tight font-bold text-ink">Sayacak bir şey yok, henüz</h2>
          <p className="mt-1 max-w-sm text-muted">Ders ekle; cevapların burada ders ders sayılsın.</p>
          <Link href="/panel/program/yeni" className="btn btn-primary mt-6">
            <Plus size={16} {...ICON} />
            Ders ekle
          </Link>
        </section>
      </>
    );
  }

  const totals = stats.reduce(
    (a, s) => ({
      attended: a.attended + s.attended,
      missed: a.missed + s.missed,
      cancelled: a.cancelled + s.cancelled,
    }),
    { attended: 0, missed: 0, cancelled: 0 },
  );
  const rate =
    totals.attended + totals.missed > 0
      ? Math.round((totals.attended / (totals.attended + totals.missed)) * 100)
      : null;
  const danger = stats.filter((s) => s.level === "danger");
  const summary = buildTermSummary(stats, istanbulParts().date);
  const order = { danger: 0, warning: 1, safe: 2 };
  const sorted = [...stats].sort((a, b) => order[a.level] - order[b.level] || a.remaining - b.remaining);
  const risky = stats.filter((s) => s.level !== "safe").length;
  const bee =
    danger.length > 0
      ? {
          mood: "worried" as const,
          say: `${danger[0].course.name} dersinde hakkın bitti ya da bitmek üzere. Bir dahakine birlikte gidelim.`,
        }
      : rate !== null && rate >= 85
        ? {
            mood: "party" as const,
            say: `Katılımın %${rate}. Kovanın en çalışkan arısı sensin.`,
          }
        : risky > 0
          ? {
              mood: "cool" as const,
              say: `${risky} derste dikkat. Peteğin yarısı dolmadan toparlarız.`,
            }
          : {
              mood: "cool" as const,
              say: "Hakların yerinde. Böyle devam, Bee.",
            };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Devamsızlık"
        description="Her dersin kalan hakkı bir petek. Bal rengi hücreler kalan hakların."
        bee={bee}
        ring={{ rate, label: rate == null ? "Henüz katılım kaydı yok" : `Genel katılım yüzde ${rate}` }}
      />

      {/* Üç sayı: genel oran zaten üstteki halkada */}
      <section className="card">
        <dl className="grid grid-cols-3 divide-x divide-line">
          {[
            { label: "Gittiğin ders", value: totals.attended },
            { label: "Devamsızlık", value: totals.missed },
            { label: "Riskli ders", value: risky },
          ].map((k) => (
            <div key={k.label} className="flex flex-col justify-center px-4 py-4 sm:px-6">
              <dd className="font-display text-[28px] leading-tight font-bold text-ink tabular-nums">{k.value}</dd>
              <dt className="text-[12px] font-semibold text-muted">{k.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {summary && <TermSummaryCard summary={summary} />}

      {danger.length > 0 && (
        <section className="card flex items-center gap-4 bg-miss-soft p-4 sm:p-5">
          <BeeMascot mood="worried" size={64} animated={false} className="shrink-0" />
          <div>
            <p className="font-bold text-ink">
              {danger.map((d) => d.course.name).join(", ")} için hakkın{" "}
              {danger.length > 1 ? "bitti ya da bitmek üzere" : "bitti"}.
            </p>
            <p className="text-sm text-muted">
              Bir devamsızlık daha dersten kalmana yol açabilir. Gerekirse hocanla konuş.
            </p>
          </div>
        </section>
      )}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {sorted.map((s) => {
          const l = LEVEL[s.level];
          const history = attendance.filter((a) => a.course_id === s.course.id);
          // Dönem peteği: her cevap bir hücre, eskiden yeniye
          const timeline = [...history].sort((a, b) => a.class_date.localeCompare(b.class_date));
          return (
            <li key={s.course.id} className="card min-w-0 overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 pt-5">
                <div className="flex min-w-0 items-center gap-3">
                  <CourseTile course={s.course} />
                  <h2 className="truncate font-display text-[17px] font-bold text-ink">{s.course.name}</h2>
                </div>
                <span className={`badge ${l.badge}`}>{l.label}</span>
              </div>

              <div className="px-5 pt-4 pb-5">
                <div className="flex items-end justify-between gap-3">
                  <p className="font-display text-[28px] leading-none font-bold text-ink">{remainingText(s)}</p>
                  <p className="text-[13px] font-semibold text-muted tabular-nums">
                    {s.missed}/{s.course.absence_limit} kullanıldı
                  </p>
                </div>
                <div className="mt-3">
                  {s.course.absence_limit > 0 && s.course.absence_limit <= 12 ? (
                    <AbsenceHoney used={s.missed} limit={s.course.absence_limit} size={24} />
                  ) : (
                    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className={`h-full ${l.bar}`}
                        style={{
                          width: `${s.course.absence_limit > 0 ? Math.min(100, Math.round((s.missed / s.course.absence_limit) * 100)) : s.missed > 0 ? 100 : 0}%`,
                        }}
                      />
                    </div>
                  )}
                </div>

                {timeline.length > 0 && (
                  <div className="mt-4 rounded-[14px] bg-surface-2 px-3 py-2.5">
                    <p className="text-[12px] font-bold text-muted">
                      Dönem peteği · {s.attended} kez gittin
                      {s.cancelled > 0 ? `, ${s.cancelled} ders yapılmadı` : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-[3px]">
                      {timeline.map((a) => (
                        <Hex
                          key={a.id}
                          state={a.status}
                          size={14}
                          title={`${formatDateTr(a.class_date)}: ${a.status === "attended" ? "gittin" : a.status === "missed" ? "gitmedin" : "ders yapılmadı"}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {history.length > 0 && (
                  <details className="group mt-4 border-t border-line pt-3">
                    <summary className="cursor-pointer list-none text-[14px] font-bold text-bee-600 marker:hidden dark:text-bee-700">
                      Geçmiş ({history.length})
                      <span className="ml-1 inline-block transition group-open:rotate-90">›</span>
                    </summary>
                    <ul className="mt-2 divide-y divide-line">
                      {history.map((a) => {
                        const slot = a.slot_id ? slotById.get(a.slot_id) : undefined;
                        return (
                          <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                            <span className="text-sm text-ink">
                              {formatDateTr(a.class_date)}
                              {slot ? <span className="text-muted"> · {hhmm(slot.start_time)}</span> : ""}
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
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
