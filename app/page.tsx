import Bee from "@/components/Bee";

const features = [
  {
    icon: "📅",
    title: "Akıllı ders programı",
    text: "Derslerini bir kere ekle, haftalık takvimin hazır. PDF veya görselden yükleme de yolda.",
  },
  {
    icon: "🔔",
    title: "Zamanında hatırlatma",
    text: "Ders başlamadan önce ve başlarken sana nazikçe haber verir.",
  },
  {
    icon: "✅",
    title: "Tek dokunuşla yoklama",
    text: "“Derse gittin mi?” sorusuna tek dokunuşla cevap ver, kayıt otomatik oluşsun.",
  },
  {
    icon: "📊",
    title: "Devamsızlık hesabı",
    text: "Her dersin kalan devamsızlık hakkını ve devam oranını tek panelde gör.",
  },
];

const steps = [
  { n: "1", title: "Hesap aç", text: "Kısa bir kayıtla kovana katıl." },
  { n: "2", title: "Dersleri ekle", text: "Manuel ekle ya da programını yükle." },
  { n: "3", title: "Bildirimi bekle", text: "Ders saatinde HEREBEE sana soracak." },
  { n: "4", title: "Durumunu gör", text: "Devamsızlık hakkın hep elinin altında." },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Üst menü */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <Bee size={40} />
          <span className="font-heading text-2xl font-bold text-navy">
            HERE<span className="text-buzz">BEE</span>
          </span>
        </div>
        <nav className="flex items-center gap-3">
          <a href="#nasil" className="hidden text-sm font-bold text-navy/70 hover:text-buzz sm:block">
            Nasıl çalışır?
          </a>
          <a
            href="/giris"
            className="rounded-full bg-buzz px-5 py-2 text-sm font-bold text-white shadow-md transition hover:brightness-110"
          >
            Giriş yap
          </a>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-20 pt-8 md:grid-cols-2">
        <div>
          <p className="mb-3 inline-block rounded-full bg-honey/30 px-4 py-1 text-sm font-bold text-navy">
            🐝 Akıllı öğrenci asistanı
          </p>
          <h1 className="font-heading text-5xl font-bold leading-tight text-navy md:text-6xl">
            Show Up.
            <br />
            <span className="text-buzz">Bee Awesome.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-navy/75">
            Ders programını ekle, HEREBEE ders saatinde sana “derse gittin mi?” diye sorsun.
            Devamsızlık hakkını artık sen hesaplamak zorunda değilsin.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="/kayit"
              className="rounded-full bg-honey px-7 py-3 font-heading text-lg font-semibold text-navy shadow-lg transition hover:scale-105"
            >
              Kovana katıl
            </a>
            <a
              href="#nasil"
              className="rounded-full border-2 border-buzz px-7 py-3 font-heading text-lg font-semibold text-buzz transition hover:bg-buzz hover:text-white"
            >
              Nasıl çalışır?
            </a>
          </div>
        </div>

        <div className="relative flex justify-center">
          <div className="float">
            <Bee size={280} />
          </div>
          {/* Örnek bildirim kartı */}
          <div className="absolute -bottom-6 left-2 w-72 rounded-2xl bg-cream p-4 shadow-xl ring-1 ring-buzz/10 md:left-0">
            <p className="text-xs font-bold text-buzz">HEREBEE • şimdi</p>
            <p className="mt-1 font-heading text-lg font-semibold text-navy">
              Hey! Derse gittin mi?
            </p>
            <p className="text-sm text-navy/60">Matematik • 10:00</p>
            <div className="mt-3 flex gap-2">
              <span className="rounded-full bg-success px-3 py-1 text-xs font-bold text-white">
                Evet, gittim
              </span>
              <span className="rounded-full bg-navy/10 px-3 py-1 text-xs font-bold text-navy">
                Gitmedim
              </span>
              <span className="rounded-full bg-navy/10 px-3 py-1 text-xs font-bold text-navy">
                Sonra
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Özellikler */}
      <section className="bg-cream py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center font-heading text-4xl font-bold text-navy">
            Neden HEREBEE?
          </h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-3xl bg-lavender p-6 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="text-4xl">{f.icon}</div>
                <h3 className="mt-4 font-heading text-xl font-semibold text-navy">{f.title}</h3>
                <p className="mt-2 text-sm text-navy/70">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Nasıl çalışır */}
      <section id="nasil" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center font-heading text-4xl font-bold text-navy">Nasıl çalışır?</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-buzz font-heading text-2xl font-bold text-white shadow-md">
                {s.n}
              </div>
              <h3 className="mt-4 font-heading text-xl font-semibold text-navy">{s.title}</h3>
              <p className="mt-1 text-sm text-navy/70">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Alt çağrı */}
      <section className="bg-navy py-16 text-center">
        <h2 className="font-heading text-3xl font-bold text-white md:text-4xl">
          Bugün nasıl uçuyoruz? 🐝
        </h2>
        <a
          href="/kayit"
          className="mt-6 inline-block rounded-full bg-honey px-8 py-3 font-heading text-lg font-semibold text-navy transition hover:scale-105"
        >
          Hemen başla
        </a>
      </section>

      <footer className="py-6 text-center text-sm text-navy/60">
        © 2026 HEREBEE. Tüm hakları saklıdır.
      </footer>
    </main>
  );
}