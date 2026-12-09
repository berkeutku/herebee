import Link from "next/link";
import { KeyRound, Plus, UserRound } from "lucide-react";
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
import { getUser } from "@/lib/supabase/server";
import { formatDateTr, hhmm, istanbulParts } from "@/lib/time";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Bugün" };

export default async function TodayPage() {
  const { supabase, user } = await getUser();
  const meta = user?.user_metadata ?? {};
  const profileDone = Boolean(meta.department && meta.grade);

  let courses, attendance;
  try {
    [courses, attendance] = await Promise.all([loadCourses(supabase), loadAttendance(supabase)]);
  } catch (e) {
    return <SetupNotice message={(e as Error).message} />;
  }

  const now = istanbulParts();
  const occ = occurrences(courses, attendance, 7);
  const todays = occ.filter((o) => o.date === now.date);
  const pending = occ.filter((o) => o.date !== now.date && !o.record).reverse();
  const stats = courseStats(courses, attendance);
  const next = findNextClass(courses);
  const week = weekSummary(occ, courses);
  const prefs = readPrefs(meta);
  const nextRecord =
    next?.kind === "now" ? todays.find((o) => o.slot.id === next.slot.id)?.record : undefined;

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
