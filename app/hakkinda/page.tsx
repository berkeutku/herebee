import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  BellRing,
  CalendarDays,
  ChartColumn,
  Handshake,
  Lock,
  Mail,
  MessagesSquare,
  ShieldCheck,
  Upload,
  Wallet,
} from "lucide-react";
import { Hex, HexDefs } from "@/components/Hex";
import HexRing from "@/components/HexRing";
import Logo, { LogoMark } from "@/components/Logo";
import { MAKER, SITE_HOST, SUPPORT_EMAIL } from "@/lib/site";
import { loadPublicStats } from "@/lib/stats";
import { ICON } from "@/lib/ui";

// Tanıtım sayfası: şirketlere, hocalara ve merak eden öğrencilere HEREBEE'yi tek sayfada anlatır.
// Sayılar gerçek kullanıcı verisinden gelir (kişisel bilgi yok, sadece toplamlar) ve saatte bir yenilenir.

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Hakkında",
  description:
    "HEREBEE, üniversite öğrencilerinin devamsızlığını ders ders takip eden ücretsiz web uygulaması. Ne yaptığı, kaç öğrencinin kullandığı ve iş birliği için iletişim.",
  openGraph: {
    title: "HEREBEE hakkında",
    description: "Üniversite öğrencileri için devamsızlık asistanı. Ücretsiz, reklamsız, e-posta istemiyor.",
  },
};

const SCREENS = [
  {
    src: "/hakkinda/bugun.webp",
    Icon: BellRing,
    title: "Ders saatinde tek soru",
    text: "Öğrenci programını bir kez ekler. Ders başlayınca telefonuna “Derse gittin mi?” bildirimi gelir; bildirimdeki düğmeyle cevaplar, uygulamayı açmasına bile gerek kalmaz.",
  },
  {
    src: "/hakkinda/devamsizlik.webp",
    Icon: ChartColumn,
    title: "Ders ders kalan hak",
    text: "Her dersin devamsızlık hakkı bir petekte görünür. Sınıra yaklaşan dersler önceden uyarılır; dönem sonunda paylaşılabilir bir özet çıkar.",
  },
  {
    src: "/hakkinda/takvim.webp",
    Icon: CalendarDays,
    title: "Program ve sınav takvimi",
    text: "Ders programı fotoğraftan, PDF'ten ya da Excel'den aktarılır; sınıfından biri eklediyse tek dokunuşla alınır. Vize, final ve ödev tarihleri sınıfla paylaşılır, bir gün önceden hatırlatılır.",
  },
  {
    src: "/hakkinda/kampus.webp",
    Icon: MessagesSquare,
    title: "Kampüs",
    text: "Sadece aynı üniversitedeki öğrencilerin gördüğü yazı akışı: sorular, kayıp eşya, etkinlik, anketler. Kurallar, şikâyet ve moderasyonla.",
  },
];

const PRINCIPLES = [
  {
    Icon: Lock,
    title: "E-posta ve telefon yok",
    text: "Kayıt için kullanıcı adı, şifre, üniversite ve bölüm yeterli. Kimlik ya da iletişim bilgisi istenmez.",
  },
  {
    Icon: Upload,
    title: "Dosyalar saklanmaz",
    text: "Ders programı aktarılırken yüklenen fotoğraf, PDF ve Excel dosyaları öğrencinin telefonunda okunur; sunucuya gönderilmez.",
  },
  {
    Icon: Wallet,
    title: "Ücretsiz ve reklamsız",
    text: "Öğrenciden hiçbir ücret alınmaz, uygulamada reklam gösterilmez.",
  },
  {
    Icon: ShieldCheck,
    title: "Kampüs moderasyonlu",
    text: "Küfür, telefon ve e-posta paylaşımı süzülür; şikâyet edilen gönderiler gizlenir ve incelenir.",
  },
];

const fmt = (n: number) => n.toLocaleString("tr-TR");

export default async function AboutPage() {
  const stats = await loadPublicStats().catch(() => null);
  const numbers = stats
    ? [
        { value: stats.total, label: "kayıtlı öğrenci" },
        { value: stats.universities, label: "üniversite" },
        { value: stats.departments, label: "bölüm" },
        ...(stats.active7 != null ? [{ value: stats.active7, label: "son 7 günde aktif" }] : []),
      ]
    : [];
  const mail = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("HEREBEE iş birliği")}`;

  return (
    <div className="flex flex-1 flex-col bg-background">
      <HexDefs />
      <section className="hero relative overflow-hidden pb-24">
        <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 pt-[env(safe-area-inset-top)]">
          <Logo light />
          <Link href="/" className="btn btn-glass btn-sm">
            Uygulamaya git
          </Link>
        </header>
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pt-8 lg:grid-cols-[1.2fr_1fr] lg:pt-12">
          <div>
            <p className="text-[15px] font-semibold text-honey-300">HEREBEE hakkında</p>
            <h1 className="mt-3 font-display text-[40px] leading-[1] font-bold tracking-[-0.03em] sm:text-[56px]">
              Üniversite öğrencileri için devamsızlık asistanı.
            </h1>
            <p className="mt-5 max-w-[36rem] text-[17px] leading-relaxed text-white/80">
              Hangi dersten kaç kez kaçırdığını akılda tutmak zor. HEREBEE ders programını alır, her ders saatinde tek
              bir soru sorar ve her dersin kalan devamsızlık hakkını öğrenci adına sayar. Web uygulamasıdır; mağazadan
              indirmeden iPhone ve Android&apos;de ana ekrana eklenir.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href={mail} className="btn btn-primary btn-lg">
                <Mail size={18} {...ICON} />
                İletişime geç
              </a>
              <Link href="/" className="btn btn-glass btn-lg">
                {SITE_HOST}
              </Link>
            </div>
          </div>
          <div className="hidden justify-center lg:flex">
            <HexRing rate={100} mood="cool" size={260} label="HEREBEE arısı" />
          </div>
        </div>
      </section>

      <main className="flex-1">
        {/* Gerçek sayılar */}
        {numbers.length > 0 && (
          <section className="relative z-10 mx-auto -mt-14 w-full max-w-6xl px-5">
            <div className="card card-raised p-6 sm:p-8">
              <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
                {numbers.map((n) => (
                  <div key={n.label}>
                    <dt className="sr-only">{n.label}</dt>
                    <dd className="font-display text-[40px] leading-none font-bold text-ink tabular-nums sm:text-[48px]">
                      {fmt(n.value)}
                    </dd>
                    <dd className="mt-1.5 text-[14px] font-semibold text-muted">{n.label}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 border-t border-line pt-4 text-[13px] text-subtle">
                Gerçek kullanım verisi; kişisel bilgi içermez, saatte bir güncellenir.
              </p>
            </div>
          </section>
        )}

        {/* Ne yapıyor: ekranlarla */}
        <section className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
          <h2 className="max-w-2xl font-display text-[32px] leading-[1.05] font-bold text-ink sm:text-[40px]">
            Ne yapıyor?
          </h2>
          <div className="mt-12 space-y-16 lg:space-y-20">
            {SCREENS.map(({ src, Icon, title, text }, i) => (
              <article
                key={src}
                className={`grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] md:gap-14 ${
                  i % 2 ? "md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]" : ""
                }`}
              >
                <div className={i % 2 ? "md:order-2" : ""}>
                  <span className="grid size-12 place-items-center rounded-[15px] bg-bee-50 text-bee-600 dark:text-bee-700">
                    <Icon size={24} {...ICON} />
                  </span>
                  <h3 className="mt-5 font-display text-[26px] leading-tight font-bold text-ink">{title}</h3>
                  <p className="mt-3 max-w-lg text-[16px] leading-relaxed text-muted">{text}</p>
                </div>
                <figure className={`mx-auto w-full max-w-[280px] ${i % 2 ? "md:order-1" : ""}`}>
                  <div className="overflow-hidden rounded-[34px] border-[7px] border-[#1d1730] bg-[#1d1730] shadow-[0_30px_60px_-30px_rgb(40_20_110_/_0.55)]">
                    <Image
                      src={src}
                      alt={`HEREBEE ekranı: ${title}`}
                      width={390}
                      height={844}
                      className="block h-auto w-full rounded-[27px]"
                      sizes="280px"
                    />
                  </div>
                </figure>
              </article>
            ))}
          </div>
          <p className="mt-12 text-[13px] text-subtle">Ekran görüntüleri örnek verilerle hazırlanmıştır.</p>
        </section>

        {/* İlkeler */}
        <section className="hero relative overflow-hidden">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
            <h2 className="max-w-2xl font-display text-[32px] leading-[1.05] font-bold sm:text-[40px]">
              Öğrenciye güven veren dört kural.
            </h2>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2">
              {PRINCIPLES.map(({ Icon, title, text }) => (
                <li key={title} className="rounded-[22px] bg-white/10 p-6 ring-1 ring-white/15">
                  <Icon size={22} {...ICON} className="text-honey-300" />
                  <h3 className="mt-4 font-display text-[19px] font-bold">{title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-white/80">{text}</p>
                </li>
              ))}
            </ul>
            <p className="mt-8 text-[14px] text-white/70">
              Ayrıntılar:{" "}
              <Link href="/gizlilik" className="font-semibold text-white underline underline-offset-2">
                Gizlilik ve Aydınlatma Metni
              </Link>
            </p>
          </div>
        </section>

        {/* İş birliği ve yapan */}
        <section className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div className="card card-raised p-6 sm:p-8">
              <span className="grid size-12 place-items-center rounded-[15px] bg-honey-100 text-honey-700">
                <Handshake size={24} {...ICON} />
              </span>
              <h2 className="mt-5 font-display text-[28px] leading-tight font-bold text-ink">İş birliği</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-muted">
                Öğrencilere hizmet veren kurum ve markalarla çalışmak istiyoruz: öğrenci etkinlikleri, staj ve kariyer
                fırsatları, öğrenci indirimleri ya da teknik destek. Öğrencinin işine yarayacak her teklifi
                konuşabiliriz.
              </p>
              <a href={mail} className="btn btn-accent btn-lg mt-6">
                <Mail size={18} {...ICON} />
                {SUPPORT_EMAIL}
              </a>
            </div>
            <div className="card p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="relative grid h-14 w-14 place-items-center">
                  <Hex state="attended" size={54} className="absolute" />
                  <span className="relative font-display text-[20px] font-bold text-[#2a1d05]">BU</span>
                </span>
                <div>
                  <p className="font-display text-[20px] font-bold text-ink">{MAKER.name}</p>
                  <p className="text-[14px] text-muted">Kurucu, geliştirici</p>
                </div>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">
                {MAKER.school} öğrencisi. HEREBEE&apos;yi tasarlayıp geliştiriyor.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href={MAKER.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  LinkedIn
                </a>
                <a href={MAKER.github} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  GitHub
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-[14px] text-muted">
          <span className="flex items-center gap-2">
            <LogoMark size={22} className="rounded-[7px]" /> © 2026 HEREBEE
          </span>
          <span className="flex gap-5 font-semibold">
            <Link href="/" className="hover:text-ink">
              Ana sayfa
            </Link>
            <Link href="/gizlilik" className="hover:text-ink">
              Gizlilik
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
