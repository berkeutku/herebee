import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Sekmeler arasında gidip gelirken sayfalar anında açılır: ziyaret edilen sayfalar 30 sn,
    // alt menünün önceden yüklediği sekmeler 3 dk hazır bekler. Bir cevap/değişiklik kaydedilince,
    // aşağı çekince ya da uygulamaya geri dönünce sayfalar zaten tazelenir.
    staleTimes: { dynamic: 30, static: 180 },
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
