import { redirect } from "next/navigation";
import Logo from "@/components/Logo";
import PanelNav from "@/components/PanelNav";
import { getUser } from "@/lib/supabase/server";
import { signOut } from "../auth-actions";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const { user } = await getUser();
  if (!user) redirect("/giris");

  const meta = user.user_metadata ?? {};
  const name = (meta.username ?? meta.full_name ?? user.email ?? "") as string;
  const university = (meta.university ?? "") as string;

  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-bee-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3">
          <Logo href="/panel" />
          <div className="hidden items-center gap-4 md:flex">
            <PanelNav />
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-56 text-right leading-tight sm:block">
              <span className="block text-sm font-bold text-bee-800">@{name}</span>
              {university && (
                <span className="block truncate text-xs text-foreground/50">{university}</span>
              )}
            </span>
            <form action={signOut}>
              <button className="rounded-full border-2 border-bee-200 px-3 py-1.5 text-sm font-bold text-bee-700 hover:bg-bee-50">
                Çıkış
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 md:pb-10">{children}</main>

      {/* Telefonda alt menü */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-bee-100 bg-white md:hidden">
        <PanelNav mobile />
      </nav>
    </div>
  );
}
