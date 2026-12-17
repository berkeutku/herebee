"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { modApprove, modDelete, modHide, modMute, modUnmute } from "@/app/panel/kampus/actions";
import { showToast } from "../Toast";

/** Moderatörün bir şikâyetli gönderi için düğmeleri */
export default function ModActions({ postId, userId, muted }: { postId: string; userId: string; muted: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<unknown>, msg: string) =>
    start(async () => {
      try {
        await fn();
        showToast({ title: msg, tone: "ok" });
        router.refresh();
      } catch (e) {
        showToast({ title: (e as Error).message, tone: "miss" });
      }
    });
  return (
    <div className="flex flex-wrap gap-2">
      <button
        disabled={pending}
        onClick={() => run(() => modApprove(postId), "Gönderi yayında, şikâyetler kapandı")}
        className="btn btn-secondary btn-sm"
      >
        Sorun yok, göster
      </button>
      <button
        disabled={pending}
        onClick={() => run(() => modHide(postId), "Gönderi gizlendi")}
        className="btn btn-secondary btn-sm"
      >
        Gizle
      </button>
      <button
        disabled={pending}
        onClick={() =>
          window.confirm("Gönderi kalıcı olarak silinsin mi?") && run(() => modDelete(postId), "Gönderi silindi")
        }
        className="btn btn-danger btn-sm"
      >
        Sil
      </button>
      {muted ? (
        <button
          disabled={pending}
          onClick={() => run(() => modUnmute(userId), "Susturma kaldırıldı")}
          className="btn btn-ghost btn-sm"
        >
          Susturmayı kaldır
        </button>
      ) : (
        <>
          <button
            disabled={pending}
            onClick={() => run(() => modMute(userId, 7), "Hesap 7 gün susturuldu")}
            className="btn btn-ghost btn-sm"
          >
            7 gün sustur
          </button>
          <button
            disabled={pending}
            onClick={() =>
              window.confirm("Bu hesap Kampüs'te kalıcı olarak yazamayacak. Emin misin?") &&
              run(() => modMute(userId, null), "Hesap kalıcı susturuldu")
            }
            className="btn btn-ghost btn-sm text-miss"
          >
            Kalıcı sustur
          </button>
        </>
      )}
    </div>
  );
}
