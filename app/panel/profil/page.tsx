import { LogOut } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { NotifyForm, PasswordForm, SchoolForm } from "@/components/ProfileForms";
import { ThemeSection } from "@/components/ThemeToggle";
import { inExamMode, readPrefs } from "@/lib/notify-prefs";
import { getUser } from "@/lib/supabase/server";
import { istanbulParts } from "@/lib/time";
import { ICON } from "@/lib/ui";
import { signOut } from "../../auth-actions";

export const metadata = { title: "Profil" };

export default async function ProfilePage() {
  const { user } = await getUser();
  const meta = user?.user_metadata ?? {};
  const username = String(meta.username ?? user?.email ?? "");
  const initial = username.charAt(0).toLocaleUpperCase("tr-TR") || "B";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Profil" description="Hesap, okul ve bildirim ayarların." />

      <section className="card flex items-center gap-4 p-5 sm:p-6">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-bee-600 font-display text-xl font-bold text-white">
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold text-ink">@{username}</p>
          <p className="text-sm text-muted">
            {[meta.university, meta.department, meta.grade].filter(Boolean).join(" · ") || "Okul bilgilerini aşağıdan ekle."}
          </p>
        </div>
        <form action={signOut} className="hidden sm:block">
          <button className="btn btn-ghost">
            <LogOut size={16} {...ICON} />
            Çıkış
          </button>
        </form>
      </section>

      <SchoolForm
        university={String(meta.university ?? "")}
        department={String(meta.department ?? "")}
        grade={String(meta.grade ?? "")}
      />

      <NotifyForm
        prefs={readPrefs(meta)}
        examUntil={inExamMode(meta, istanbulParts().date) ? String(meta.exam_until) : null}
      />

      <ThemeSection />

      <PasswordForm />

      <form action={signOut} className="sm:hidden">
        <button className="btn btn-secondary w-full text-miss">
          <LogOut size={16} {...ICON} />
          Çıkış yap
        </button>
      </form>
    </div>
  );
}
