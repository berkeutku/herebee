import Link from "next/link";
import { ChevronRight, CircleCheck, KeyRound, Plus, Sparkles, UserPlus, UserRound } from "lucide-react";
import { ClassProgramCard, GradeCheckCard, NewTermCard } from "@/components/ClassNotices";
import { AbsenceCard, NextClassCard, Onboarding, TodayCard, WeekGridCard, WeekStatsCard } from "@/components/dashboard";
import GapCard from "@/components/bosluk/GapCard";
import HexRing from "@/components/HexRing";
import PanelHero from "@/components/PanelHero";
import type { BeeMood } from "@/components/BeeMascot";
import PauseCard from "@/components/PauseCard";
import PushToggle from "@/components/PushToggle";
import SetupNotice from "@/components/SetupNotice";
import { greeting } from "@/lib/copy";
import { loadGapCard } from "@/lib/bosluk";
import { findNextClass, weekSummary } from "@/lib/dashboard";
import { courseStats, loadAttendance, loadCourses, occurrences } from "@/lib/data";
import { loadUpcoming } from "@/lib/events";
import { todayGaps } from "@/lib/gaps";
import UpcomingCard from "@/components/takvim/UpcomingCard";
import { PREF_LABELS, readPrefs } from "@/lib/notify-prefs";
import { activePause, inBreakSeason, isPausedOn, readPauses, trDate } from "@/lib/pause";
import { pauseProps } from "@/lib/pause-view";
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
  const upcomingEvents = user ? await loadUpcoming(user.id).catch(() => []) : [];
  const profileDone = Boolean(meta.department && meta.grade);

  const now = istanbulParts();
  // Derslere ara verildiyse o günler hesaptan ve listeden düşer
  const pauses = readPauses(meta);
  const paused = activePause(pauses, now.date);
  const occ = occurrences(courses, attendance, 7, (d) => isPausedOn(pauses, d));
  const todays = occ.filter((o) => o.date === now.date);
  const pending = occ.filter((o) => o.date !== now.date && !o.record).reverse();
  const stats = courseStats(courses, attendance);
  // Dönem sonu (Ocak / Haziran): paylaşılabilir özet panelde öne çıkar
  const termSummary = isTermEnd(now.date) ? buildTermSummary(stats, now.date) : null;
  const next = paused ? null : findNextClass(courses);
  const week = weekSummary(occ, courses);
  const prefs = readPrefs(meta);
  // BOŞLUK: iki ders arasındaki boş zaman (tablolar kurulmadıysa kart görünmez)
  const cancelled = new Set(
    attendance.filter((a) => a.class_date === now.date && a.status === "cancelled").map((a) => a.slot_id ?? ""),
  );
  const gapCard = user
    ? await loadGapCard(
        user.id,
        String(meta.university ?? "").trim(),
        paused ? [] : todayGaps(courses, now, cancelled),
      ).catch(() => null)
    : null;
  const nextRecord = next?.kind === "now" ? todays.find((o) => o.slot.id === next.slot.id)?.record : undefined;

  // Dönem ve sınıf: yeni dönemde eski program, yeni eğitim yılında sınıf onayı
  const term = termOf(now.date);
  const programTerms = [...new Set(courses.map((c) => c.term).filter(Boolean))] as string[];
  const staleTerm = programTerms.length > 0 && !programTerms.includes(term.key) ? programTerms[0] : null;
  const grade = String(meta.grade ?? "");
  const joinedBefore = (user?.created_at ?? "") < term.startDate;
  const askGrade =
    term.season === "guz" && !!grade && meta.grade_term !== term.key && joinedBefore && !!nextGrade(grade);
  // Hiç dersi yoksa: sınıfından biri programı paylaştı mı?
  const classProgram =
    courses.length === 0 && !askGrade ? await findClassProgram(meta, user?.id).catch(() => null) : null;

  // Arının günlük yorumu: duruma göre ruh hali ve tek cümle
  const upcoming = todays.find((o) => !o.started);
  const bee: { mood: BeeMood; say: string } =
    courses.length === 0
      ? {
          mood: "happy",
          say: "Hoş geldin Bee! Önce programını ekleyelim, gerisini ben hatırlarım.",
        }
      : paused
        ? {
            mood: "sleepy",
            say: `Aradayız. ${trDate(paused.until)} sonuna kadar ders sorusu yok; sınavları ben hatırlatırım.`,
          }
        : next?.kind === "now"
          ? {
              mood: "cool",
              say: `Şu an ${next.course.name} var. Oradaysan tek dokunuş yeter.`,
            }
          : pending.length > 0
            ? {
                mood: "worried",
                say: `${pending.length} ders cevabını bekliyor. Bir dakikanı alır, söz.`,
              }
            : upcoming
              ? {
                  mood: "cool",
                  say: `Sıradaki ${upcoming.course.name}, ${hhmm(upcoming.slot.start_time)}'da. Gözlükler takılı.`,
                }
              : todays.length === 0
                ? {
                    mood: "sleepy",
                    say: "Bugün ders yok. Ben de kanatlarımı dinlendiriyorum.",
                  }
                : {
                    mood: "party",
                    say: "Bugünlük dersler bitti. Gerisi tamamen senin.",
                  };

  // Dönem katılımı: gittiğin / (gittiğin + gitmediğin)
  const went = stats.reduce((n, s) => n + s.attended, 0);
  const missedAll = stats.reduce((n, s) => n + s.missed, 0);
  const rate = went + missedAll > 0 ? Math.round((went / (went + missedAll)) * 100) : null;
  const initial = String(meta.username ?? "B")
    .charAt(0)
    .toLocaleUpperCase("tr-TR");

  return (
    <div className="space-y-6">
      {/* Mor üst alan: selam, dönem katılım halkası ve arının yorumu */}
      <PanelHero initial={initial}>
        <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full min-w-0 lg:max-w-md">
            <p className="text-[14px] font-semibold text-white/70">{formatDateTr(now.date)}</p>
            <h1 className="mt-0.5 font-display text-[30px] leading-[1.05] font-bold sm:text-[40px]">
              {greeting(now.minutes)}
            </h1>
            <p className="mt-3 hidden max-w-sm text-[15px] leading-relaxed text-white/80 lg:block">{bee.say}</p>
            {courses.length > 0 && (
              <Link href="/panel/program/yeni" className="btn btn-glass btn-sm mt-5 hidden lg:inline-flex">
                <Plus size={15} {...ICON} />
                Ders ekle
              </Link>
            )}
          </div>
          <div className="flex flex-col items-center lg:mr-6">
            <HexRing
              rate={rate}
              mood={bee.mood}
              size={212}
              label={rate == null ? "Henüz katılım kaydı yok" : `Bu dönem katılım yüzde ${rate}`}
            />
            <p className="mt-3 font-display text-[32px] leading-none font-bold tracking-[-0.02em]">
              {rate == null ? "Hazır" : `%${rate}`}
            </p>
            <p className="mt-1 text-[13px] font-semibold text-white/70">
              {rate == null ? "ilk yoklamanı bekliyorum" : "bu dönem katılım"}
            </p>
            <p className="mt-4 max-w-[300px] text-center text-[14px] leading-snug text-white/85 lg:hidden">{bee.say}</p>
          </div>
        </div>
      </PanelHero>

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
          className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 sm:p-5"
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

      {/* BOŞLUK: sıradaki ders arası ya da oturduğun masa */}
      {gapCard && <GapCard data={gapCard} />}

      {/* Final ve dönem arası: derslere ara ver (ara sürerken her zaman görünür) */}
      {courses.length > 0 && (paused || inBreakSeason(now.date)) && (
        <PauseCard {...pauseProps(meta)} suggest={!paused} />
      )}

      {/* Eski hesaplar: kayıt sırasında kurtarma kodu almamış olanlar */}
      {!recoveryMeta(user).hb_recovery && (
        <Link href="/panel/kurtarma" className="alert alert-warn hover:border-honey-400">
          <KeyRound size={18} {...ICON} className="mt-0.5 shrink-0" />
          <span>
            <b className="font-semibold">Kurtarma kodu oluştur.</b> Şifreni unutursan hesabına sadece bu kodla
            girebilirsin.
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
          <div className="space-y-6">
            {upcomingEvents.length > 0 && <UpcomingCard events={upcomingEvents} today={now.date} />}
            <PushToggle />
          </div>
        </div>
      ) : (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <NextClassCard next={next} record={nextRecord} pausedUntil={paused ? trDate(paused.until) : null} />
            </div>
            <div className="space-y-6">
              <WeekStatsCard {...week} />
              <UpcomingCard events={upcomingEvents} today={now.date} />
            </div>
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
                { label: PREF_LABELS.events.title, on: prefs.events },
              ]}
            />
          </div>

          {/* Davet: profildeki "Bölüm arkadaşını çağır" kartına götürür */}
          <Link
            href="/panel/profil#davet"
            className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 sm:p-5"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-honey-100 text-honey-700">
              <UserPlus size={20} {...ICON} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display font-bold text-ink">Bölüm arkadaşını çağır</span>
              <span className="block text-sm text-muted">
                Bağlantını paylaş ya da karekodu okut; bölümü hazır gelsin.
              </span>
            </span>
            <ChevronRight size={18} {...ICON} className="shrink-0 text-muted" />
          </Link>
        </>
      )}
    </div>
  );
}
