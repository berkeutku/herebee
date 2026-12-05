"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      onClick={signOut}
      className="rounded-full border-2 border-buzz px-4 py-1 text-sm font-bold text-buzz transition hover:bg-buzz hover:text-white"
    >
      Çıkış
    </button>
  );
}