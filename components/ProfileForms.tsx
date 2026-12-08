"use client";

import { useActionState } from "react";
import { changePassword, updateProfile, type ProfileState } from "@/app/panel/profil/actions";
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
      <h2 className="font-display text-xl font-semibold text-bee-800">Okul bilgilerim</h2>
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
      <h2 className="font-display text-xl font-semibold text-bee-800">Şifre değiştir</h2>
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
