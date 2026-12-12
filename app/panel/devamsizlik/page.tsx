import Link from "next/link";
import { Plus } from "lucide-react";
import AttendanceButtons from "@/components/AttendanceButtons";
import BeeMascot from "@/components/BeeMascot";
import { remainingText } from "@/components/dashboard";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import TermSummaryCard from "@/components/TermSummaryCard";
import { buildTermSummary } from "@/lib/term-summary";
import { courseStats, loadAttendance, loadCourses } from "@/lib/data";
import { getUser } from "@/lib/supabase/server";
import { formatDateTr, hhmm, istanbulParts } from "@/lib/time";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Devamsızlık" };

const LEVEL = {
  safe: { bar: "bg-ok", badge: "badge-ok", label: "Rahat" },
  warning: { bar: "bg-honey-500", badge: "badge-warn", label: "Dikkat" },
  danger: { bar: "bg-miss", badge: "badge-miss", label: "Sınırda" },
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

  if (stats.length === 0) {
    return (
      <>
        <PageHeader title="Devamsızlık" description="Ders bazında devamsızlık ve kalan hakların." />
        <section className="card flex flex-col items-center px-6 py-12 text-center">
          <BeeMascot mood="sleepy" size={120} animated={false} />
          <h2 className="mt-4 font-display text-xl font-bold text-ink">Sayacak bir şey yok, henüz</h2>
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
    (a, s) => ({ attended: a.attended + s.attended, missed: a.missed + s.missed, cancelled: a.cancelled + s.cancelled }),
    { attended: 0, missed: 0, cancelled: 0 },
  );
  const rate = totals.attended + totals.missed > 0 ? Math.round((totals.attended / (totals.attended + totals.missed)) * 100) : null;
  const danger = stats.filter((s) => s.level === "danger");
  const summary = buildTermSummary(stats, istanbulParts().date);
  const order = { danger: 0, warning: 1, safe: 2 };
  const sorted = [...stats].sort((a, b) => order[a.level] - order[b.level] || a.remaining - b.remaining);

  return (
    <div className="space-y-6">
      <PageHeader title="Devamsızlık" description="Ders bazında devamsızlık ve kalan hakların." />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Genel katılım", value: rate === null ? "–" : `%${rate}` },
          { label: "Gittiğin ders", value: totals.attended },
          { label: "Devamsızlık", value: totals.missed },
          { label: "Riskli ders", value: stats.filter((s) => s.level !== "safe").length },
        ].map((k) => (
          <div key={k.label} className="card p-4">
            <p className="text-xs font-semibold text-muted">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">{k.value}</p>
          </div>
        ))}
      </section>

      {summary && <TermSummaryCard summary={summary} />}

      {danger.length > 0 && (
        <section className="card flex items-center gap-4 border-miss/20 bg-miss-soft/60 p-4 sm:p-5">
          <BeeMascot mood="worried" size={64} animated={false} className="shrink-0" />
          <div>
            <p className="font-semibold text-ink">
              {danger.map((d) => d.course.name).join(", ")} için hakkın {danger.length > 1 ? "bitti ya da bitmek üzere" : "bitti"}.
            </p>
            <p className="text-sm text-muted">Bir devamsızlık daha dersten kalmana yol açabilir. Gerekirse hocanla konuş.</p>
          </div>
        </section>
      )}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {sorted.map((s) => {
          const l = LEVEL[s.level];
          const pct =
            s.course.absence_limit > 0 ? Math.min(100, Math.round((s.missed / s.course.absence_limit) * 100)) : s.missed > 0 ? 100 : 0;
          const history = attendance.filter((a) => a.course_id === s.course.id);
          return (
            <li key={s.course.id} className="card card-pad min-w-0">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: s.course.color }} />
                  <h2 className="truncate font-semibold text-ink">{s.course.name}</h2>
                </div>
                <span className={`badge ${l.badge}`}>{l.label}</span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <p className="font-display text-3xl leading-none font-bold text-ink tabular-nums">
                  {s.missed}
                  <span className="text-base font-semibold text-subtle"> / {s.course.absence_limit}</span>
                </p>
                <p className="text-sm font-semibold text-muted">{remainingText(s)}</p>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-tint/[0.06]">
                <div className={`h-full rounded-full ${l.bar}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-3 text-sm text-muted">
                {s.attended} kez gittin
                {s.cancelled > 0 ? ` · ${s.cancelled} ders yapılmadı` : ""}
              </p>

              {history.length > 0 && (
                <details className="group mt-4 border-t border-line pt-3">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-bee-700 marker:hidden">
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
                          <AttendanceButtons slotId={a.slot_id ?? ""} courseId={a.course_id} date={a.class_date} record={a} />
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
    </div>
  );
}
