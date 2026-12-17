import { cookies } from "next/headers";
import { Camera, KeyRound, ShieldCheck } from "lucide-react";
import { confirmRecoverySaved, regenerateRecoveryCode } from "@/app/auth-actions";
import PageHeader from "@/components/PageHeader";
import RecoveryCode from "@/components/RecoveryCode";
import { RECOVERY_COOKIE, recoveryMeta } from "@/lib/recovery";
import { getUser } from "@/lib/supabase/server";
import { ICON } from "@/lib/ui";

export const metadata = { title: "Kurtarma kodu" };

export default async function RecoveryPage({ searchParams }: PageProps<"/panel/kurtarma">) {
  const { sifirlandi } = await searchParams;
  const code = (await cookies()).get(RECOVERY_COOKIE)?.value;
  const { user } = await getUser();
  const meta = recoveryMeta(user);
  const username = String(user?.user_metadata?.username ?? "");

  if (code) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={sifirlandi ? "Şifren değişti" : "Kurtarma kodunu sakla"}
          description={
            sifirlandi
              ? "Kullandığın kod artık geçersiz. Bundan sonra aşağıdaki yeni kodu kullanacaksın."
              : "E-posta istemediğimiz için şifreni unutursan hesabına bu kodla gireceksin."
          }
          bee={{
            mood: "worried",
            say: "Bu kodu bir yere yaz. Bir daha gösteremem!",
          }}
        />
        <div className="mx-auto max-w-lg space-y-5">
          <section className="card card-pad space-y-5">
            <RecoveryCode code={code} />
            <ul className="space-y-3 text-sm text-muted">
              <li className="flex gap-3">
                <Camera size={18} {...ICON} className="mt-0.5 shrink-0 text-bee-600" />
                <span>
                  <b className="text-ink">Ekran görüntüsünü al</b> ya da kodu not defterine kopyala. Bu kod bir daha
                  gösterilmeyecek.
                </span>
              </li>
              <li className="flex gap-3">
                <KeyRound size={18} {...ICON} className="mt-0.5 shrink-0 text-bee-600" />
                <span>
                  Şifreni unutursan giriş ekranındaki <b className="text-ink">Şifremi unuttum</b> bağlantısında
                  kullanıcı adın
                  {username ? <b className="text-ink"> (@{username})</b> : null} ve bu kodla yeni şifre belirlersin.
                </span>
              </li>
              <li className="flex gap-3">
                <ShieldCheck size={18} {...ICON} className="mt-0.5 shrink-0 text-bee-600" />
                <span>Kodu kimseyle paylaşma. Kodu bilen, hesabının şifresini değiştirebilir.</span>
              </li>
            </ul>
            <form action={confirmRecoverySaved}>
              <button className="btn btn-primary btn-lg w-full">Kaydettim, devam et</button>
            </form>
          </section>
        </div>
      </div>
    );
  }

  const created = meta.hb_recovery_at
    ? new Date(meta.hb_recovery_at).toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;
  return (
    <div className="space-y-6">
      <PageHeader title="Kurtarma kodu" description="Şifreni unutursan hesabına bu kodla girersin." />
      <div className="mx-auto max-w-lg space-y-5">
        <section className="card card-pad space-y-4">
          {meta.hb_recovery ? (
            <p className="alert alert-ok">
              <ShieldCheck size={16} {...ICON} className="mt-0.5 shrink-0" />
              Kurtarma kodun var
              {created ? ` (${created} tarihinde oluşturuldu)` : ""}. Güvenlik için kodun kendisi saklanmaz, tekrar
              gösterilemez.
            </p>
          ) : (
            <p className="alert alert-warn">
              <KeyRound size={16} {...ICON} className="mt-0.5 shrink-0" />
              Henüz kurtarma kodun yok. Şifreni unutursan hesabına giremezsin; hemen bir tane oluştur.
            </p>
          )}
          <p className="text-sm text-muted">
            {meta.hb_recovery
              ? "Kodu kaybettiysen yenisini oluştur. Eski kod hemen geçersiz olur."
              : "Kod yalnızca bir kez gösterilir; ekran görüntüsünü almaya hazır ol."}
          </p>
          <form action={regenerateRecoveryCode}>
            <button className={meta.hb_recovery ? "btn btn-secondary w-full" : "btn btn-primary w-full"}>
              <KeyRound size={16} {...ICON} />
              {meta.hb_recovery ? "Yeni kod oluştur" : "Kurtarma kodu oluştur"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
