import Link from "next/link";
import { CalendarPlus, ChevronRight } from "lucide-react";
import type { CalEvent } from "@/lib/events";
import { ICON } from "@/lib/ui";
import EventRow from "./EventRow";

/** Bugün ekranı: önümüzdeki 14 günün sınav ve teslimleri */
export default function UpcomingCard({ events, today }: { events: CalEvent[]; today: string }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-baseline justify-between px-5 pt-5">
        <h2 className="h-card">Yaklaşan sınavlar</h2>
        <Link
          href="/panel/program/takvim"
          className="inline-flex items-center gap-0.5 text-[13px] font-bold text-bee-600 hover:underline dark:text-bee-700"
        >
          Takvim
          <ChevronRight size={15} {...ICON} />
        </Link>
      </div>
      {events.length === 0 ? (
        <Link
          href="/panel/program/takvim"
          className="mx-5 my-4 flex items-center gap-3 rounded-[16px] bg-surface-2 px-4 py-3 text-[14px] text-muted transition-colors hover:text-ink"
        >
          <CalendarPlus size={20} {...ICON} className="shrink-0 text-bee-600 dark:text-bee-700" />
          Vize ve teslim tarihlerini ekle, bir gün önce hatırlatayım.
        </Link>
      ) : (
        <ul className="divide-y divide-line px-5 pb-1">
          {events.slice(0, 3).map((e) => (
            <EventRow key={e.id} e={e} today={today} />
          ))}
        </ul>
      )}
    </section>
  );
}
