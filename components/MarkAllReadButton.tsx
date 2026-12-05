"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function MarkAllReadButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function markAll() {
    setBusy(true);
    await createClient()
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null);
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      onClick={markAll}
      disabled={busy}
      className="text-sm font-bold text-buzz hover:underline disabled:opacity-50"
    >
      Hepsini okundu yap
    </button>
  );
}