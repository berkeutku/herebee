"use client";

import { useOptimistic, useTransition } from "react";
import { Ban, Check, X } from "lucide-react";
import { clearAttendance, markAttendance } from "@/app/panel/actions";
import type { Attendance } from "@/lib/types";
import { ICON } from "@/lib/ui";
import BeeMascot from "./BeeMascot";
import { showToast } from "./Toast";

const LABELS = {
  attended: { text: "Gittin", cls: "badge-ok", Icon: Check, mood: "party" },
  missed: { text: "Gitmedin", cls: "badge-miss", Icon: X, mood: "worried" },
  cancelled: {
    text: "Ders yapılmadı",
    cls: "badge-neutral",
    Icon: Ban,
    mood: "sleepy",
  },
} as const;

/** "Derse gittin mi?" cevap butonları ya da verilen cevabın rozeti. */
export default function AttendanceButtons({
  slotId,
  courseId,
  date,
  record,
  compact = false,
}: {
  slotId: string;
  courseId: string;
  date: string;
  record?: Attendance;
  compact?: boolean;
}) {
  const [pending, start] = useTransition();
  // Cevap, sunucu kaydetmeden hemen ekranda görünür; kayıt başarısız olursa eski haline döner.
  const [shown, setShown] = useOptimistic<Attendance | null>(record ?? null);
  const buzz = () => {
    if ("vibrate" in navigator) navigator.vibrate?.(10);
  };

  function answer(status: "attended" | "missed" | "cancelled") {
    buzz();
    const fd = new FormData();
    fd.set("slot_id", slotId);
    fd.set("course_id", courseId);
    fd.set("date", date);
    fd.set("status", status);
    start(async () => {
      setShown({
        id: "",
        course_id: courseId,
        slot_id: slotId,
        class_date: date,
        status,
      });
      const toast = await markAttendance(fd);
      if (toast) showToast(toast);
    });
  }

  function undo(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    start(async () => {
      setShown(null);
      await clearAttendance(fd);
    });
  }

  if (shown) {
    const l = LABELS[shown.status];
    return (
      <div className="flex items-center gap-2">
        {/* Arı cevaba tepki verir */}
        <BeeMascot mood={l.mood} size={compact ? 30 : 38} animated={false} className="bee-pop shrink-0" />
        <span className={`badge ${l.cls} animate-fade-in`}>
          <l.Icon size={13} strokeWidth={2.25} />
          {l.text}
        </span>
        <button
          onClick={() => shown.id && undo(shown.id)}
          disabled={pending || !shown.id}
          className="text-xs font-semibold text-subtle underline-offset-2 hover:text-ink hover:underline disabled:opacity-50"
        >
          Değiştir
        </button>
      </div>
    );
  }

  const size = compact ? "btn-sm" : "";
  return (
    <div
      className={`flex items-center gap-2 ${compact ? "flex-nowrap" : "flex-wrap"} ${pending ? "pointer-events-none" : ""}`}
    >
      <button
        onClick={() => answer("attended")}
        className={`btn ${compact ? "btn-secondary hover:bg-ok-soft" : "btn-primary"} ${size}`}
      >
        <Check size={16} {...ICON} className={compact ? "text-ok" : undefined} />
        Gittim
      </button>
      <button
        onClick={() => answer("missed")}
        className={`btn btn-secondary ${compact ? "hover:bg-miss-soft" : ""} ${size}`}
      >
        <X size={16} {...ICON} className={compact ? "text-miss" : undefined} />
        Gitmedim
      </button>
      <button
        onClick={() => answer("cancelled")}
        className={`btn btn-ghost ${size} ${compact ? "w-9 shrink-0 px-0" : ""}`}
        title="Ders yapılmadı (devamsızlığa sayılmaz)"
      >
        <Ban size={16} {...ICON} />
        {compact ? (
          <span className="sr-only">Ders yapılmadı</span>
        ) : (
          <>
            <span className="sr-only sm:hidden">Ders yapılmadı</span>
            <span className="hidden sm:inline">Ders yapılmadı</span>
          </>
        )}
      </button>
    </div>
  );
}
