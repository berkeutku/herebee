import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import Logo from "@/components/Logo";
import PanelNav from "@/components/PanelNav";
import PanelShell from "@/components/PanelShell";
import { HexAvatar, HexDefs } from "@/components/Hex";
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
      <HexDefs />
      {/* Masaüstü kenar menüsü */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-surface px-4 py-6 shadow-[1px_0_0_var(--line)] lg:flex">
        <div className="flex items-center justify-between px-1.5">
          <Logo href="/panel" />
          <ThemeButton />
        </div>
        <div className="mt-9 flex-1">
          <PanelNav />
        </div>
        <div className="border-t border-line pt-4">
          <Link href="/panel/profil" className="flex items-center gap-3 rounded-[14px] p-1.5 hover:bg-tint/[0.04]">
            <HexAvatar initial={initial} size={40} />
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
        {/* Telefonda üst çubuk ayrı değil: logo, tema ve profil her sayfanın mor üst alanında */}
        <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-clip px-4 pb-32 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">
          <PanelShell>{children}</PanelShell>
        </main>
      </div>

      <ToastHost />

      {/* Mobil alt menü */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/92 px-2 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <PanelNav mobile />
      </nav>
    </div>
  );
}

/** Altıgen avatar: kullanıcı adının baş harfi, mor petek içinde */
