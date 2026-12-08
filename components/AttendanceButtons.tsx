import { clearAttendance, markAttendance } from "@/app/panel/actions";
import type { Attendance } from "@/lib/types";

const LABELS = {
  attended: { text: "Gittim ✓", cls: "bg-ok/10 text-ok" },
  missed: { text: "Gitmedim ✗", cls: "bg-miss/10 text-miss" },
  cancelled: { text: "Ders yapılmadı", cls: "bg-foreground/10 text-foreground/70" },
} as const;

/** "Derse gittin mi?" cevap butonları ya da verilen cevabın rozeti. */
export default function AttendanceButtons({
  slotId,
  courseId,
  date,
  record,
}: {
  slotId: string;
  courseId: string;
  date: string;
  record?: Attendance;
}) {
  if (record) {
    const l = LABELS[record.status];
    return (
      <div className="flex items-center gap-2">
        <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${l.cls}`}>{l.text}</span>
        <form action={clearAttendance}>
          <input type="hidden" name="id" value={record.id} />
          <button className="text-xs font-bold text-foreground/50 underline hover:text-bee-700">
            Değiştir
          </button>
        </form>
      </div>
    );
  }

  return (
    <form action={markAttendance} className="flex flex-wrap gap-2">
      <input type="hidden" name="slot_id" value={slotId} />
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="date" value={date} />
      <button
        name="status"
        value="attended"
        className="rounded-full bg-ok px-4 py-2 text-sm font-bold text-white hover:opacity-90"
      >
        Evet, gittim
      </button>
      <button
        name="status"
        value="missed"
        className="rounded-full bg-miss px-4 py-2 text-sm font-bold text-white hover:opacity-90"
      >
        Hayır
      </button>
      <button
        name="status"
        value="cancelled"
        className="rounded-full border-2 border-foreground/15 px-3 py-2 text-sm font-bold text-foreground/60 hover:bg-foreground/5"
      >
        Ders yapılmadı
      </button>
    </form>
  );
}
