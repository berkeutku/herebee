import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@fontsource-variable/figtree";
import "./globals.css";
import { THEME_BOOT } from "@/lib/theme";
import OfflineSupport from "@/components/OfflineSupport";

export const metadata: Metadata = {
  title: {
    default: "HEREBEE · Derse git, gerisini arıya bırak",
    template: "%s · HEREBEE",
  },
  description:
    "Ders programını ekle, ders saatinde tek dokunuşla yoklamanı işaretle. HEREBEE devamsızlığını senin yerine takip eder.",
  applicationName: "HEREBEE",
  appleWebApp: {
    capable: true,
    title: "HEREBEE",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#5B36D8" },
    { media: "(prefers-color-scheme: dark)", color: "#36208F" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: tema sınıfı ("dark") sayfa açılmadan önce tarayıcıda eklenir
    <html lang="tr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans text-[15px] leading-relaxed">
        {children}
        <OfflineSupport />
        {/* Çerezsiz, anonim ziyaret istatistiği (Vercel Web Analytics) */}
        <Analytics />
      </body>
    </html>
  );
}
