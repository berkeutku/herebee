import Link from "next/link";
import { ChevronRight, Download, FileText, KeyRound, LogOut } from "lucide-react";
import { HexAvatar } from "@/components/Hex";
import InviteCard from "@/components/InviteCard";
import PauseCard from "@/components/PauseCard";
import PageHeader from "@/components/PageHeader";
import { DeleteAccountForm, FeedbackForm, NotifyForm, PasswordForm, SchoolForm } from "@/components/ProfileForms";
import { inviteQrSvg, inviteUrl } from "@/lib/invite";
import { pauseProps } from "@/lib/pause-view";
import { recoveryMeta } from "@/lib/recovery";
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
  const invite = meta.username ? inviteUrl(String(meta.username)) : null;
  const qrSvg = invite ? await inviteQrSvg(invite) : "";
  const invites = Number(user?.app_metadata?.hb_invites ?? 0) || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil"
        description="Hesap, okul ve bildirim ayarların."
        bee={{
          mood: "happy",
          say: "Sınıf atladıysan buradan söyle, bildirimlerin ayarı da burada.",
        }}
      />
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="card card-raised flex items-center gap-4 p-5 sm:p-6">
          <HexAvatar initial={initial} size={60} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold text-ink">@{username}</p>
            <p className="text-sm text-muted">
              {[meta.university, meta.department, meta.grade].filter(Boolean).join(" · ") ||
                "Okul bilgilerini aşağıdan ekle."}
            </p>
          </div>
          <form action={signOut} className="hidden sm:block">
            <button className="btn btn-ghost">
              <LogOut size={16} {...ICON} />
              Çıkış
            </button>
          </form>
        </section>

        {invite && <InviteCard url={invite} qrSvg={qrSvg} count={invites} />}

        <SchoolForm
          university={String(meta.university ?? "")}
          department={String(meta.department ?? "")}
          grade={String(meta.grade ?? "")}
        />

        <PauseCard {...pauseProps(meta)} />

        <NotifyForm
          prefs={readPrefs(meta)}
          examUntil={inExamMode(meta, istanbulParts().date) ? String(meta.exam_until) : null}
        />

        <ThemeSection />

        <PasswordForm />

        <section className="card divide-y divide-line overflow-hidden">
          <Link href="/panel/kurtarma" className="flex items-center gap-3 p-4 hover:bg-tint/[0.03] sm:px-6">
            <KeyRound size={18} {...ICON} className="shrink-0 text-bee-600" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">Kurtarma kodu</span>
              <span className="block text-xs text-muted">
                {recoveryMeta(user).hb_recovery
                  ? "Var. Kaybettiysen yenisini oluştur."
                  : "Yok! Şifreni unutursan hesabına giremezsin."}
              </span>
            </span>
            {!recoveryMeta(user).hb_recovery && <span className="badge badge-warn">Oluştur</span>}
            <ChevronRight size={18} {...ICON} className="shrink-0 text-subtle" />
          </Link>
          <a
            href="/panel/profil/verilerim"
            download
            className="flex items-center gap-3 p-4 hover:bg-tint/[0.03] sm:px-6"
          >
            <Download size={18} {...ICON} className="shrink-0 text-bee-600" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">Verilerimi indir</span>
              <span className="block text-xs text-muted">
                Dersler, yoklamalar, takvim ve Kampüs gönderilerin tek dosyada
              </span>
            </span>
            <ChevronRight size={18} {...ICON} className="shrink-0 text-subtle" />
          </a>
          <Link href="/gizlilik" className="flex items-center gap-3 p-4 hover:bg-tint/[0.03] sm:px-6">
            <FileText size={18} {...ICON} className="shrink-0 text-bee-600" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">Gizlilik ve Aydınlatma Metni</span>
              <span className="block text-xs text-muted">Hangi verileri neden tutuyoruz</span>
            </span>
            <ChevronRight size={18} {...ICON} className="shrink-0 text-subtle" />
          </Link>
        </section>

        <FeedbackForm />

        <DeleteAccountForm />

        <form action={signOut} className="sm:hidden">
          <button className="btn btn-secondary w-full text-miss">
            <LogOut size={16} {...ICON} />
            Çıkış yap
          </button>
        </form>
      </div>
    </div>
  );
}
