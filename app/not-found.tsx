import Link from "next/link";
import ErrorScreen from "@/components/ErrorScreen";

export const metadata = { title: "Sayfa bulunamadı" };

export default function NotFound() {
  return (
    <ErrorScreen
      mood="sleepy"
      code="404"
      title="Bee, burada ders yok."
      text="Aradığın sayfa ya taşındı ya da hiç var olmadı. Bağlantıyı kontrol et ya da panele dön."
    >
      <Link href="/panel" className="btn btn-primary btn-lg">
        Panele dön
      </Link>
      <Link href="/" className="btn btn-secondary btn-lg">
        Ana sayfa
      </Link>
    </ErrorScreen>
  );
}
