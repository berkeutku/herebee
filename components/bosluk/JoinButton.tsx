"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { joinTable } from "@/app/panel/bosluk/actions";
import { showToast } from "../Toast";

export default function JoinButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`${label} masasına otur`}
      onClick={() =>
        start(async () => {
          const r = await joinTable(id);
          if (r.error) showToast({ title: r.error, tone: "miss" });
          router.refresh();
        })
      }
      className="btn btn-primary btn-sm shrink-0"
    >
      {pending ? "..." : "Otur"}
    </button>
  );
}
