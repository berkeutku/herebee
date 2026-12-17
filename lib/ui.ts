// Arayüz yardımcıları

/** Tüm Lucide ikonları için ortak çizgi kalınlığı (tek görsel dil). */
export const ICON = { strokeWidth: 2.25 } as const;

/**
 * Bildirim metinlerinde emoji olabilir (telefonda güzel durur);
 * uygulama arayüzünde ise emoji kullanmıyoruz. Bu fonksiyon onları temizler.
 */
export function stripEmoji(text: string) {
  return text
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u2600-\u27BF\uFE0F\u200D]/gu, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,!?])/g, "$1")
    .trim();
}

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** Renkli zemin üstünde okunur yazı rengi: açık renklerde mürekkep, koyularda beyaz. */
export function textOn(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#FFFFFF";
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  // Beyazla kontrast 4.5'in altına düşüyorsa mürekkep
  return 1.05 / (lum + 0.05) >= 4.5 ? "#FFFFFF" : "#1C1726";
}
