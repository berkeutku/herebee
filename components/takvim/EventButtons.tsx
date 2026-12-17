"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { addFromClass, deleteEvent, reportClassEvent } from "@/app/panel/program/takvim/actions";
import { ICON } from "@/lib/ui";
import { showToast } from "../Toast";

export function DeleteEventButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label="Sil"
      onClick={() => {
        if (!window.confirm("Bu kayıt takviminden silinsin mi?")) return;
        start(async () => {
          await deleteEvent(id);
          showToast({ title: "Takviminden silindi", tone: "info" });
        });
      }}
      className="grid size-9 shrink-0 place-items-center rounded-full text-subtle transition-colors hover:bg-miss-soft hover:text-miss"
    >
      <Trash2 size={16} {...ICON} />
    </button>
  );
}

export function ClassEventButtons({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            if (!window.confirm("Bu tarih yanlış mı? Üç kişi bildirirse listeden kalkar.")) return;
            const r = await reportClassEvent(id);
            showToast(r.error ? { title: r.error, tone: "miss" } : { title: "Bildirdin, teşekkürler", tone: "info" });
            router.refresh();
          })
        }
        className="btn btn-ghost btn-sm px-2.5 text-[12px]"
      >
        Yanlış
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await addFromClass(id);
            showToast(r.error ? { title: r.error, tone: "miss" } : { title: "Takvimine eklendi", tone: "ok" });
            router.refresh();
          })
        }
        className="btn btn-primary btn-sm"
      >
        <Plus size={15} {...ICON} />
        Ekle
      </button>
    </div>
  );
}
