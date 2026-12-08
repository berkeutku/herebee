import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "HEREBEE — Show Up. Bee Awesome.",
    template: "%s · HEREBEE",
  },
  description:
    "Ders programını ekle, ders saatinde 'Bee, derse gittin mi?' bildirimi al, devamsızlığını HEREBEE saysın.",
  applicationName: "HEREBEE",
  appleWebApp: {
    capable: true,
    title: "HEREBEE",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#7C3AED",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
