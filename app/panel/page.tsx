import Link from "next/link";
import { ChevronRight, CircleCheck, KeyRound, Plus, Sparkles, UserRound } from "lucide-react";
import { ClassProgramCard, GradeCheckCard, NewTermCard } from "@/components/ClassNotices";
import {
  AbsenceCard,
  NextClassCard,
  Onboarding,
  TodayCard,
  WeekGridCard,
  WeekStatsCard,
} from "@/components/dashboard";
import PushToggle from "@/components/PushToggle";
import SetupNotice from "@/components/SetupNotice";
import { greeting } from "@/lib/copy";
import { findNextClass, weekSummary } from "@/lib/dashboard";
import { courseStats, loadAttendance, loadCourses, occurrences } from "@/lib/data";
import { PREF_LABELS, readPrefs } from "@/lib/notify-prefs";
import { recoveryMeta } from "@/lib/recovery";
import { findClassProgram } from "@/lib/shared-program";
import { nextGrade, termLabel, termOf } from "@/lib/term";
import { buildTermSummary, isTermEnd, percentDative } from "@/lib/term-summary";
import { getClient, getUser } from "@/lib/supabase/server";
import { formatDateTr, hhmm, istanbulParts } from "@/lib/time";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Bugün" };

export default async function TodayPage({ searchParams }: PageProps<"/panel">) {
  const { sinif } = await searchParams;
  const supabase = await getClient();
  const userP = getUser();

  let courses, attendance;
  try {
    [courses, attendance] = await Promise.all([loadCourses(supabase), loadAttendance(supabase), userP]);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }
  const { user } = await userP;
  const meta = user?.user_metadata ?? {};
  const profileDone = Boolean(meta.department && meta.grade);

  const now = istanbulParts();
  const occ = occurrences(courses, attendance, 7);
  const todays = occ.filter((o) => o.date === now.date);
  const pending = occ.filter((o) => o.date !== now.date && !o.record).reverse();
  const stats = courseStats(courses, attendance);
  // Dönem sonu (Ocak / Haziran): paylaşılabilir özet panelde öne çıkar
  const termSummary = isTermEnd(now.date) ? buildTermSummary(stats, now.date) : null;
  const next = findNextClass(courses);
  const week = weekSummary(occ, courses);
  const prefs = readPrefs(meta);
  const nextRecord =
    next?.kind === "now" ? todays.find((o) => o.slot.id === next.slot.id)?.record : undefined;

  // Dönem ve sınıf: yeni dönemde eski program, yeni eğitim yılında sınıf onayı
  const term = termOf(now.date);
  const programTerms = [...new Set(courses.map((c) => c.term).filter(Boolean))] as string[];
  const staleTerm = programTerms.length > 0 && !programTerms.includes(term.key) ? programTerms[0] : null;
  const grade = String(meta.grade ?? "");
  const joinedBefore = (user?.created_at ?? "") < term.startDate;
  const askGrade = term.season === "guz" && !!grade && meta.grade_term !== term.key && joinedBefore && !!nextGrade(grade);
  // Hiç dersi yoksa: sınıfından biri programı paylaştı mı?
  const classProgram = courses.length === 0 && !askGrade ? await findClassProgram(meta, user?.id).catch(() => null) : null;

  // Kişisel özet cümlesi
  const upcoming = todays.find((o) => !o.started);
  const summary =
    todays.length === 0
      ? "Bugün dersin yok. Program boş, kafa rahat."
      : upcoming
        ? `Bugün ${todays.length} dersin var. Sıradaki ${upcoming.course.name}, ${hhmm(upcoming.slot.start_time)}'da.`
        : "Bugünkü derslerin bitti. Gün kapandı.";

  return (
    <div className="space-y-6">
      {/* Karşılama */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted">{formatDateTr(now.date)}</p>
          <h1 className="mt-1 font-display text-[28px] leading-tight font-bold text-ink sm:text-[32px]">
            {greeting(now.minutes)}
          </h1>
          <p className="mt-1 text-muted">{courses.length > 0 ? summary : "Kurulum birkaç dakika sürer."}</p>
        </div>
        {courses.length > 0 && (
          <Link href="/panel/program/yeni" className="btn btn-secondary self-start sm:self-auto">
            <Plus size={16} {...ICON} />
            Ders ekle
          </Link>
        )}
      </header>

      {sinif === "eklendi" && (
        <p className="alert alert-ok" role="status">
          <CircleCheck size={16} {...ICON} className="mt-0.5 shrink-0" />
          Sınıfının programı eklendi. Seçmeli derslerin farklıysa Program sayfasından düzenleyebilirsin.
        </p>
      )}
      {sinif === "bildirildi" && (
        <p className="alert alert-ok" role="status">
          <CircleCheck size={16} {...ICON} className="mt-0.5 shrink-0" />
          Teşekkürler Bee, bildirdin. Programını kendin aktarabilirsin: Program → İçe aktar.
        </p>
      )}
      {askGrade && <GradeCheckCard grade={grade} next={nextGrade(grade)} termLabel={term.label} />}
      {staleTerm && <NewTermCard termLabel={term.label} oldLabel={termLabel(staleTerm)} />}
      {termSummary && !staleTerm && (
        <Link
          href="/panel/devamsizlik#ozet"
          className="card flex items-center gap-4 border-bee-200 bg-bee-50 p-4 transition hover:border-bee-300 sm:p-5"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-bee-600 text-white">
            <Sparkles size={20} {...ICON} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display font-bold text-ink">
              Dönem bitiyor Bee. Derslerin {percentDative(termSummary.rate)} gittin.
            </span>
            <span className="block text-sm text-muted">Unvanın hazır: {termSummary.title}. Gör ve paylaş.</span>
          </span>
          <ChevronRight size={18} {...ICON} className="shrink-0 text-muted" />
        </Link>
      )}
      {classProgram && (
        <ClassProgramCard
          program={classProgram}
          classLabel={[meta.department, meta.grade].filter(Boolean).join(" · ")}
        />
      )}

      {/* Eski hesaplar: kayıt sırasında kurtarma kodu almamış olanlar */}
      {!recoveryMeta(user).hb_recovery && (
        <Link href="/panel/kurtarma" className="alert alert-warn hover:border-honey-400">
          <KeyRound size={18} {...ICON} className="mt-0.5 shrink-0" />
          <span>
            <b className="font-semibold">Kurtarma kodu oluştur.</b> Şifreni unutursan hesabına sadece bu kodla girebilirsin.
          </span>
        </Link>
      )}

      {courses.length > 0 && !profileDone && (
        <Link href="/panel/profil" className="alert alert-info hover:border-bee-200">
          <UserRound size={18} {...ICON} className="mt-0.5 shrink-0" />
          <span>
            <b className="font-semibold">Profilini tamamla.</b> Bölüm ve sınıf bilgin eksik, bir dakikanı alır.
          </span>
        </Link>
      )}

      {courses.length === 0 ? (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <Onboarding profileDone={profileDone} />
          </div>
          <PushToggle />
        </div>
      ) : (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <NextClassCard next={next} record={nextRecord} />
            </div>
            <WeekStatsCard {...week} />
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <TodayCard todays={todays} pending={pending} />
            </div>
            <AbsenceCard stats={stats} />
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <WeekGridCard courses={courses} todayWeekday={now.weekday} />
            </div>
            <PushToggle
              reminders={[
                { label: PREF_LABELS.pre.title, on: prefs.pre },
                { label: PREF_LABELS.morning.title, on: prefs.morning },
                { label: PREF_LABELS.weekly.title, on: prefs.weekly },
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}
