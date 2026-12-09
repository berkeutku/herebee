import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  ChartColumn,
  Check,
  Download,
  ShieldCheck,
  Smartphone,
  TrendingUp,
} from "lucide-react";
import BeeMascot from "@/components/BeeMascot";
import { DashboardMock, NotificationMock, PhoneMock } from "@/components/landing";
import InstallIntro from "@/components/InstallIntro";
import Logo from "@/components/Logo";
import { ICON } from "@/lib/ui";

const FEATURES = [
  {
    Icon: BellRing,
    title: "Ders saatinde tek dokunuş",
    text: "Ders başlamadan hatırlatırız, başlayınca sorarız. Bildirimdeki butona dokun, yoklaman kaydolsun.",
  },
  {
    Icon: ChartColumn,
    title: "Ders ders devamsızlık",
    text: "Her dersin kaç hakkı kaldığını tek bakışta gör. Sınıra yaklaşınca seni önceden uyarırız.",
  },
  {
    Icon: CalendarDays,
    title: "Haftalık program",
    text: "Derslerini bir kez ekle. Saat ölçekli takvim, derslikler ve renkler hazır.",
  },
  {
    Icon: TrendingUp,
    title: "Haftalık özet",
    text: "Pazar akşamı haftanın katılım oranı gelir. Ne yaptığını görürsün, kimse yargılamaz.",
  },
];

const STEPS = [
  {
    title: "Hesabını aç",
    text: "Kullanıcı adı, şifre, üniversite ve bölüm. E-posta istemiyoruz.",
  },
  {
    title: "Programını ekle",
    text: "Dersleri gün ve saatleriyle gir, her dersin devamsızlık hakkını yaz.",
  },
  {
    title: "Bildirimleri aç",
    text: "Ders saatinde soru gelir, sen cevaplarsın. Hesap kitap HEREBEE'de.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-background">
      {/* Siteye webden gelen herkes önce ana ekrana ekleme tarifini görür (8 sn, "Geç" ile kapanır) */}
      <InstallIntro />
      {/* Üst menü */}
      <header className="sticky top-0 z-30 border-b border-transparent bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            <a href="#ozellikler" className="btn btn-ghost">Özellikler</a>
            <a href="#nasil" className="btn btn-ghost">Nasıl çalışır</a>
            <a href="#mobil" className="btn btn-ghost">Mobil</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/giris" className="btn btn-ghost hidden sm:inline-flex">
              Giriş yap
            </Link>
            <Link href="/kayit" className="btn btn-primary">
              Hesap oluştur
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 pt-12 pb-20 lg:grid-cols-[1fr_1.05fr] lg:pt-20">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-medium text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-honey-500" />
              Üniversite öğrencileri için devamsızlık asistanı
            </span>
            <h1 className="mt-6 font-display text-[44px] leading-[1.05] font-extrabold tracking-[-0.035em] text-ink sm:text-[58px]">
              Derse git,
              <br />
              gerisini{" "}
              <span className="relative inline-block">
                <span className="relative z-10">arıya</span>
                <span className="absolute inset-x-[-4px] bottom-1.5 z-0 h-4 rounded-sm bg-honey-400 sm:h-5 dark:bg-honey-400/35" aria-hidden="true" />
              </span>{" "}
              bırak.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              Ders programını bir kez ekle. Ders saatinde gelen bildirime tek dokunuşla cevap ver. HEREBEE her dersin
              devamsızlığını ve kalan hakkını senin yerine takip etsin.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/kayit" className="btn btn-primary btn-lg">
                Ücretsiz başla
                <ArrowRight size={18} {...ICON} />
              </Link>
              <Link href="/giris" className="btn btn-secondary btn-lg">
                Hesabım var
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              {["E-posta yok", "Ücretsiz", "iPhone ve Android"].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <Check size={15} strokeWidth={2.25} className="text-ok" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <DashboardMock />
            <NotificationMock className="relative mx-auto -mt-6 w-[300px] max-w-full sm:absolute sm:-right-4 sm:-bottom-14 sm:mt-0 lg:-right-8" />
            <BeeMascot size={96} className="absolute -top-14 -right-2 hidden sm:block" />
          </div>
        </section>

        {/* Özellikler */}
        <section id="ozellikler" className="scroll-mt-20 border-t border-line bg-surface">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-bee-700">Özellikler</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
                Devamsızlık hesabı artık senin işin değil.
              </h2>
              <p className="mt-3 text-lg text-muted">
                Defter, not uygulaması, “kaç kere gitmedim ya” diye düşünmek yok. Hepsi tek yerde, ders saatine göre.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ Icon, title, text }) => (
                <div key={title} className="rounded-card border border-line bg-background p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-bee-50 text-bee-700">
                    <Icon size={20} {...ICON} />
                  </span>
                  <h3 className="mt-5 font-display text-[17px] font-bold text-ink">{title}</h3>
                  <p className="mt-2 text-[15px] text-muted">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Nasıl çalışır */}
        <section id="nasil" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-20 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold text-bee-700">Nasıl çalışır</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">Üç adım. Sonra sadece derse git.</h2>
              <ol className="mt-10 space-y-8">
                {STEPS.map((s, i) => (
                  <li key={s.title} className="relative flex gap-5">
                    {i < STEPS.length - 1 && <span className="absolute top-10 bottom-[-28px] left-[19px] w-px bg-line" aria-hidden="true" />}
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface font-display text-sm font-bold text-ink">
                      {i + 1}
                    </span>
                    <div className="pt-1.5">
                      <h3 className="font-display text-lg font-bold text-ink">{s.title}</h3>
                      <p className="mt-1 text-muted">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="card p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <p className="font-display font-bold text-ink">Devamsızlık</p>
                <span className="badge badge-warn">1 derste dikkat</span>
              </div>
              <div className="mt-6 space-y-5">
                {[
                  { name: "Veri Tabanı Yönetimi", color: "#6D45D9", missed: 1, limit: 4 },
                  { name: "İstatistik II", color: "#2F80ED", missed: 3, limit: 4 },
                  { name: "Yazılım Mühendisliği", color: "#F5B521", missed: 0, limit: 4 },
                  { name: "İşletme Yönetimi", color: "#E8577E", missed: 1, limit: 3 },
                ].map((c) => {
                  const left = c.limit - c.missed;
                  return (
                    <div key={c.name}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-semibold text-ink">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                          {c.name}
                        </span>
                        <span className={`badge ${left <= 1 ? "badge-warn" : "badge-ok"}`}>{left} hak kaldı</span>
                      </div>
                      <div className="mt-2 h-1.5 rounded-full bg-tint/[0.06]">
                        <div
                          className={`h-full rounded-full ${left <= 1 ? "bg-honey-500" : "bg-ok"}`}
                          style={{ width: `${(c.missed / c.limit) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 flex items-center gap-3 rounded-xl bg-honey-50 p-3">
                <BeeMascot mood="worried" size={44} animated={false} />
                <p className="text-sm text-honey-700">
                  <b className="font-semibold">İstatistik II</b> için 1 hakkın kaldı. Bir sonraki dersi kaçırma.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Mobil / PWA */}
        <section id="mobil" className="scroll-mt-20 bg-night text-white">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-20 lg:grid-cols-2 lg:py-24">
            <div>
              <p className="text-sm font-semibold text-honey-400">Mobil</p>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Mağaza yok, indirme yok. Ana ekrana ekle, bitti.</h2>
              <p className="mt-4 text-lg text-white/70">
                HEREBEE bir web uygulaması. Telefonunda siteyi aç, ana ekrana ekle; uygulama gibi açılır, bildirimleri
                uygulama gibi alırsın.
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <div className="rounded-card border border-white/10 bg-white/[0.04] p-5">
                  <Smartphone size={20} {...ICON} className="text-honey-400" />
                  <p className="mt-3 font-semibold">iPhone</p>
                  <p className="mt-1 text-sm text-white/60">Safari’de Paylaş, sonra “Ana Ekrana Ekle”.</p>
                </div>
                <div className="rounded-card border border-white/10 bg-white/[0.04] p-5">
                  <Download size={20} {...ICON} className="text-honey-400" />
                  <p className="mt-3 font-semibold">Android</p>
                  <p className="mt-1 text-sm text-white/60">Chrome menüsünden “Uygulamayı yükle”.</p>
                </div>
              </div>
            </div>
            <div className="relative">
              <PhoneMock>
                <div className="px-4 pt-14 text-center">
                  <p className="font-display text-5xl font-semibold tracking-tight text-ink">08:50</p>
                  <p className="text-sm font-medium text-muted">Salı, 15 Eylül</p>
                </div>
                <div className="mt-8 space-y-2 px-2.5">
                  <NotificationMock
                    className="w-full"
                    time="10 dk önce"
                    title="Bee, 15 dakika var. Ayakkabılar kendini bağlamıyor."
                    body="Veri Tabanı Yönetimi · 09:00 · B-204"
                    actions={false}
                  />
                  <NotificationMock className="w-full" />
                </div>
              </PhoneMock>
            </div>
          </div>
        </section>

        {/* Son çağrı */}
        <section className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-24">
          <div className="card flex flex-col items-center gap-8 overflow-hidden p-8 text-center sm:p-12 md:flex-row md:text-left">
            <BeeMascot mood="party" size={140} />
            <div className="flex-1">
              <h2 className="font-display text-3xl font-bold text-ink">Bu dönem devamsızlıktan kalma.</h2>
              <p className="mt-2 text-lg text-muted">Kurulum iki dakika. Gerisini dönem sonuna kadar biz sayarız.</p>
            </div>
            <Link href="/kayit" className="btn btn-primary btn-lg">
              Hesap oluştur
              <ArrowRight size={18} {...ICON} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted">
              Üniversite öğrencileri için ders programı ve devamsızlık asistanı.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Ürün</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><a href="#ozellikler" className="hover:text-ink">Özellikler</a></li>
              <li><a href="#nasil" className="hover:text-ink">Nasıl çalışır</a></li>
              <li><a href="#mobil" className="hover:text-ink">Mobil uygulama</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Hesap</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><Link href="/kayit" className="hover:text-ink">Hesap oluştur</Link></li>
              <li><Link href="/giris" className="hover:text-ink">Giriş yap</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 HEREBEE. Tüm hakları saklıdır.</p>
            <p className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} {...ICON} /> E-posta veya telefon numarası istemiyoruz.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

