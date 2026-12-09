"use client";

import { useActionState, useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import {
  changePassword,
  updateNotifyPrefs,
  updateProfile,
  type ProfileState,
} from "@/app/panel/profil/actions";
import { deleteAccount, type DeleteState } from "@/app/auth-actions";
import { sendFeedback, type FeedbackState } from "@/app/panel/actions";
import { PREF_LABELS, type NotifyPrefs } from "@/lib/notify-prefs";
import { ICON, stripEmoji } from "@/lib/ui";
import ProfileFields from "./ProfileFields";

const input = "input";

function Message({ state }: { state: ProfileState }) {
  if (state.error)
    return (
      <p className="alert alert-miss">
        <CircleX size={16} {...ICON} className="mt-0.5 shrink-0" />
        {stripEmoji(state.error)}
      </p>
    );
  if (state.ok)
    return (
      <p className="alert alert-ok">
        <CircleCheck size={16} {...ICON} className="mt-0.5 shrink-0" />
        {stripEmoji(state.ok)}
      </p>
    );
  return null;
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="card scroll-mt-20 grid gap-5 p-5 sm:p-6 md:grid-cols-[220px_1fr] md:gap-8">
      <div>
        <h2 className="h-card">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

export function SchoolForm({
  university,
  department,
  grade,
}: {
  university: string;
  department: string;
  grade: string;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});
  return (
    <Section title="Okul bilgileri" description="Sınıf atladığında buradan güncelle.">
      <form action={action} className="space-y-4">
        <ProfileFields university={university} department={department} grade={grade} inputClassName={input} />
        <Message state={state} />
        <button disabled={pending} className="btn btn-primary">
          {pending ? "Kaydediliyor..." : "Kaydet"}
        </button>
      </form>
    </Section>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ProfileState, FormData>(changePassword, {});
  return (
    <Section title="Güvenlik" description="E-posta tutmadığımız için şifreni güvenli bir yere not et.">
      <form action={action} className="space-y-4">
        <label className="block">
          <span className="label">Mevcut şifre</span>
          <input name="current" type="password" required autoComplete="current-password" className={input} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Yeni şifre</span>
            <input name="next" type="password" required minLength={6} autoComplete="new-password" className={input} />
          </label>
          <label className="block">
            <span className="label">Yeni şifre (tekrar)</span>
            <input name="next2" type="password" required minLength={6} autoComplete="new-password" className={input} />
          </label>
        </div>
        <Message state={state} />
        <button disabled={pending} className="btn btn-secondary">
          {pending ? "Değiştiriliyor..." : "Şifreyi değiştir"}
        </button>
      </form>
    </Section>
  );
}

function Switch({ name, title, hint, defaultChecked }: { name: string; title: string; hint: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-tint/15 transition after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:bg-bee-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-bee-300" />
    </label>
  );
}

export function NotifyForm({ prefs, examUntil }: { prefs: NotifyPrefs; examUntil: string | null }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateNotifyPrefs, {});
  return (
    <Section
      id="bildirimler"
      title="Bildirimler"
      description="“Derse gittin mi?” sorusu her zaman açık. Diğer hatırlatmaları sen seç."
    >
      <form action={action}>
        <div className="divide-y divide-line">
          {(Object.keys(PREF_LABELS) as (keyof NotifyPrefs)[]).map((k) => (
            <Switch key={k} name={k} title={PREF_LABELS[k].title} hint={PREF_LABELS[k].hint} defaultChecked={prefs[k]} />
          ))}
          <Switch
            name="exam"
            title="Sınav haftası modu"
            hint={examUntil ? `Açık, ${examUntil} tarihine kadar` : "7 gün boyunca sabah mesajları sınav moduna geçer"}
            defaultChecked={Boolean(examUntil)}
          />
        </div>
        <div className="mt-4 space-y-4">
          <Message state={state} />
          <button disabled={pending} className="btn btn-primary">
            {pending ? "Kaydediliyor..." : "Ayarları kaydet"}
          </button>
        </div>
      </form>
    </Section>
  );
}

/** Hesabı silme: şifre + "SİL" onayı ister. Program, yoklama ve bildirim kayıtlarının hepsi silinir. */
export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});
  return (
    <Section
      id="hesabi-sil"
      title="Hesabı sil"
      description="Hesabın ve tüm verilerin (dersler, saatler, yoklamalar, bildirim kayıtları) kalıcı olarak silinir. Geri alınamaz."
    >
      <form action={action} className="space-y-4">
        <label className="block">
          <span className="label">Şifren</span>
          <input name="password" type="password" required autoComplete="current-password" className={input} />
        </label>
        <label className="block">
          <span className="label">Onay için SİL yaz</span>
          <input name="confirm" required autoCapitalize="characters" autoComplete="off" placeholder="SİL" className={input} />
        </label>
        <Message state={{ error: state.error }} />
        <button type="submit" disabled={pending} className="btn btn-danger">
          {pending ? "Siliniyor..." : "Hesabımı kalıcı olarak sil"}
        </button>
      </form>
    </Section>
  );
}

const KINDS = [
  { value: "oneri", label: "Öneri" },
  { value: "hata", label: "Hata" },
  { value: "diger", label: "Diğer" },
] as const;

/** Öneri / hata bildir: mesaj doğrudan geliştiriciye ulaşır */
export function FeedbackForm() {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(sendFeedback, {});
  const [kind, setKind] = useState<string>("oneri");
  return (
    <Section
      id="geri-bildirim"
      title="Öneri / hata bildir"
      description="Eksik gördüğün, istediğin ya da hatalı çalışan her şeyi yaz. Her mesajı okuyoruz."
    >
      <form
        key={state.ok ?? "form"}
        action={action}
        className="space-y-4"
        onSubmit={(e) => {
          const f = e.currentTarget;
          (f.elements.namedItem("ua") as HTMLInputElement).value = navigator.userAgent;
        }}
      >
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tür">
          {KINDS.map((k) => (
            <label
              key={k.value}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                kind === k.value ? "border-bee-500 bg-bee-50 text-bee-700" : "border-line text-muted hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name="kind"
                value={k.value}
                checked={kind === k.value}
                onChange={() => setKind(k.value)}
                className="sr-only"
              />
              {k.label}
            </label>
          ))}
        </div>
        <label className="block">
          <span className="label">Mesajın</span>
          <textarea
            name="message"
            required
            minLength={3}
            maxLength={2000}
            rows={4}
            placeholder={kind === "hata" ? "Ne yaptın, ne oldu, ne bekliyordun?" : "Aklındakini yaz..."}
            className={`${input} h-auto py-2.5 leading-relaxed`}
          />
        </label>
        <input type="hidden" name="page" value="/panel/profil" />
        <input type="hidden" name="ua" value="" />
        <Message state={state} />
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Gönderiliyor..." : "Gönder"}
        </button>
      </form>
    </Section>
  );
}
