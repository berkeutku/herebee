// Arayüz yardımcıları

/** Tüm Lucide ikonları için ortak çizgi kalınlığı (tek görsel dil). */
export const ICON = { strokeWidth: 1.75 } as const;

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
