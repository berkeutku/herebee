import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import Logo, { LogoMark } from "@/components/Logo";
import PanelNav from "@/components/PanelNav";
import PanelShell from "@/components/PanelShell";
import { ThemeButton } from "@/components/ThemeToggle";
import { ToastHost } from "@/components/Toast";
import { getUser } from "@/lib/supabase/server";
import { ICON } from "@/lib/ui";
import { signOut } from "../auth-actions";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const { user } = await getUser();
  if (!user) redirect("/giris");

  const meta = user.user_metadata ?? {};
  const name = String(meta.username ?? meta.full_name ?? user.email ?? "");
  const school = [meta.department, meta.grade].filter(Boolean).join(" · ") || String(meta.university ?? "");
  const initial = name.charAt(0).toLocaleUpperCase("tr-TR") || "B";

  return (
    <div className="flex min-h-dvh flex-1 bg-background">
      {/* Masaüstü kenar menüsü */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface px-4 py-5 lg:flex">
        <div className="flex items-center justify-between px-1.5">
          <Logo href="/panel" />
          <ThemeButton />
        </div>
        <div className="mt-8 flex-1">
          <PanelNav />
        </div>
        <div className="border-t border-line pt-4">
          <Link href="/panel/profil" className="flex items-center gap-3 rounded-[10px] p-1.5 hover:bg-tint/[0.04]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bee-600 font-display text-sm font-bold text-white">
              {initial}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold text-ink">@{name}</span>
              {school && <span className="block truncate text-xs text-muted">{school}</span>}
            </span>
          </Link>
          <form action={signOut} className="mt-1">
            <button className="btn btn-ghost btn-sm w-full justify-start px-2.5">
              <LogOut size={16} {...ICON} />
              Çıkış yap
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobil üst çubuk */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-background px-4 lg:hidden">
          <Link href="/panel" className="flex items-center gap-2" aria-label="HEREBEE">
            <LogoMark size={28} />
            <span className="font-display text-[15px] font-extrabold tracking-[0.02em] text-ink">HEREBEE</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeButton />
            <Link
              href="/panel/profil"
              aria-label="Profil"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-bee-600 font-display text-[13px] font-bold text-white"
            >
              {initial}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-clip px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-12">
          <PanelShell>{children}</PanelShell>
        </main>
      </div>

      <ToastHost />

      {/* Mobil alt menü */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <PanelNav mobile />
      </nav>
    </div>
  );
}
