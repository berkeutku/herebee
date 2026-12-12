import { CalendarClock, Flag, GraduationCap, Sparkles, Users } from "lucide-react";
import { archiveProgram, confirmGrade, keepProgram } from "@/app/panel/actions";
import { addClassProgram, reportClassProgramAction } from "@/app/panel/program/aktar/actions";
import type { SharedProgram } from "@/lib/shared-program";
import { ICON } from "@/lib/ui";

const DAY = ["", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

/** "Sınıfının programı hazır": aynı okul, bölüm ve sınıftan biri programını paylaşmış */
export function ClassProgramCard({
  program,
  classLabel,
  from = "panel",
}: {
  program: SharedProgram;
  classLabel: string;
  from?: "panel" | "aktar";
}) {
  const shown = program.courses.slice(0, 6);
  const more = program.courses.length - shown.length;
  return (
    <section className="card overflow-hidden border-bee-200">
      <div className="flex items-start gap-3 bg-bee-50 p-5 sm:p-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-bee-600 text-white">
          <Users size={20} {...ICON} />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-ink">Sınıfının programı hazır</h2>
          <p className="mt-0.5 text-sm text-muted">
            {classLabel} için bir sınıf arkadaşın programı paylaştı: <b className="text-ink">{program.course_count} ders</b>.
            Tek dokunuşla ekle, sonra istediğin gibi düzenle.
          </p>
        </div>
      </div>
      <ul className="divide-y divide-line px-5 sm:px-6">
        {shown.map((c, i) => (
          <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span className="min-w-0 truncate font-medium text-ink">{c.name}</span>
            <span className="shrink-0 text-xs text-muted tabular-nums">
              {c.slots
                .slice(0, 2)
                .map((s) => `${DAY[s.weekday]} ${s.start}`)
                .join(", ")}
              {c.slots.length > 2 ? "…" : ""}
            </span>
          </li>
        ))}
        {more > 0 && <li className="py-2.5 text-xs text-muted">ve {more} ders daha</li>}
      </ul>
      <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:px-6">
        <form action={addClassProgram.bind(null, program.id)}>
          <button className="btn btn-primary w-full sm:w-auto">
            <Sparkles size={16} {...ICON} />
            Programıma ekle
          </button>
        </form>
        <p className="text-xs text-muted">Seçmeli derslerin farklıysa ekledikten sonra silebilir ya da yenisini ekleyebilirsin.</p>
      </div>
      <form
        action={reportClassProgramAction.bind(null, program.id)}
        className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 sm:px-6"
      >
        <input type="hidden" name="from" value={from} />
        <span className="text-xs text-muted">Dersler ya da saatler senin programınla uyuşmuyor mu?</span>
        <button className="btn btn-ghost btn-sm shrink-0 text-muted">
          <Flag size={14} {...ICON} />
          Bu program yanlış
        </button>
      </form>
    </section>
  );
}

/** Yeni eğitim yılı: sınıf onayı */
export function GradeCheckCard({ grade, next, termLabel }: { grade: string; next: string | null; termLabel: string }) {
  return (
    <section className="card card-pad flex flex-col gap-4 sm:flex-row sm:items-center">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-honey-100 text-honey-700">
        <GraduationCap size={20} {...ICON} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="h-card">Yeni eğitim yılı: {termLabel}</h2>
        <p className="mt-0.5 text-sm text-muted">
          Hâlâ <b className="text-ink">{grade}</b> mısın? Bölüm programında doğru sütunun okunması için sınıfın güncel olmalı.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <form action={confirmGrade}>
          <input type="hidden" name="grade" value={grade} />
          <button className="btn btn-secondary btn-sm">Evet, {grade}</button>
        </form>
        {next && (
          <form action={confirmGrade}>
            <input type="hidden" name="grade" value={next} />
            <button className="btn btn-primary btn-sm">{next.replace("sınıf", "sınıfa")} geçtim</button>
          </form>
        )}
      </div>
    </section>
  );
}

/** Yeni dönem: geçen dönemin programı hâlâ duruyor */
export function NewTermCard({ termLabel, oldLabel }: { termLabel: string; oldLabel: string | null }) {
  return (
    <section className="card card-pad">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-bee-50 text-bee-700">
          <CalendarClock size={20} {...ICON} />
        </span>
        <div className="min-w-0">
          <h2 className="h-card">Yeni dönem başladı: {termLabel}</h2>
          <p className="mt-0.5 text-sm text-muted">
            Programın {oldLabel ? `${oldLabel} dönemine` : "geçen döneme"} ait. Ders saatlerin değiştiyse eski programı arşivle ve
            yenisini aktar. Devamsızlık geçmişin silinmez.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <form action={archiveProgram}>
          <button className="btn btn-primary btn-sm">Arşivle ve yeni programı aktar</button>
        </form>
        <form action={keepProgram}>
          <button className="btn btn-ghost btn-sm">Program aynı, devam et</button>
        </form>
      </div>
    </section>
  );
}
