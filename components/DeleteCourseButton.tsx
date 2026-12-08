"use client";

import { useState } from "react";
import { deleteCourse } from "@/app/panel/actions";

export default function DeleteCourseButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="rounded-full border-2 border-miss/30 px-4 py-2 text-sm font-bold text-miss hover:bg-miss/10"
      >
        Dersi sil
      </button>
    );
  }

  return (
    <form action={deleteCourse} className="flex items-center gap-2 rounded-full bg-miss/10 py-1 pl-4 pr-1">
      <input type="hidden" name="id" value={id} />
      <span className="text-sm font-bold text-miss">Bee, ders ve tüm yoklama geçmişi silinecek. Emin misin?</span>
      <button className="rounded-full bg-miss px-3 py-1.5 text-sm font-bold text-white">Evet, sil gitsin</button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="rounded-full px-3 py-1.5 text-sm font-bold text-foreground/60"
      >
        Vazgeç
      </button>
    </form>
  );
}
