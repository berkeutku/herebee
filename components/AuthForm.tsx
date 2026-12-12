"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { BellRing, ChartColumn, CircleCheck, CircleX, ShieldCheck } from "lucide-react";
import { signIn, signUp, type AuthState } from "@/app/auth-actions";
import { ICON, stripEmoji } from "@/lib/ui";
import { USERNAME_RULES } from "@/lib/username";
import BeeMascot from "./BeeMascot";
import Logo from "./Logo";
import ProfileFields from "./ProfileFields";

const input = "input";

const POINTS = [
  { Icon: BellRing, text: "Ders saatinde tek dokunuşla yoklama" },
  { Icon: ChartColumn, text: "Ders ders kalan devamsızlık hakkın" },
  { Icon: ShieldCheck, text: "E-posta yok. Sadece kullanıcı adı ve şifre" },
];

export default function AuthForm({ mode, notice }: { mode: "giris" | "kayit"; notice?: string }) {
  const isSignUp = mode === "kayit";
  const [state, action, pending] = useActionState<AuthState, FormData>(isSignUp ? signUp : signIn, {});
  // Sahte hesap koruması: formun açıldığı an (sunucu çok hızlı gönderimleri reddeder)
  const started = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (started.current && !started.current.value) started.current.value = String(Date.now());
  }, []);

  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Marka paneli (masaüstü) */}
      <aside className="relative hidden overflow-hidden bg-night p-10 text-white lg:flex lg:flex-col">
        <Logo light />
        <div className="my-auto max-w-md">
          <div className="inline-flex rounded-2xl bg-background p-4">
            <BeeMascot mood={isSignUp ? "happy" : "cool"} size={120} />
          </div>
          <h2 className="mt-8 font-display text-[34px] leading-tight font-bold">
            Derse git.
            <br />
            <span className="text-honey-400">Gerisini arıya bırak.</span>
          </h2>
          <ul className="mt-8 space-y-3.5">
            {POINTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/80">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                  <Icon size={16} {...ICON} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-white/40">© {2026} HEREBEE</p>
      </aside>

      {/* Form */}
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto my-auto w-full max-w-[400px] py-8">
          <h1 className="font-display text-[28px] leading-tight font-bold text-ink">
            {isSignUp ? "Hesabını oluştur" : "Tekrar hoş geldin"}
          </h1>
          <p className="mt-1.5 text-muted">
            {isSignUp ? "Bir dakika sürer. E-posta istemiyoruz." : "Kullanıcı adın ve şifrenle giriş yap."}
          </p>

          {notice && (
            <p className="alert alert-ok mt-6" role="status">
              <CircleCheck size={16} {...ICON} className="mt-0.5 shrink-0" />
              {notice}
            </p>
          )}

          <form action={action} className="mt-8 space-y-4">
            {isSignUp && (
              <>
                <input ref={started} type="hidden" name="started" defaultValue="" />
                {/* Botlar için tuzak: insanlar bu alanı görmez */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>
                    Web siteniz
                    <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                  </label>
                </div>
              </>
            )}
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
                placeholder={isSignUp ? "örn. berke.utku" : ""}
                className={input}
              />
              {isSignUp && <span className="hint">{USERNAME_RULES}</span>}
            </label>

            {isSignUp && (
              <ProfileFields
                university={state.university}
                department={state.department}
                grade={state.grade}
                inputClassName={input}
              />
            )}

            <div className={isSignUp ? "grid gap-4 sm:grid-cols-2" : ""}>
              <label className="block">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="label">Şifre</span>
                  {!isSignUp && (
                    <Link href="/sifre-sifirla" className="mb-1.5 text-[13px] font-semibold text-bee-700 hover:text-bee-800">
                      Şifremi unuttum
                    </Link>
                  )}
                </span>
                <input
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  className={input}
                />
              </label>
              {isSignUp && (
                <label className="block">
                  <span className="label">Şifre (tekrar)</span>
                  <input name="password2" type="password" required minLength={6} autoComplete="new-password" className={input} />
                </label>
              )}
            </div>

            {state.error && (
              <p className="alert alert-miss" role="alert">
                <CircleX size={16} {...ICON} className="mt-0.5 shrink-0" />
                {stripEmoji(state.error)}
              </p>
            )}

            <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
              {pending ? "Bekle..." : isSignUp ? "Hesap oluştur" : "Giriş yap"}
            </button>
          </form>

          {isSignUp && (
            <p className="mt-4 text-xs text-muted">
              Kayıttan sonra sana bir <b>kurtarma kodu</b> vereceğiz; şifreni unutursan onunla yenilersin. Hangi verileri
              tuttuğumuzu{" "}
              <Link href="/gizlilik" className="font-semibold text-bee-700 underline underline-offset-2">
                Gizlilik ve Aydınlatma Metni
              </Link>
              &apos;nde okuyabilirsin.
            </p>
          )}

          <p className="mt-8 text-sm text-muted">
            {isSignUp ? "Zaten hesabın var mı? " : "Hesabın yok mu? "}
            <Link href={isSignUp ? "/giris" : "/kayit"} className="font-semibold text-bee-700 hover:text-bee-800">
              {isSignUp ? "Giriş yap" : "Hesap oluştur"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
