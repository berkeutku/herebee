import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HEREBEE",
    short_name: "HEREBEE",
    description: "Akıllı öğrenci asistanı ve devam takip platformu",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F5F3FF",
    theme_color: "#7C3AED",
    lang: "tr",
    icons: [
      { src: "/icons?s=192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons?s=512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons?s=512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}