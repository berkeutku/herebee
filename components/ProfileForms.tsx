"use client";

import { useActionState } from "react";
import {
  changePassword,
  updateNotifyPrefs,
  updateProfile,
  type ProfileState,
} from "@/app/panel/profil/actions";
import { PREF_LABELS, type NotifyPrefs } from "@/lib/notify-prefs";
import ProfileFields from "./ProfileFields";

const input =
  "w-full rounded-2xl border-2 border-bee-100 bg-white px-4 py-3 outline-none transition focus:border-bee-500";

function Message({ state }: { state: ProfileState }) {
  if (state.error)
    return <p className="rounded-2xl bg-miss/10 px-4 py-3 text-sm font-semibold text-miss">{state.error}</p>;
  if (state.ok)
    return <p className="rounded-2xl bg-ok/10 px-4 py-3 text-sm font-semibold text-ok">{state.ok}</p>;
  return null;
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
    <form action={action} className="space-y-4 rounded-blob bg-white p-5 shadow-sm">
      <h2 className="font-display text-xl font-semibold text-bee-800">Okul bilgilerin 🎓</h2>
      <ProfileFields
        university={university}
        department={department}
        grade={grade}
        inputClassName={input}
      />
      <Message state={state} />
      <button
        disabled={pending}
        className="rounded-full bg-bee-600 px-6 py-2.5 font-bold text-white shadow-[0_3px_0_#5B21B6] hover:bg-bee-700 disabled:opacity-60"
      >
        {pending ? "Kaydediliyor..." : "Kaydet"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ProfileState, FormData>(changePassword, {});
  return (
    <form action={action} className="space-y-4 rounded-blob bg-white p-5 shadow-sm">
      <h2 className="font-display text-xl font-semibold text-bee-800">Şifre değiştir 🔐</h2>
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-bee-800">Mevcut şifre</span>
        <input name="current" type="password" required autoComplete="current-password" className={input} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-bee-800">Yeni şifre</span>
        <input name="next" type="password" required minLength={6} autoComplete="new-password" className={input} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-bee-800">Yeni şifre (tekrar)</span>
        <input name="next2" type="password" required minLength={6} autoComplete="new-password" className={input} />
      </label>
      <Message state={state} />
      <button
        disabled={pending}
        className="rounded-full border-2 border-bee-600 px-6 py-2.5 font-bold text-bee-700 hover:bg-bee-50 disabled:opacity-60"
      >
        {pending ? "Değiştiriliyor..." : "Şifreyi değiştir"}
      </button>
    </form>
  );
}

function Switch({ name, title, hint, defaultChecked }: { name: string; title: string; hint: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-bee-50/60 px-4 py-3">
      <span>
        <span className="block font-bold text-bee-800">{title}</span>
        <span className="block text-xs text-foreground/60">{hint}</span>
      </span>
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-foreground/20 transition after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-bee-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-bee-400" />
    </label>
  );
}

export function NotifyForm({ prefs, examUntil }: { prefs: NotifyPrefs; examUntil: string | null }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateNotifyPrefs, {});
  return (
    <form action={action} className="space-y-3 rounded-blob bg-white p-5 shadow-sm">
      <h2 className="font-display text-xl font-semibold text-bee-800">Bildirim ayarları</h2>
      <p className="text-sm text-foreground/60">
        “Derse gittin mi?” sorusu hep açık, HEREBEE&apos;nin olayı bu. Gerisini sen seç, Bee.
      </p>
      {(Object.keys(PREF_LABELS) as (keyof NotifyPrefs)[]).map((k) => (
        <Switch key={k} name={k} title={PREF_LABELS[k].title} hint={PREF_LABELS[k].hint} defaultChecked={prefs[k]} />
      ))}
      <Switch
        name="exam"
        title="Sınav haftası modu 📚"
        hint={examUntil ? `Açık · ${examUntil} tarihine kadar` : "7 gün boyunca sabah mesajları sınav moduna geçer"}
        defaultChecked={Boolean(examUntil)}
      />
      <Message state={state} />
      <button
        disabled={pending}
        className="rounded-full bg-bee-600 px-6 py-2.5 font-bold text-white shadow-[0_3px_0_#5B21B6] hover:bg-bee-700 disabled:opacity-60"
      >
        {pending ? "Kaydediliyor..." : "Ayarları kaydet"}
      </button>
    </form>
  );
}
