"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DeleteCourseButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`"${name}" dersi silinsin mi?`)) return;
    setBusy(true);
    const { error } = await createClient().from("courses").delete().eq("id", id);
    if (error) {
      window.alert("Silinemedi: " + error.message);
      setBusy(false);
      return;
    }
    router.refresh();
  }

  return (
    <button
      onClick={remove}
      disabled={busy}
      className="rounded-full px-3 py-1 text-sm font-bold text-red-500 transition hover:bg-red-50 disabled:opacity-50"
    >
      {busy ? "Siliniyor..." : "Sil"}
    </button>
  );
}