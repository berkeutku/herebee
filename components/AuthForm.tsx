"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type AuthState } from "@/app/auth-actions";
import BeeMascot from "./BeeMascot";
import Logo from "./Logo";

const input =
  "w-full rounded-2xl border-2 border-bee-100 bg-white px-4 py-3 outline-none transition focus:border-bee-500";

export default function AuthForm({
  mode,
  notice,
}: {
  mode: "giris" | "kayit";
  notice?: string;
}) {
  const isSignUp = mode === "kayit";
  const [state, action, pending] = useActionState<AuthState, FormData>(
    isSignUp ? signUp : signIn,
    {},
  );

  return (
    <div className="honeycomb-bg flex flex-1 flex-col items-center justify-center px-5 py-10">
      <div className="mb-6">
        <Logo />
      </div>
      <div className="w-full max-w-md rounded-blob border border-bee-100 bg-white p-7 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <BeeMascot size={90} />
          <h1 className="mt-2 font-display text-3xl font-bold text-bee-800">
            {isSignUp ? "Kovana katıl" : "Tekrar hoş geldin"}
          </h1>
          <p className="mt-1 text-foreground/60">
            {isSignUp
              ? "Ücretsiz hesabını oluştur, derslerini eklemeye başla."
              : "Derslerin seni bekliyor 🐝"}
          </p>
        </div>

        <form action={action} className="mt-6 space-y-4">
          {isSignUp && (
            <label className="block">
              <span className="mb-1 block text-sm font-bold text-bee-800">Ad Soyad</span>
              <input name="name" required autoComplete="name" defaultValue={state.name} className={input} />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-sm font-bold text-bee-800">E-posta</span>
            <input name="email" type="email" required autoComplete="email" defaultValue={state.email} className={input} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-bold text-bee-800">Şifre</span>
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              className={input}
            />
          </label>

          {notice && !state.error && !state.info && (
            <p className="rounded-2xl bg-honey-100 px-4 py-3 text-sm font-semibold text-honey-600">
              {notice}
            </p>
          )}
          {state.error && (
            <p className="rounded-2xl bg-miss/10 px-4 py-3 text-sm font-semibold text-miss">
              {state.error}
            </p>
          )}
          {state.info && (
            <p className="rounded-2xl bg-ok/10 px-4 py-3 text-sm font-semibold text-ok">
              {state.info}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-full bg-bee-600 py-3 font-display text-lg font-semibold text-white shadow-[0_4px_0_#5B21B6] transition hover:bg-bee-700 disabled:opacity-60"
          >
            {pending ? "Bekle..." : isSignUp ? "Kayıt ol" : "Giriş yap"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-foreground/70">
          {isSignUp ? "Zaten hesabın var mı? " : "Hesabın yok mu? "}
          <Link
            href={isSignUp ? "/giris" : "/kayit"}
            className="font-bold text-bee-600 hover:underline"
          >
            {isSignUp ? "Giriş yap" : "Kayıt ol"}
          </Link>
        </p>
      </div>
    </div>
  );
}
