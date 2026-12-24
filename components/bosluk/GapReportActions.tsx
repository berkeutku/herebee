"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { modCloseGapReport } from "@/app/panel/bosluk/actions";
import { modMute } from "@/app/panel/kampus/actions";
import { showToast } from "../Toast";

/** Moderatör: BOŞLUK şikâyeti için düğmeler. Susturma hem Kampüs'ü hem masaları kapatır. */
export default function GapReportActions({ id, userId }: { id: string; userId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (msg: string, mute?: number | null) =>
    start(async () => {
      try {
        if (mute !== undefined) await modMute(userId, mute);
        await modCloseGapReport(id);
        showToast({ title: msg, tone: "ok" });
        router.refresh();
      } catch (e) {
        showToast({ title: (e as Error).message, tone: "miss" });
      }
    });
  return (
    <div className="flex flex-wrap gap-2">
      <button disabled={pending} onClick={() => run("Şikâyet kapatıldı")} className="btn btn-secondary btn-sm">
        Sorun yok, kapat
      </button>
      <button disabled={pending} onClick={() => run("Hesap 7 gün susturuldu", 7)} className="btn btn-secondary btn-sm">
        7 gün sustur
      </button>
      <button
        disabled={pending}
        onClick={() =>
          window.confirm("Bu hesap Kampüs'te ve masalarda kalıcı olarak susturulacak. Emin misin?") &&
          run("Hesap kalıcı susturuldu", null)
        }
        className="btn btn-danger btn-sm"
      >
        Kalıcı sustur
      </button>
    </div>
  );
}
