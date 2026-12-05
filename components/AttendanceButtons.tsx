"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { AttendanceStatus } from "@/lib/types";

type Props = {
  courseId: string;
  scheduleId: string;
  lessonDate: string;
  current: AttendanceStatus | null;
};

export default function AttendanceButtons({ courseId, scheduleId, lessonDate, current }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(status: AttendanceStatus) {
    if (status === current) return;
    setBusy(true);
    setError("");
    const { error } = await createClient()
      .from("attendance")
      .upsert(
        {
          course_id: courseId,
          schedule_id: scheduleId,
          lesson_date: lessonDate,
          status,
          ...(current ? { edited: true } : {}),
        },
        { onConflict: "schedule_id,lesson_date" }
      );
    setBusy(false);
    if (error) {
      setError("Kaydedilemedi: " + error.message);
      return;
    }
    router.refresh();
  }

  async function clear() {
    setBusy(true);
    setError("");
    const { error } = await createClient()
      .from("attendance")
      .delete()
      .eq("schedule_id", scheduleId)
      .eq("lesson_date", lessonDate);
    setBusy(false);
    if (error) {
      setError("Silinemedi: " + error.message);
      return;
    }
    router.refresh();
  }

  const base = "rounded-full px-4 py-1.5 text-sm font-bold transition disabled:opacity-50";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => save("geldi")}
          disabled={busy}
          className={
            base +
            (current === "geldi" ? " bg-success text-white" : " bg-success/15 text-green-700 hover:bg-success/30")
          }
        >
          Evet, gittim
        </button>
        <button
          onClick={() => save("gelmedi")}
          disabled={busy}
          className={
            base +
            (current === "gelmedi" ? " bg-navy text-white" : " bg-navy/10 text-navy hover:bg-navy/20")
          }
        >
          Gitmedim
        </button>
        {current && (
          <button
            onClick={clear}
            disabled={busy}
            className="px-2 py-1.5 text-xs font-bold text-navy/50 underline hover:text-navy"
          >
            Sıfırla
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs font-bold text-red-600">{error}</p>}
    </div>
  );
}