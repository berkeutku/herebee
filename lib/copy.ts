// Uygulama içi HEREBEE metinleri (bildirimler dışındaki marka dili).

/** Saate göre selam (İstanbul saati, dakika). */
export function greeting(minutes: number) {
  if (minutes < 5 * 60) return "Hâlâ uyanık mısın, Bee?";
  if (minutes < 12 * 60) return "Günaydın, Bee";
  if (minutes < 18 * 60) return "İyi günler, Bee";
  return "İyi akşamlar, Bee";
}
