import { Clock, MapPin } from "lucide-react";
import { countdown, isExam, kindLabel, type CalEvent, type ClassEvent } from "@/lib/events";
import { ICON } from "@/lib/ui";

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

/** Takvim satırı: tarih kutusu, ders, tür, saat/yer ve geri sayım */
export default function EventRow({
  e,
  today,
  children,
}: {
  e: CalEvent | ClassEvent;
  today: string;
  /** Sağdaki düğmeler */
  children?: React.ReactNode;
}) {
  const cd = countdown(e.on_date, today);
  const [, m, d] = e.on_date.split("-").map(Number);
  const exam = isExam(e.kind);
  const urgent = cd.days >= 0 && cd.days <= 1;
  return (
    <li className="flex items-center gap-3.5 py-3.5">
      <span
        className={`grid w-12 shrink-0 place-items-center rounded-[14px] py-1.5 leading-none ${
          urgent ? "bg-honey-400 text-[#2a1d05]" : exam ? "bg-bee-50 text-bee-700" : "bg-surface-2 text-ink"
        }`}
      >
        <span className="font-display text-[20px] font-bold tabular-nums">{d}</span>
        <span className="mt-0.5 text-[11px] font-semibold">{MONTHS[m - 1]}</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-ink">{e.course_name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-muted">
          <span className={`font-semibold ${exam ? "text-bee-600 dark:text-bee-700" : "text-ink"}`}>
            {kindLabel(e.kind)}
          </span>
          {e.at_time && (
            <span className="inline-flex items-center gap-1">
              <Clock size={13} {...ICON} />
              {e.at_time.slice(0, 5)}
            </span>
          )}
          {e.place && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin size={13} {...ICON} />
              <span className="truncate">{e.place}</span>
            </span>
          )}
        </p>
        {"note" in e && e.note && <p className="mt-0.5 truncate text-[12px] text-subtle">{e.note}</p>}
      </div>
      {cd.days >= 0 && (
        <span
          className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold sm:inline-block ${
            urgent ? "bg-honey-100 text-honey-700" : "bg-surface-2 text-muted"
          }`}
        >
          {cd.text}
        </span>
      )}
      {children}
    </li>
  );
}
