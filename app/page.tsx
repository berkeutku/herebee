import Link from "next/link";
import { BellRing, CalendarDays, ChartColumn, ShieldCheck, TrendingUp } from "lucide-react";
import BeeMascot from "@/components/BeeMascot";
import { AbsenceHoney, Hex, HexDefs } from "@/components/Hex";
import HexRing from "@/components/HexRing";
import InstallIntro from "@/components/InstallIntro";
import { NotificationMock, PhoneMock } from "@/components/landing";
import Logo, { LogoMark } from "@/components/Logo";
import { ICON } from "@/lib/ui";

const FEATURES = [
  {
    Icon: BellRing,
    title: "Ders saatinde tek soru",
    text: "Dersten önce hatırlatırım, ders başlayınca sorarım. Bildirimdeki düğmeye dokun, uygulamayı açmana bile gerek yok.",
  },
  {
    Icon: ChartColumn,
    title: "Ders ders devamsızlık",
    text: "Her dersin hakkı bir petek. Kaç hakkın kaldığını tek bakışta görürsün; sınıra yaklaşınca önceden haber veririm.",
  },
  {
    Icon: CalendarDays,
    title: "Fotoğraftan program",
    text: "Ders programının ekran görüntüsünü, PDF'ini ya da Excel'ini yükle. Bölüm programında sadece senin sınıfını okurum.",
  },
  {
    Icon: TrendingUp,
    title: "Haftalık karne",
    text: "Pazar akşamı haftanın katılımı gelir, dönem sonunda paylaşılabilir bir özet. Yargılamam, sadece sayarım.",
  },
];

const STEPS = [
  { title: "Hesabını aç", text: "Kullanıcı adı, şifre, okul ve bölüm. E-posta istemem." },
  { title: "Programını ekle", text: "Fotoğrafını yükle ya da sınıfının hazır programını tek dokunuşla al." },
  { title: "Bildirimleri aç", text: "Ders saatinde sorarım, sen cevaplarsın. Hesap kitap bende." },
];

const DEMO = [
  { name: "Sistem Analizi ve Tasarımı", short: "SA", color: "#6D45D9", missed: 0, limit: 4 },
  { name: "Yöneylem Araştırması", short: "YA", color: "#E8853A", missed: 3, limit: 4 },
  { name: "Veritabanı Yönetimi", short: "VY", color: "#2F80ED", missed: 1, limit: 4 },
];

const navLink = "rounded-full px-3 py-1.5 text-[14px] font-semibold text-white/80 hover:bg-white/10 hover:text-white";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-background">
      <HexDefs />
      {/* Siteye webden gelen herkes önce ana ekrana ekleme tarifini görür (8 sn, "Geç" ile kapanır) */}
      <InstallIntro />

      <main className="flex-1">
        {/* Hero: mor kovan, petek halkasındaki arı ve gelen bildirim */}
        <section className="hero relative overflow-hidden pb-16 lg:pb-24">
          <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 pt-[env(safe-area-inset-top)]">
            <Link href="/" className="flex items-center gap-2.5" aria-label="HEREBEE ana sayfa">
              <LogoMark size={34} className="rounded-[10px] ring-2 ring-white/25" />
              <span className="font-display text-[19px] font-bold">HEREBEE</span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Sayfa içi">
              <a href="#nasil" className={navLink}>
                Nasıl çalışır
              </a>
              <a href="#petek" className={navLink}>
                Devamsızlık peteği
              </a>
              <a href="#mobil" className={navLink}>
                Kurulum
              </a>
            </nav>
            <Link href="/giris" className="btn btn-glass btn-sm">
              Giriş yap
            </Link>
          </header>

          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-8 lg:grid-cols-[1.05fr_1fr] lg:pt-14">
            <div>
              <p className="text-[15px] font-semibold text-honey-300">Show Up. Bee Awesome.</p>
              <h1 className="mt-3 font-display text-[46px] leading-[0.98] font-bold tracking-[-0.03em] sm:text-[64px]">
                Derse git,
                <br />
                gerisini arıya bırak.
              </h1>
              <p className="mt-5 max-w-[34rem] text-[17px] leading-relaxed text-white/80">
                Ders programını bir kez ekle. Ders saatinde telefonuna tek soru gelir: “Derse gittin mi?” Cevabını ver,
                her dersin devamsızlığını ve kalan hakkını ben sayayım.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/kayit" className="btn btn-primary btn-lg">
                  Ücretsiz hesap aç
                </Link>
                <Link href="/giris" className="btn btn-glass btn-lg">
                  Hesabım var
                </Link>
              </div>
              <p className="mt-6 text-[14px] text-white/60">E-posta yok, reklam yok. iPhone ve Android’de çalışır.</p>
            </div>

            <div className="relative mx-auto flex w-full max-w-[400px] flex-col items-center">
              <HexRing rate={92} mood="cool" size={280} label="Örnek: bu dönem katılım yüzde 92" />
              <p className="mt-2 font-display text-[34px] leading-none font-bold">%92</p>
              <p className="mt-1 text-[13px] font-semibold text-white/70">bu dönem katılım</p>
              <NotificationMock className="mt-6 w-full max-w-[340px]" />
            </div>
          </div>
        </section>

        {/* Nasıl çalışır */}
        <section id="nasil" className="relative z-10 mx-auto -mt-8 w-full max-w-6xl scroll-mt-20 px-5">
          <div className="card card-raised p-6 sm:p-10">
            <h2 className="font-display text-[32px] leading-[1.05] font-bold text-ink sm:text-[40px]">
              Üç adım. Sonra sadece derse git.
            </h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span className="relative grid h-14 w-14 place-items-center">
                    <Hex state="attended" size={52} className="absolute" />
                    <span className="relative font-display text-[22px] font-bold text-[#2a1d05]">{i + 1}</span>
                  </span>
                  <h3 className="mt-4 font-display text-[20px] font-bold text-ink">{s.title}</h3>
                  <p className="mt-1.5 max-w-xs text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Devamsızlık peteği */}
        <section id="petek" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-20 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-[32px] leading-[1.05] font-bold text-ink sm:text-[40px]">
                Her dersin hakkı bir petek.
              </h2>
              <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">
                Bal rengi hücreler kalan hakların, soluk olanlar kullandıkların. Sınıra yaklaştığın dersi ben söylemeden
                görürsün.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] font-semibold text-muted">
                <span className="flex items-center gap-2">
                  <Hex state="left" size={18} /> kalan hak
                </span>
                <span className="flex items-center gap-2">
                  <Hex state="used" size={18} /> kullanılan
                </span>
                <span className="flex items-center gap-2">
                  <Hex state="over" size={18} /> sınır aşıldı
                </span>
              </div>
            </div>
            <div className="card card-raised p-6 sm:p-7">
              <ul className="space-y-5">
                {DEMO.map((c) => {
                  const left = c.limit - c.missed;
                  return (
                    <li key={c.name} className="flex items-center gap-3">
                      <span
                        className="grid size-11 shrink-0 place-items-center rounded-[13px] font-display text-[13px] font-bold"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${c.color} 15%, var(--surface))`,
                          color: `color-mix(in srgb, ${c.color} 80%, var(--ink))`,
                        }}
                      >
                        {c.short}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold text-ink">{c.name}</span>
                        <span className={`text-[13px] font-semibold ${left <= 1 ? "text-honey-700" : "text-muted"}`}>
                          {left} hak kaldı
                        </span>
                      </span>
                      <AbsenceHoney used={c.missed} limit={c.limit} size={17} />
                    </li>
                  );
                })}
              </ul>
              <div className="mt-6 flex items-center gap-3 rounded-[18px] bg-honey-50 p-3.5">
                <BeeMascot mood="worried" size={46} animated={false} />
                <p className="text-[14px] font-medium text-ink">
                  Yöneylem için 1 hakkın kaldı. Perşembe beraber gidiyoruz.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Özellikler */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-20 lg:pb-28">
          <h2 className="max-w-2xl font-display text-[32px] leading-[1.05] font-bold text-ink sm:text-[40px]">
            Devamsızlık hesabı artık senin işin değil.
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {FEATURES.map(({ Icon, title, text }) => (
              <div key={title} className="card p-6 sm:p-7">
                <span className="grid size-12 place-items-center rounded-[15px] bg-bee-50 text-bee-600 dark:text-bee-700">
                  <Icon size={24} {...ICON} />
                </span>
                <h3 className="mt-5 font-display text-[20px] font-bold text-ink">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Kurulum: mağaza yok */}
        <section id="mobil" className="hero relative scroll-mt-20 overflow-hidden">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-20 lg:grid-cols-2 lg:py-24">
            <div>
              <h2 className="font-display text-[32px] leading-[1.05] font-bold sm:text-[40px]">
                Mağaza yok, indirme yok. Ana ekrana ekle, bitti.
              </h2>
              <p className="mt-4 text-[17px] text-white/80">
                HEREBEE bir web uygulaması. Siteyi telefonunda aç, ana ekrana ekle; uygulama gibi açılır, bildirimleri
                uygulama gibi alırsın.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[20px] bg-white/10 p-5 ring-1 ring-white/15">
                  <p className="font-display text-[18px] font-bold text-honey-300">iPhone</p>
                  <p className="mt-1.5 text-[15px] text-white/80">Safari’de aç, Paylaş’a dokun, “Ana Ekrana Ekle”.</p>
                </div>
                <div className="rounded-[20px] bg-white/10 p-5 ring-1 ring-white/15">
                  <p className="font-display text-[18px] font-bold text-honey-300">Android</p>
                  <p className="mt-1.5 text-[15px] text-white/80">Chrome’da aç, ⋮ menüsünden “Uygulamayı yükle”.</p>
                </div>
              </div>
            </div>
            <PhoneMock>
              <div className="px-4 pt-14 text-center text-white">
                <p className="font-display text-[58px] leading-none font-bold tracking-[-0.02em]">08:45</p>
                <p className="mt-1 text-[14px] font-semibold text-white/75">Salı, 15 Aralık</p>
              </div>
              <div className="mt-8 space-y-3 px-3">
                <NotificationMock
                  className="w-full"
                  time="15 dk önce"
                  title="Bee, ders 15 dakika sonra. Yorganı ikna et."
                  body="Sistem Analizi ve Tasarımı · 09:00 · B-202"
                  actions={false}
                />
                <NotificationMock className="w-full" />
              </div>
            </PhoneMock>
          </div>
        </section>

        {/* Son çağrı */}
        <section className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
          <div className="card card-raised flex flex-col items-center gap-6 p-8 text-center sm:p-12 md:flex-row md:text-left">
            <BeeMascot mood="party" size={150} />
            <div className="flex-1">
              <h2 className="font-display text-[30px] leading-[1.05] font-bold text-ink">
                Bu dönem devamsızlıktan kalma.
              </h2>
              <p className="mt-2 text-[17px] text-muted">Kurulum bir dakika. Dönem sonuna kadar saymak bende.</p>
            </div>
            <Link href="/kayit" className="btn btn-primary btn-lg">
              Hesap oluştur
            </Link>
          </div>
        </section>
      </main>

      {/* Alt bilgi */}
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Logo />
            <p className="mt-2 max-w-xs text-[14px] text-muted">Üniversite öğrencileri için devamsızlık asistanı.</p>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-semibold text-muted">
            <li>
              <Link href="/kayit" className="hover:text-ink">
                Hesap oluştur
              </Link>
            </li>
            <li>
              <Link href="/giris" className="hover:text-ink">
                Giriş yap
              </Link>
            </li>
            <li>
              <Link href="/hakkinda" className="hover:text-ink">
                Hakkında
              </Link>
            </li>
            <li>
              <Link href="/gizlilik" className="hover:text-ink">
                Gizlilik
              </Link>
            </li>
          </ul>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto flex w-full max-w-6xl items-center gap-1.5 px-5 py-4 text-[13px] text-subtle">
            <ShieldCheck size={14} {...ICON} /> © 2026 HEREBEE. E-posta ya da telefon numarası istemiyoruz.
          </p>
        </div>
      </footer>
    </div>
  );
}
