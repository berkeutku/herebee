import Link from "next/link";
import { ChevronRight, FileUp } from "lucide-react";
import BeeMascot from "@/components/BeeMascot";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import EventForm from "@/components/takvim/EventForm";
import EventRow from "@/components/takvim/EventRow";
import { ClassEventButtons, DeleteEventButton } from "@/components/takvim/EventButtons";
import { loadCourses } from "@/lib/data";
import { classKey, countdown, isExam, loadClassSuggestions, loadMyEvents } from "@/lib/events";
import { getUser } from "@/lib/supabase/server";
import { istanbulParts } from "@/lib/time";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Sınav ve ödevler" };

export default async function TakvimPage() {
  const { supabase, user } = await getUser();
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const today = istanbulParts().date;

  let mine;
  try {
    mine = await loadMyEvents(user.id);
  } catch (e) {
    return (
      <SetupNotice
        message={
          (e as Error).message === "TAKVIM_SQL"
            ? "Takvim tabloları henüz kurulmamış. Supabase'de supabase/10_istatistik_takvim_kampus.sql dosyasını çalıştır."
            : (e as Error).message
        }
      />
    );
  }
  const [courses, suggestions] = await Promise.all([
    loadCourses(supabase).catch(() => []),
    loadClassSuggestions(meta, mine),
  ]);
  const upcoming = mine.filter((e) => e.on_date >= today);
  const past = mine.filter((e) => e.on_date < today).reverse();
  const next = upcoming[0];
  const exams = upcoming.filter((e) => isExam(e.kind)).length;

  const bee = !next
    ? { mood: "sleepy" as const, say: "Takvim bomboş. Vize tarihleri açıklanınca buraya ekle, ben hatırlatırım." }
    : countdown(next.on_date, today).days <= 1
      ? {
          mood: "worried" as const,
          say: `${next.course_name}: ${countdown(next.on_date, today).text.toLocaleLowerCase("tr-TR")}. Hazırsın, Bee.`,
        }
      : {
          mood: "cool" as const,
          say: `Sıradaki: ${next.course_name}, ${countdown(next.on_date, today).text}. Bir gün önce ve o sabah hatırlatırım.`,
        };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sınav ve ödevler"
        description={
          upcoming.length
            ? `${upcoming.length} yaklaşan kayıt, ${exams} sınav`
            : "Vize, final, quiz ve teslim tarihlerin"
        }
        back={{ href: "/panel/program", label: "Program" }}
        bee={bee}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <h2 className="h-card px-5 pt-5">Yaklaşanlar</h2>
            {upcoming.length === 0 ? (
              <div className="flex items-center gap-4 px-5 py-5">
                <BeeMascot mood="sleepy" size={60} animated={false} className="shrink-0" />
                <p className="text-[14px] text-muted">
                  Yaklaşan sınav ya da teslim yok. Yeni bir tarih ekleyebilirsin.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line px-5 pb-1.5">
                {upcoming.map((e) => (
                  <EventRow key={e.id} e={e} today={today}>
                    <DeleteEventButton id={e.id} />
                  </EventRow>
                ))}
              </ul>
            )}
          </section>

          {suggestions.length > 0 && (
            <section className="card overflow-hidden">
              <div className="px-5 pt-5">
                <h2 className="h-card">Sınıfından paylaşılanlar</h2>
                <p className="mt-1 text-[13px] text-muted">
                  {String(meta.department)} · {String(meta.grade)}. Doğruysa tek dokunuşla takvimine ekle.
                </p>
              </div>
              <ul className="divide-y divide-line px-5 pb-1.5">
                {suggestions.map((c) => (
                  <EventRow key={c.id} e={c} today={today}>
                    <ClassEventButtons id={c.id} />
                  </EventRow>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="space-y-6">
          {courses.length > 0 && (
            <Link
              href="/panel/program/takvim/aktar"
              className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 sm:p-5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-bee-600 text-white">
                <FileUp size={20} {...ICON} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display font-bold text-ink">Sınav programını yükle</span>
                <span className="block text-sm text-muted">
                  Fotoğraf, PDF ya da Excel. Derslerinin sınavlarını bulup takvime eklerim.
                </span>
              </span>
              <ChevronRight size={18} {...ICON} className="shrink-0 text-muted" />
            </Link>
          )}
          <EventForm courses={[...new Set(courses.map((c) => c.name))]} today={today} canShare={!!classKey(meta)} />
          {past.length > 0 && (
            <details className="card group overflow-hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 marker:hidden">
                <span className="h-card">Geçmiş</span>
                <span className="text-[13px] font-semibold text-muted">{past.length} kayıt</span>
              </summary>
              <ul className="divide-y divide-line px-5 pb-1.5 opacity-75">
                {past.map((e) => (
                  <EventRow key={e.id} e={e} today={today}>
                    <DeleteEventButton id={e.id} />
                  </EventRow>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
