import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, CalendarDays, ChartColumn, MessagesSquare } from "lucide-react";
import HexRing from "@/components/HexRing";
import Logo from "@/components/Logo";
import { findInviter } from "@/lib/invite";
import { createAdminClient } from "@/lib/supabase/admin";
import { ICON } from "@/lib/ui";

// Davet bağlantısı: herebee.vercel.app/davet/kullaniciadi
// Arkadaşının gönderdiği bağlantıyı açan kişi önce bu sayfayı görür.

const POINTS = [
  { Icon: BellRing, text: "Ders saatinde tek soru: “Derse gittin mi?” Bildirimden cevapla, gerisini arı sayar." },
  { Icon: ChartColumn, text: "Her dersin kalan devamsızlık hakkı tek bakışta. Sınıra yaklaşınca önceden haber gelir." },
  { Icon: CalendarDays, text: "Sınıfının programını tek dokunuşla al, sınav tarihlerini birlikte tut." },
  { Icon: MessagesSquare, text: "Kampüs: sadece senin üniversitendekilerin gördüğü yazı akışı." },
];

async function inviterOf(param: string) {
  return findInviter(createAdminClient(), decodeURIComponent(param)).catch(() => null);
}

export async function generateMetadata({ params }: PageProps<"/davet/[kullanici]">): Promise<Metadata> {
  const inviter = await inviterOf((await params).kullanici);
  const title = inviter ? `@${inviter.username} seni HEREBEE'ye çağırdı` : "HEREBEE'ye davetlisin";
  const description = "Derse git, gerisini arıya bırak. Devamsızlığını ders ders takip eden ücretsiz uygulama.";
  return { title, description, openGraph: { title, description }, robots: { index: false } };
}

export default async function DavetPage({ params }: PageProps<"/davet/[kullanici]">) {
  const inviter = await inviterOf((await params).kullanici);
  const signup = inviter ? `/kayit?ref=${encodeURIComponent(inviter.username)}` : "/kayit";
  const school = inviter ? [inviter.department, inviter.university].filter(Boolean).join(" · ") : "";

  return (
    <div className="flex flex-1 flex-col bg-background">
      <section className="hero relative overflow-hidden px-5 pt-[max(12px,env(safe-area-inset-top))] pb-20">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center">
          <Logo light />
        </div>
        <div className="mx-auto mt-4 flex max-w-xl flex-col items-center text-center">
          <HexRing rate={100} mood="happy" size={150} label="HEREBEE arısı" />
          <p className="mt-5 text-[15px] font-semibold text-honey-300">Show Up. Bee Awesome.</p>
          <h1 className="mt-2 font-display text-[34px] leading-[1.02] font-bold tracking-[-0.02em] sm:text-[44px]">
            {inviter ? (
              <>
                @{inviter.username}
                <br />
                seni HEREBEE&apos;ye çağırdı.
              </>
            ) : (
              "HEREBEE'ye davetlisin."
            )}
          </h1>
          {school && (
            <p className="mt-4 rounded-full bg-white/12 px-4 py-1.5 text-[14px] font-semibold text-white/85">
              {school}
            </p>
          )}
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/80">
            Ders programını bir kez ekle; devamsızlığını ders ders arı saysın. Ücretsiz, e-posta istemiyor.
          </p>
          <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
            <Link href={signup} className="btn btn-primary btn-lg w-full">
              Hesap oluştur
            </Link>
            <Link href="/giris" className="btn btn-glass btn-lg w-full">
              Zaten hesabım var
            </Link>
          </div>
        </div>
        <div className="hero-sheet" aria-hidden="true" />
      </section>

      <main className="relative z-10 mx-auto -mt-6 w-full max-w-3xl flex-1 px-5 pb-16">
        <ul className="card card-raised divide-y divide-line">
          {POINTS.map(({ Icon, text }) => (
            <li key={text} className="flex items-start gap-3 p-4 sm:px-6">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-bee-50 text-bee-600">
                <Icon size={17} {...ICON} />
              </span>
              <span className="pt-1.5 text-[15px] text-ink">{text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center text-[14px] text-muted">
          <Link href="/hakkinda" className="font-semibold text-bee-700 underline underline-offset-2">
            HEREBEE hakkında
          </Link>
          {" · "}
          <Link href="/gizlilik" className="font-semibold text-bee-700 underline underline-offset-2">
            Gizlilik
          </Link>
        </p>
      </main>
    </div>
  );
}
