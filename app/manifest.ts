import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HEREBEE",
    short_name: "HEREBEE",
    description: "Ders programını ekle, ders saatinde yoklamanı işaretle, devamsızlığını HEREBEE takip etsin.",
    // Ana ekrandan açılınca doğrudan panel; oturum yoksa proxy giriş sayfasına yönlendirir
    start_url: "/panel",
    scope: "/",
    display: "standalone",
    background_color: "#5B36D8",
    theme_color: "#5B36D8",
    lang: "tr",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
