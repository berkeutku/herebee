import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Sekmeler arasında gidip gelirken sayfalar anında açılır: ziyaret edilen sayfalar 30 sn,
    // alt menünün önceden yüklediği sekmeler 3 dk hazır bekler. Bir cevap/değişiklik kaydedilince,
    // aşağı çekince ya da uygulamaya geri dönünce sayfalar zaten tazelenir.
    staleTimes: { dynamic: 30, static: 180 },
    // Kampüs fotoğrafı (en fazla 700 KB + 200 KB küçük hali) form ile gönderilir
    serverActions: { bodySizeLimit: "2mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
