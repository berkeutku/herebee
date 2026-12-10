"use client";

import { useEffect } from "react";
import Link from "next/link";
import ErrorScreen from "@/components/ErrorScreen";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const offline = typeof navigator !== "undefined" && !navigator.onLine;

  return (
    <ErrorScreen
      mood="worried"
      code={offline ? "Bağlantı yok" : "Bir şey ters gitti"}
      title={offline ? "Bee, internet gitti." : "Bee, bir şeyler ters gitti."}
      text={
        offline
          ? "İnternete bağlanınca tekrar dene. Programın ve cevapların güvende."
          : "Bu sayfa şu an açılamadı. Bir kez daha dene; düzelmezse Profil'den bize haber ver."
      }
    >
      <button onClick={reset} className="btn btn-primary btn-lg">
        Tekrar dene
      </button>
      <Link href="/panel" className="btn btn-secondary btn-lg">
        Panele dön
      </Link>
      {error.digest && <p className="mt-3 w-full text-xs text-subtle">Hata kodu: {error.digest}</p>}
    </ErrorScreen>
  );
}
