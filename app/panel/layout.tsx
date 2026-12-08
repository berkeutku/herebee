import { redirect } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";
import PanelNav from "@/components/PanelNav";
import { ToastHost } from "@/components/Toast";
import { getUser } from "@/lib/supabase/server";
import { signOut } from "../auth-actions";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const { user } = await getUser();
  if (!user) redirect("/giris");

  const meta = user.user_metadata ?? {};
  const name = (meta.username ?? meta.full_name ?? user.email ?? "") as string;
  const university = (meta.university ?? "") as string;
  const school = [meta.department, meta.grade].filter(Boolean).join(" · ") || university;

  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-bee-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3">
          <Logo href="/panel" />
          <div className="hidden items-center gap-4 md:flex">
            <PanelNav />
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/panel/profil"
              title={university}
              className="hidden max-w-56 rounded-xl px-2 py-1 text-right leading-tight hover:bg-bee-50 sm:block"
            >
              <span className="block text-sm font-bold text-bee-800">@{name}</span>
              {school && <span className="block truncate text-xs text-foreground/50">{school}</span>}
            </Link>
            <form action={signOut}>
              <button className="rounded-full border-2 border-bee-200 px-3 py-1.5 text-sm font-bold text-bee-700 hover:bg-bee-50">
                Çıkış
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 md:pb-10">{children}</main>

      <ToastHost />

      {/* Telefonda alt menü */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-bee-100 bg-white md:hidden">
        <PanelNav mobile />
      </nav>
    </div>
  );
}
