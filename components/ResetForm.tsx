"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CircleX } from "lucide-react";
import { resetPassword, type ResetState } from "@/app/auth-actions";
import { ICON, stripEmoji } from "@/lib/ui";
import BeeMascot from "./BeeMascot";
import Logo from "./Logo";

export default function ResetForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPassword, {});
  return (
    <main className="flex min-h-dvh flex-col">
      <header className="hero relative overflow-hidden px-5 pt-[max(12px,env(safe-area-inset-top))] pb-12 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo light />
          <BeeMascot mood="worried" size={64} animated={false} className="-mb-6" />
        </div>
        <div className="hero-sheet" aria-hidden="true" />
      </header>
      <div className="mx-auto w-full max-w-[400px] px-5 pb-10">
        <h1 className="font-display text-[28px] leading-tight font-bold text-ink">Şifremi unuttum</h1>
        <p className="mt-1.5 text-muted">
          Kayıt olurken aldığın <b className="text-ink">kurtarma kodu</b> ile yeni şifre belirle.
        </p>
        <form action={action} className="mt-8 space-y-4">
          <label className="block">
            <span className="label">Kullanıcı adı</span>
            <input
              key={`u-${state.username ?? ""}`}
              name="username"
              required
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="username"
              defaultValue={state.username}
              className="input"
            />
          </label>
          <label className="block">
            <span className="label">Kurtarma kodu</span>
            <input
              name="code"
              required
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="one-time-code"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              className="input font-mono tracking-wider uppercase"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Yeni şifre</span>
              <input
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className="input"
              />
            </label>
            <label className="block">
              <span className="label">Yeni şifre (tekrar)</span>
              <input
                name="password2"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className="input"
              />
            </label>
          </div>
          {state.error && (
            <p className="alert alert-miss" role="alert">
              <CircleX size={16} {...ICON} className="mt-0.5 shrink-0" />
              {stripEmoji(state.error)}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
            {pending ? "Bekle..." : "Şifremi değiştir"}
          </button>
        </form>
        <p className="mt-4 text-xs text-muted">
          Kodun yoksa ve şifreni hatırlamıyorsan hesabına erişilemez; yeni hesap oluşturman gerekir.
        </p>
        <p className="mt-8 text-sm text-muted">
          Şifreni hatırladın mı?{" "}
          <Link href="/giris" className="font-semibold text-bee-700 hover:text-bee-800">
            Giriş yap
          </Link>
        </p>
      </div>
    </main>
  );
}
