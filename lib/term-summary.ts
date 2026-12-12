import type { CourseStats } from "./data";
import { termOf } from "./term";

// Dönem özeti: devamsızlık cevaplarından paylaşılabilir bir özet çıkarır. Kullanıcı adı içermez.

export type TermSummary = {
  termLabel: string;
  final: boolean; // dönemin son ayı ya da bitti mi
  rate: number; // katılım yüzdesi (0-100)
  attended: number;
  missed: number;
  courseCount: number;
  best: { name: string; rate: number } | null;
  title: string;
  line: string;
};

const TITLES: { min: number; title: string; line: string }[] = [
  { min: 95, title: "Yoklamanın Kraliçe Arısı", line: "Hoca seni adınla tanıyor." },
  { min: 85, title: "Petek Ustası", line: "Devamsızlık hakkın erken emekliliğe ayrıldı." },
  { min: 70, title: "Dengeli Arı", line: "Hem dersteydin hem hayatın içindeydin." },
  { min: 50, title: "Hayatta Kalma Modu", line: "Sınırda dans ettin ama düşmedin." },
  { min: 0, title: "Kayıp Arı", line: "Kampüs seni özledi, Bee." },
];

/** En az bu kadar cevap yoksa özet gösterilmez */
export const MIN_ANSWERS = 5;

export function buildTermSummary(stats: CourseStats[], date: string): TermSummary | null {
  const attended = stats.reduce((a, s) => a + s.attended, 0);
  const missed = stats.reduce((a, s) => a + s.missed, 0);
  if (attended + missed < MIN_ANSWERS) return null;
  const rate = Math.round((attended / (attended + missed)) * 100);

  const ranked = stats
    .filter((s) => s.attended + s.missed >= 3)
    .map((s) => ({ name: s.course.name, rate: Math.round((s.attended / (s.attended + s.missed)) * 100), n: s.attended }))
    .sort((a, b) => b.rate - a.rate || b.n - a.n);
  const best = ranked[0] ? { name: ranked[0].name, rate: ranked[0].rate } : null;

  const t = TITLES.find((x) => rate >= x.min)!;
  const term = termOf(date);
  return {
    termLabel: term.label,
    final: isTermEnd(date),
    rate,
    attended,
    missed,
    courseCount: stats.filter((s) => s.attended + s.missed > 0).length,
    best,
    title: t.title,
    line: t.line,
  };
}

/** Dönem sonu penceresi: Güz için Ocak, Bahar için Haziran (özet kartı panelde öne çıkar) */
export function isTermEnd(date: string) {
  const m = Number(date.slice(5, 7));
  return m === 1 || m === 6;
}

/** "%92" için Türkçe ek: "%92'sine", "%100'üne", "%40'ına" (sayının okunuşuna göre) */
export function percentDative(n: number) {
  const ONES = ["", "ine", "sine", "üne", "üne", "ine", "sına", "sine", "ine", "una"];
  const TENS = ["ına", "una", "sine", "una", "ına", "sine", "ına", "ine", "ine", "ına"];
  let suffix: string;
  if (n === 100) suffix = "üne";
  else if (n % 10 !== 0) suffix = ONES[n % 10];
  else suffix = TENS[Math.floor(n / 10)];
  return `%${n}'${suffix}`;
}
