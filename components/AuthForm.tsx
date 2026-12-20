"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { BellRing, ChartColumn, CircleCheck, CircleX, ShieldCheck, UserPlus } from "lucide-react";
import { signIn, signUp, type AuthState } from "@/app/auth-actions";
import { ICON, stripEmoji } from "@/lib/ui";
import { USERNAME_RULES } from "@/lib/username";
import HexRing from "./HexRing";
import Logo from "./Logo";
import ProfileFields from "./ProfileFields";

const input = "input";

const POINTS = [
  { Icon: BellRing, text: "Ders saatinde tek dokunuşla yoklama" },
  { Icon: ChartColumn, text: "Ders ders kalan devamsızlık hakkın" },
  { Icon: ShieldCheck, text: "E-posta yok. Sadece kullanıcı adı ve şifre" },
];

export type InviteInfo = { username: string; university: string; department: string };

export default function AuthForm({
  mode,
  notice,
  invite,
}: {
  mode: "giris" | "kayit";
  notice?: string;
  invite?: InviteInfo | null;
}) {
  const isSignUp = mode === "kayit";
  const [state, action, pending] = useActionState<AuthState, FormData>(isSignUp ? signUp : signIn, {});
  // Sahte hesap koruması: formun açıldığı an (sunucu çok hızlı gönderimleri reddeder)
  const started = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (started.current && !started.current.value) started.current.value = String(Date.now());
  }, []);

  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Marka paneli: masaüstünde solda, telefonda üstte */}
      <aside className="hero relative flex flex-col overflow-hidden px-5 pt-[max(12px,env(safe-area-inset-top))] pb-14 lg:px-10 lg:py-10">
        <Logo light />
        <div className="mx-auto mt-4 flex max-w-md flex-col items-center text-center lg:my-auto lg:items-start lg:text-left">
          <HexRing rate={100} mood={isSignUp ? "happy" : "cool"} size={150} label="HEREBEE arısı" />
          <p className="mt-4 text-[15px] font-medium text-white/85 lg:text-[17px]">
            {isSignUp ? "Selam! Ben senin devamsızlık arın." : "Döndün! Peteğin seni bekliyordu."}
          </p>
          <h2 className="mt-6 hidden font-display text-[40px] leading-[1.02] font-bold tracking-[-0.02em] lg:block">
            Derse git, gerisini arıya bırak.
          </h2>
          <ul className="mt-8 hidden space-y-3 lg:block">
            {POINTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 font-medium text-white/85">
                <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-white/12 text-honey-300">
                  <Icon size={17} {...ICON} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-auto hidden text-sm text-white/50 lg:block">© 2026 HEREBEE</p>
        <div className="hero-sheet lg:hidden" aria-hidden="true" />
      </aside>

      {/* Form */}
      <main className="flex flex-col px-5 pb-10 lg:px-10 lg:py-8">
        <div className="mx-auto w-full max-w-[420px] lg:my-auto">
          <h1 className="font-display text-[30px] leading-[1.05] font-bold text-ink">
            {isSignUp ? "Hesabını oluştur" : "Tekrar hoş geldin"}
          </h1>
          <p className="mt-2 text-muted">
            {isSignUp ? "Bir dakika sürer. E-posta istemiyoruz." : "Kullanıcı adın ve şifrenle giriş yap."}
          </p>

          {isSignUp && invite && (
            <p className="alert alert-ok mt-6" role="status">
              <UserPlus size={16} {...ICON} className="mt-0.5 shrink-0" />
              <span>
                <b>@{invite.username}</b> seni çağırdı. Üniversite ve bölümünü ondan aldım; farklıysa değiştir.
              </span>
            </p>
          )}

          {notice && (
            <p className="alert alert-ok mt-6" role="status">
              <CircleCheck size={16} {...ICON} className="mt-0.5 shrink-0" />
              {notice}
            </p>
          )}

          <form action={action} className="mt-6 space-y-4">
            {isSignUp && (
              <>
                <input ref={started} type="hidden" name="started" defaultValue="" />
                <input type="hidden" name="ref" defaultValue={state.ref ?? invite?.username ?? ""} />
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
                university={state.university ?? invite?.university}
                department={state.department ?? invite?.department}
                grade={state.grade}
                inputClassName={input}
              />
            )}

            <div className={isSignUp ? "grid gap-4 sm:grid-cols-2" : ""}>
              <label className="block">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="label">Şifre</span>
                  {!isSignUp && (
                    <Link
                      href="/sifre-sifirla"
                      className="mb-1.5 text-[13px] font-semibold text-bee-700 hover:text-bee-800"
                    >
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
                  <input
                    name="password2"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className={input}
                  />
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
              Kayıttan sonra sana bir <b>kurtarma kodu</b> vereceğiz; şifreni unutursan onunla yenilersin. Hangi
              verileri tuttuğumuzu{" "}
              <Link href="/gizlilik" className="font-semibold text-bee-700 underline underline-offset-2">
                Gizlilik ve Aydınlatma Metni
              </Link>
              &apos;nde okuyabilirsin.
            </p>
          )}

          <p className="mt-8 text-center text-[15px] text-muted">
            {isSignUp ? "Zaten hesabın var mı? " : "Hesabın yok mu? "}
            <Link
              href={isSignUp ? "/giris" : "/kayit"}
              className="font-bold text-bee-600 hover:underline dark:text-bee-700"
            >
              {isSignUp ? "Giriş yap" : "Hesap oluştur"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
