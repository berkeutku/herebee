// Türkiye resmi tatilleri (2429 sayılı Kanun). Arife günleri ve 28 Ekim saat 13:00'ten itibaren tatildir.
// Dini bayram tarihleri Diyanet takvimine göre her yıl değişir: listeyi yılda bir güncelle.
// Bu günlerde "Derse gittin mi?" ve ders hatırlatmaları gönderilmez, ders cevapsız sayılmaz.

export type Holiday = { name: string; from: number }; // from: tatilin başladığı dakika (0 = tüm gün, 780 = 13:00)

const HALF = 13 * 60;

// Her yıl aynı tarihe düşen bayramlar (AA-GG)
const FIXED: Record<string, Holiday> = {
  "01-01": { name: "Yılbaşı", from: 0 },
  "04-23": { name: "Ulusal Egemenlik ve Çocuk Bayramı", from: 0 },
  "05-01": { name: "Emek ve Dayanışma Günü", from: 0 },
  "05-19": { name: "Atatürk'ü Anma, Gençlik ve Spor Bayramı", from: 0 },
  "07-15": { name: "Demokrasi ve Milli Birlik Günü", from: 0 },
  "08-30": { name: "Zafer Bayramı", from: 0 },
  "10-28": { name: "Cumhuriyet Bayramı arifesi", from: HALF },
  "10-29": { name: "Cumhuriyet Bayramı", from: 0 },
};

// Dini bayramlar (arife yarım gün)
const RELIGIOUS: Record<string, Holiday> = {
  // 2026
  "2026-03-19": { name: "Ramazan Bayramı arifesi", from: HALF },
  "2026-03-20": { name: "Ramazan Bayramı", from: 0 },
  "2026-03-21": { name: "Ramazan Bayramı", from: 0 },
  "2026-03-22": { name: "Ramazan Bayramı", from: 0 },
  "2026-05-26": { name: "Kurban Bayramı arifesi", from: HALF },
  "2026-05-27": { name: "Kurban Bayramı", from: 0 },
  "2026-05-28": { name: "Kurban Bayramı", from: 0 },
  "2026-05-29": { name: "Kurban Bayramı", from: 0 },
  "2026-05-30": { name: "Kurban Bayramı", from: 0 },
  // 2027
  "2027-03-08": { name: "Ramazan Bayramı arifesi", from: HALF },
  "2027-03-09": { name: "Ramazan Bayramı", from: 0 },
  "2027-03-10": { name: "Ramazan Bayramı", from: 0 },
  "2027-03-11": { name: "Ramazan Bayramı", from: 0 },
  "2027-05-15": { name: "Kurban Bayramı arifesi", from: HALF },
  "2027-05-16": { name: "Kurban Bayramı", from: 0 },
  "2027-05-17": { name: "Kurban Bayramı", from: 0 },
  "2027-05-18": { name: "Kurban Bayramı", from: 0 },
  "2027-05-19": { name: "Kurban Bayramı", from: 0 },
};

/** O günün tatil bilgisi (yoksa null). Aynı güne iki tatil düşerse tam gün olan kazanır. */
export function holidayOn(date: string): Holiday | null {
  const a = RELIGIOUS[date];
  const b = FIXED[date.slice(5)];
  if (a && b) return a.from <= b.from ? a : b;
  return a ?? b ?? null;
}

/** Bu tarihte, bu saatte (dakika) başlayan ders tatile denk geliyor mu? */
export function isHolidayClass(date: string, startMinutes: number) {
  const h = holidayOn(date);
  return !!h && startMinutes >= h.from;
}
