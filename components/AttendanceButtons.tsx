"use client";

import { useTransition } from "react";
import { clearAttendance, markAttendance } from "@/app/panel/actions";
import type { Attendance } from "@/lib/types";
import { showToast } from "./Toast";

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
  const [pending, start] = useTransition();

  function answer(status: "attended" | "missed" | "cancelled") {
    const fd = new FormData();
    fd.set("slot_id", slotId);
    fd.set("course_id", courseId);
    fd.set("date", date);
    fd.set("status", status);
    start(async () => {
      const toast = await markAttendance(fd);
      if (toast) showToast(toast);
    });
  }

  function undo(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    start(async () => {
      await clearAttendance(fd);
    });
  }

  if (record) {
    const l = LABELS[record.status];
    return (
      <div className="flex items-center gap-2">
        <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${l.cls}`}>{l.text}</span>
        <button
          onClick={() => undo(record.id)}
          disabled={pending}
          className="text-xs font-bold text-foreground/50 underline hover:text-bee-700 disabled:opacity-50"
        >
          Değiştir
        </button>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap gap-2 ${pending ? "pointer-events-none opacity-60" : ""}`}>
      <button
        onClick={() => answer("attended")}
        className="rounded-full bg-ok px-4 py-2 text-sm font-bold text-white hover:opacity-90"
      >
        Evet, oradayım
      </button>
      <button
        onClick={() => answer("missed")}
        className="rounded-full bg-miss px-4 py-2 text-sm font-bold text-white hover:opacity-90"
      >
        Hayır
      </button>
      <button
        onClick={() => answer("cancelled")}
        className="rounded-full border-2 border-foreground/15 px-3 py-2 text-sm font-bold text-foreground/60 hover:bg-foreground/5"
      >
        Ders yapılmadı
      </button>
    </div>
  );
}
