import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/inter";
import "./globals.css";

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
  themeColor: "#F8F7F4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans text-[15px] leading-relaxed">{children}</body>
    </html>
  );
}
