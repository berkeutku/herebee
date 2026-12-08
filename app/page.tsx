import Link from "next/link";
import BeeMascot from "@/components/BeeMascot";
import Logo from "@/components/Logo";

const features = [
  {
    icon: "📅",
    title: "Programını yükle",
    text: "Derslerini gün ve saatleriyle bir kez gir, HEREBEE haftalık takvimini hazırlasın.",
  },
  {
    icon: "🔔",
    title: "Ders saatinde bildirim",
    text: "Her ders başladığında telefonuna gelir: “Derse gittin mi?” Tek dokunuşla cevapla.",
  },
  {
    icon: "📊",
    title: "Devamsızlık takibi",
    text: "Cevaplarına göre her dersin devamsızlığı sayılır, sınıra yaklaşınca seni uyarır.",
  },
];

const steps = [
  "Ücretsiz hesabını oluştur",
  "Ders programını ekle ve devamsızlık sınırlarını gir",
  "Bildirimlere izin ver, gerisini arıya bırak",
];

export default function Home() {
  return (
    <div className="honeycomb-bg flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link
            href="/giris"
            className="rounded-full px-4 py-2 font-semibold text-bee-700 hover:bg-bee-50"
          >
            Giriş yap
          </Link>
          <Link
            href="/kayit"
            className="rounded-full bg-bee-600 px-4 py-2 font-semibold text-white shadow-sm hover:bg-bee-700"
          >
            Kayıt ol
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pb-16 pt-8 md:grid-cols-2 md:pt-16">
          <div>
            <span className="inline-block rounded-full bg-honey-100 px-3 py-1 text-sm font-bold text-honey-600">
              Öğrenciler için devamsızlık asistanı
            </span>
            <h1 className="mt-4 font-display text-5xl font-bold leading-tight text-bee-800 md:text-6xl">
              Show Up.
              <br />
              <span className="text-honey-500">Bee Awesome.</span>
            </h1>
            <p className="mt-3 font-display text-xl font-medium text-bee-600">
              Derse git, bal gibi başar.
            </p>
            <p className="mt-5 max-w-md text-lg text-foreground/75">
              Ders programını yükle, ders saatinde “Derse gittin mi?” bildirimini
              cevapla. HEREBEE devamsızlığını senin yerine saysın.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/kayit"
                className="rounded-full bg-honey-400 px-6 py-3 font-display text-lg font-semibold text-foreground shadow-[0_4px_0_#D48806] transition hover:translate-y-0.5 hover:shadow-[0_2px_0_#D48806]"
              >
                Hemen başla 🐝
              </Link>
              <a
                href="#nasil"
                className="rounded-full border-2 border-bee-600 px-6 py-3 font-display text-lg font-semibold text-bee-700 hover:bg-bee-50"
              >
                Nasıl çalışır?
              </a>
            </div>
          </div>

          <div className="relative mx-auto flex flex-col items-center">
            <div className="absolute inset-0 -z-10 rounded-full bg-bee-200/60 blur-3xl" />
            <BeeMascot size={280} />
            {/* Örnek bildirim kartı */}
            <div className="-mt-4 w-72 rounded-blob border border-bee-100 bg-white p-4 shadow-xl">
              <p className="text-xs font-bold uppercase tracking-wide text-bee-500">
                HEREBEE · şimdi
              </p>
              <p className="mt-1 font-display text-lg font-semibold">Derse gittin mi? 🐝</p>
              <p className="text-sm text-foreground/70">Veri Tabanı Yönetimi · 09:00</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <span className="rounded-full bg-ok/10 py-1.5 text-center text-sm font-bold text-ok">
                  Evet ✓
                </span>
                <span className="rounded-full bg-miss/10 py-1.5 text-center text-sm font-bold text-miss">
                  Hayır ✗
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Özellikler */}
        <section className="mx-auto w-full max-w-6xl px-5 py-12">
          <div className="grid gap-5 md:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-blob border border-bee-100 bg-white p-6 shadow-sm"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-honey-100 text-2xl">
                  {f.icon}
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-bee-800">
                  {f.title}
                </h3>
                <p className="mt-2 text-foreground/70">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Nasıl çalışır */}
        <section id="nasil" className="mx-auto w-full max-w-3xl px-5 py-12">
          <h2 className="text-center font-display text-3xl font-bold text-bee-800">
            3 adımda hazırsın
          </h2>
          <ol className="mt-8 space-y-4">
            {steps.map((s, i) => (
              <li
                key={s}
                className="flex items-center gap-4 rounded-blob bg-white p-4 shadow-sm"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bee-600 font-display text-lg font-bold text-white">
                  {i + 1}
                </span>
                <span className="text-lg font-semibold">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-bee-100 py-6 text-center text-sm text-foreground/60">
        © 2026 HEREBEE · Show Up. Bee Awesome.
      </footer>
    </div>
  );
}
