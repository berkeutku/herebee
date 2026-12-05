import Link from "next/link";
import Bee from "@/components/Bee";
import SignOutButton from "@/components/SignOutButton";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);

  const unread = count ?? 0;

  return (
    <div className="min-h-screen">
      <header className="border-b border-buzz/10 bg-cream">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Bee size={36} />
            <span className="font-heading text-xl font-bold text-navy">
              HERE<span className="text-buzz">BEE</span>
            </span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-bold text-navy">
            <Link href="/dashboard" className="hover:text-buzz">
              Panel
            </Link>
            <Link href="/dersler" className="hover:text-buzz">
              Derslerim
            </Link>
            <Link href="/bildirimler" className="flex items-center gap-1 hover:text-buzz">
              Bildirimler
              {unread > 0 && (
                <span className="rounded-full bg-honey px-2 py-0.5 text-xs text-navy">{unread}</span>
              )}
            </Link>
            <span className="hidden text-navy/50 lg:block">{user?.email}</span>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-6 py-8">{children}</div>
    </div>
  );
}