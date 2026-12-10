import Link from "next/link";
import BeeMascot, { type BeeMood } from "@/components/BeeMascot";
import Logo from "@/components/Logo";

/** Hata, bulunamadı ve çevrimdışı ekranlarının ortak görünümü. */
export default function ErrorScreen({
  mood,
  code,
  title,
  text,
  children,
}: {
  mood: BeeMood;
  code?: string;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-12 text-center">
      <div className="mb-8">
        <Logo href="/panel" size={30} />
      </div>
      <BeeMascot mood={mood} size={140} />
      {code && <p className="eyebrow mt-6">{code}</p>}
      <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-sm text-muted">{text}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        {children ?? (
          <Link href="/panel" className="btn btn-primary btn-lg">
            Panele dön
          </Link>
        )}
      </div>
    </main>
  );
}
