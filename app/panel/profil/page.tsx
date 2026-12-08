import BeeMascot from "@/components/BeeMascot";
import { PasswordForm, SchoolForm } from "@/components/ProfileForms";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "Profil" };

export default async function ProfilePage() {
  const { user } = await getUser();
  const meta = user?.user_metadata ?? {};
  const username = String(meta.username ?? user?.email ?? "");

  return (
    <div className="space-y-6">
      <section className="flex items-center gap-4 rounded-blob bg-white p-5 shadow-sm">
        <BeeMascot size={64} animated={false} />
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-bee-800">@{username}</h1>
          <p className="text-sm text-foreground/60">
            {[meta.university, meta.department, meta.grade].filter(Boolean).join(" · ") ||
              "Okul bilgilerini aşağıdan ekle."}
          </p>
        </div>
      </section>

      <SchoolForm
        university={String(meta.university ?? "")}
        department={String(meta.department ?? "")}
        grade={String(meta.grade ?? "")}
      />

      <PasswordForm />
    </div>
  );
}
