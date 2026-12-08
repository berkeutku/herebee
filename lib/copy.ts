// Uygulama içi HEREBEE metinleri (bildirimler dışındaki marka dili).

/** Panel karşılama alt satırları: gün içinde sabit kalsın diye tarihe göre seçilir. */
const TAGLINES = [
  "Bugün yoklamalar senden korksun.",
  "Show up. Bee awesome. 🐝",
  "Ana karakter enerjisi: açık.",
  "Plan basit: git, gör, yoklamayı yen.",
  "Devamsızlık barın sana güveniyor.",
  "Bugün akademik açıdan efsane olabilir.",
  "Kahve hazır, kampüs hazır. Sen?",
  "Küçük adımlar, büyük katılım oranları.",
  "Yatak güzel, diploma daha güzel.",
  "Bugünün görevi: sınıfta var olmak.",
];

export function dailyTagline(date: string) {
  const n = [...date].reduce((a, c) => a + c.charCodeAt(0), 0);
  return TAGLINES[n % TAGLINES.length];
}

/** Saate göre selam (İstanbul saati, dakika). */
export function greeting(minutes: number) {
  if (minutes < 5 * 60) return "Hâlâ uyanık mısın Bee? 🌙";
  if (minutes < 12 * 60) return "Günaydın Bee ☀️";
  if (minutes < 18 * 60) return "Selam Bee 🐝";
  return "İyi akşamlar Bee 🌆";
}
