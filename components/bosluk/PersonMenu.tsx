"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Ban, Flag } from "lucide-react";
import { blockMember, unblock } from "@/app/panel/bosluk/actions";
import { REPORT_REASONS } from "@/lib/gaps";
import { ICON } from "@/lib/ui";
import { showToast } from "../Toast";

/** Kişi satırı: engelle ya da şikâyet et */
export default function PersonMenu({
  tableId,
  userId,
  username,
  inRoom = false,
}: {
  tableId: string;
  userId: string;
  username: string;
  /** Aynı masadaysanız engelleyince masadan kalkarsın */
  inRoom?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const run = (reason?: string) =>
    start(async () => {
      const r = await blockMember(tableId, userId, reason);
      showToast(
        r.error
          ? { title: r.error, tone: "miss" }
          : {
              title: reason ? "Şikâyetin alındı" : `@${username} engellendi`,
              body: reason ? "Moderatör inceleyecek. Bu kişi de engellendi." : "Birbirinizin masasını görmeyeceksiniz.",
              tone: "ok",
            },
      );
      setOpen(false);
      router.refresh();
    });

  return (
    <li className="py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate font-semibold text-ink">@{username}</span>
        <span className="flex shrink-0 gap-1">
          <button
            type="button"
            disabled={pending}
            aria-label={`@${username} kişisini engelle`}
            onClick={() => {
              if (window.confirm(`@${username} engellensin mi?${inRoom ? " Bu masadan da kalkarsın." : ""}`)) run();
            }}
            className="btn btn-ghost btn-sm"
          >
            <Ban size={15} {...ICON} />
            Engelle
          </button>
          <button
            type="button"
            disabled={pending}
            aria-expanded={open}
            aria-label={`@${username} kişisini şikâyet et`}
            onClick={() => setOpen((o) => !o)}
            className="btn btn-ghost btn-sm"
          >
            <Flag size={15} {...ICON} />
            Şikâyet
          </button>
        </span>
      </div>
      {open && (
        <div className="mt-2 rounded-[14px] bg-surface-2 p-3">
          <p className="text-[13px] text-muted">
            Neden? Şikâyet edince kişi engellenir{inRoom ? ", masadan kalkarsın" : ""}; masadaki son mesajlar moderatöre
            gider.
          </p>
          <div className="mt-2 flex flex-col items-start gap-1">
            {REPORT_REASONS.map((r) => (
              <button
                key={r.id}
                type="button"
                disabled={pending}
                onClick={() => run(r.id)}
                className="btn btn-ghost btn-sm text-ink"
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

export function UnblockButton({ userId, username }: { userId: string; username: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <li className="flex items-center justify-between gap-2 py-2.5">
      <span className="min-w-0 truncate font-semibold text-ink">@{username}</span>
      <button
        type="button"
        disabled={pending}
        aria-label={`@${username} engelini kaldır`}
        onClick={() =>
          start(async () => {
            const r = await unblock(userId);
            if (r.error) showToast({ title: r.error, tone: "miss" });
            router.refresh();
          })
        }
        className="btn btn-ghost btn-sm shrink-0"
      >
        Engeli kaldır
      </button>
    </li>
  );
}
