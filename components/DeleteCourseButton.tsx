"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteCourse } from "@/app/panel/actions";
import { ICON } from "@/lib/ui";

export default function DeleteCourseButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="btn btn-secondary text-miss hover:border-miss/30 hover:bg-miss-soft">
        <Trash2 size={16} {...ICON} />
        Dersi sil
      </button>
    );
  }

  return (
    <form action={deleteCourse} className="animate-rise flex flex-wrap items-center gap-2 rounded-xl border border-miss/20 bg-miss-soft p-2 pl-3">
      <input type="hidden" name="id" value={id} />
      <span className="text-sm font-medium text-miss">Ders ve tüm yoklama geçmişi silinecek.</span>
      <button className="btn btn-danger btn-sm">Evet, sil</button>
      <button type="button" onClick={() => setConfirming(false)} className="btn btn-ghost btn-sm">
        Vazgeç
      </button>
    </form>
  );
}
