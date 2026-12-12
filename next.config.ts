import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Sekmeler arasında gidip gelirken sayfalar 30 saniye boyunca anında açılır.
    // Bir cevap/değişiklik kaydedilince ilgili sayfalar zaten yenilenir.
    staleTimes: { dynamic: 30, static: 300 },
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
