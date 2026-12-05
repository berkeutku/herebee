"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Bee from "@/components/Bee";
import { createClient } from "@/lib/supabase/client";

function translateError(message: string) {
  if (message.includes("Invalid login credentials")) return "E-posta veya şifre hatalı.";
  if (message.includes("already registered")) return "Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.";
  if (message.includes("at least 6")) return "Şifre en az 6 karakter olmalı.";
  if (message.includes("valid email") || message.includes("invalid format")) return "Geçerli bir e-posta adresi gir.";
  return "Bir sorun oluştu: " + message;
}

const inputCls =
  "w-full rounded-xl border border-navy/15 bg-white px-4 py-3 text-navy outline-none focus:border-buzz focus:ring-2 focus:ring-buzz/20";

export default function AuthForm({ mode }: { mode: "giris" | "kayit" }) {
  const router = useRouter();
  const isRegister = mode === "kayit";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = createClient();

    if (isRegister) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name.trim() } },
      });
      if (error) {
        setError(translateError(error.message));
        setLoading(false);
        return;
      }
      if (!data.session) {
        setError("Kayıt oluşturuldu. E-postana gelen doğrulama bağlantısına tıkla, sonra giriş yap.");
        setLoading(false);
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(translateError(error.message));
        setLoading(false);
        return;
      }
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center">
          <Link href="/">
            <Bee size={90} />
          </Link>
          <h1 className="mt-2 font-heading text-3xl font-bold text-navy">
            {isRegister ? "Kovana katıl" : "Tekrar hoş geldin"}
          </h1>
          <p className="mt-1 text-center text-sm text-navy/70">
            {isRegister
              ? "Hesabını oluştur, derslerini eklemeye başla."
              : "Giriş yap ve bugünkü derslerine bak."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl bg-cream p-8 shadow-xl">
          {isRegister && (
            <div>
              <label className="mb-1 block text-sm font-bold text-navy">Adın</label>
              <input
                className={inputCls}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Berke"
                required
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-bold text-navy">E-posta</label>
            <input
              type="email"
              className={inputCls}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@mail.com"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-navy">Şifre</label>
            <input
              type="password"
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="En az 6 karakter"
              required
              minLength={6}
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-2 text-sm font-bold text-red-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-buzz py-3 font-heading text-lg font-semibold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
          >
            {loading ? "Bir saniye..." : isRegister ? "Hesap oluştur" : "Giriş yap"}
          </button>

          <p className="text-center text-sm text-navy/70">
            {isRegister ? (
              <>
                Zaten hesabın var mı?{" "}
                <Link href="/giris" className="font-bold text-buzz">
                  Giriş yap
                </Link>
              </>
            ) : (
              <>
                Hesabın yok mu?{" "}
                <Link href="/kayit" className="font-bold text-buzz">
                  Kayıt ol
                </Link>
              </>
            )}
          </p>
        </form>
      </div>
    </main>
  );
}